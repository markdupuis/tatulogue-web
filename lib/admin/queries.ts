import { supabase } from '../supabase';
import type {
  AdminUser,
  AffiliateOption,
  AffiliateStat,
  ArtistDocPaths,
  ArtistRow,
  BlogIdea,
  BlogIdeaStatus,
  BugReport,
  EventCountStat,
  OverviewMetrics,
  PostStat,
  Priority,
  ReportStatus,
  RoadmapItem,
  ScreenVisitStat,
  SearchQueryStat,
  TeamMember,
  VerificationStatus,
  WaitlistEntry,
} from './types';

const ANALYTICS_ROW_CAP = 10000;

const SCREEN_NAMES: Record<string, string> = {
  splash_screen_view: 'Splash',
  messages_view: 'Messages',
  hub_view: 'Artist Hub',
  feed_loaded: 'Feed',
  post_mode_select: 'Composer',
  search_executed: 'Search',
  article_read_start: 'Article',
  booking_start: 'Booking',
};

type CountQuery = ReturnType<ReturnType<typeof supabase.from>['select']>;

async function countRows(
  table: string,
  apply?: (q: CountQuery) => CountQuery
): Promise<number> {
  const base = supabase.from(table).select('*', { count: 'exact', head: true });
  const query = apply ? apply(base) : base;
  const { count } = await query;
  return count ?? 0;
}

export async function fetchReports(): Promise<BugReport[]> {
  const { data, error } = await supabase
    .from('bug_reports')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  const { data: userRows } = await supabase.from('users').select('id, username');
  const usernameById = new Map<string, string | null>(
    (userRows ?? []).map((u: { id: string; username: string | null }) => [u.id, u.username])
  );

  return data.map((row: Record<string, unknown>): BugReport => ({
    id: row.id as string,
    reporter_id: row.reporter_id as string,
    reporter_username: usernameById.get(row.reporter_id as string) ?? null,
    title: row.title as string,
    description: row.description as string,
    steps_to_reproduce: (row.steps_to_reproduce as string | null) ?? null,
    expected_behavior: (row.expected_behavior as string | null) ?? null,
    actual_behavior: (row.actual_behavior as string | null) ?? null,
    device_info: (row.device_info as string | null) ?? null,
    status: row.status as ReportStatus,
    priority: row.priority as Priority,
    report_type: row.report_type as BugReport['report_type'],
    created_at: row.created_at as string,
  }));
}

export async function updateReportStatus(id: string, status: ReportStatus): Promise<void> {
  await supabase.from('bug_reports').update({ status }).eq('id', id);
}

export interface BugReportEdits {
  title: string;
  description: string;
  priority: Priority;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
}

export async function updateReport(id: string, edits: BugReportEdits): Promise<boolean> {
  const { error } = await supabase.from('bug_reports').update(edits).eq('id', id);
  return !error;
}

export interface NewReport {
  title: string;
  description: string;
  report_type: BugReport['report_type'];
  priority: Priority;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
}

/// Lets an admin add a bug or feature request straight from the portal
/// instead of only receiving ones filed from the app (#272). Insert RLS only
/// allows a row's own reporter to create it, so this files it under the
/// signed-in admin's own account; the `sync-to-github` webhook then picks it
/// up exactly like an in-app report and opens the GitHub issue.
export async function createReport(input: NewReport): Promise<BugReport | null> {
  const { data: sessionData } = await supabase.auth.getSession();
  const reporterId = sessionData.session?.user.id;
  if (!reporterId) return null;

  const { data, error } = await supabase
    .from('bug_reports')
    .insert({
      ...input,
      reporter_id: reporterId,
      status: 'open',
      device_info: 'Web: admin portal',
    })
    .select('*')
    .single();

  if (error || !data) return null;

  return {
    ...data,
    reporter_username: null,
  } as BugReport;
}

export async function convertBugToRoadmap(report: BugReport): Promise<RoadmapItem | null> {
  const priority = report.priority === 'critical' ? 1 : report.priority === 'high' ? 2 : 3;
  const { data, error } = await supabase
    .from('roadmap_items')
    .insert({
      title: report.title,
      description: report.description,
      status: 'planned',
      priority,
      category: report.report_type === 'bug' ? 'bug' : 'feature',
      source_bug_id: report.id,
    })
    .select()
    .single();

  if (error || !data) return null;
  return { ...(data as Omit<RoadmapItem, 'assignees'>), assignees: [] } as RoadmapItem;
}

export async function fetchRoadmap(): Promise<RoadmapItem[]> {
  const { data, error } = await supabase
    .from('roadmap_items')
    .select('*')
    .order('priority', { ascending: true })
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  const { data: assigneeRows } = await supabase
    .from('roadmap_item_assignees')
    .select('roadmap_item_id, user_id');

  const byItem = new Map<string, string[]>();
  for (const r of (assigneeRows ?? []) as { roadmap_item_id: string; user_id: string }[]) {
    const list = byItem.get(r.roadmap_item_id) ?? [];
    list.push(r.user_id);
    byItem.set(r.roadmap_item_id, list);
  }

  return (data as Omit<RoadmapItem, 'assignees'>[]).map((row) => ({
    ...row,
    assignees: byItem.get(row.id) ?? [],
  }));
}

export async function createRoadmapItem(
  input: Partial<RoadmapItem> & { title: string }
): Promise<RoadmapItem | null> {
  const { assignees: _assignees, ...row } = input;
  void _assignees;
  const { data, error } = await supabase
    .from('roadmap_items')
    .insert(row)
    .select()
    .single();

  if (error || !data) return null;
  return { ...(data as Omit<RoadmapItem, 'assignees'>), assignees: [] };
}

export async function updateRoadmapItem(
  id: string,
  patch: Partial<RoadmapItem>
): Promise<void> {
  const { assignees: _assignees, ...rest } = patch;
  void _assignees;
  await supabase
    .from('roadmap_items')
    .update({ ...rest, updated_at: new Date().toISOString() })
    .eq('id', id);
}

export async function setRoadmapAssignees(itemId: string, userIds: string[]): Promise<void> {
  await supabase.from('roadmap_item_assignees').delete().eq('roadmap_item_id', itemId);
  if (userIds.length > 0) {
    await supabase
      .from('roadmap_item_assignees')
      .insert(userIds.map((user_id) => ({ roadmap_item_id: itemId, user_id })));
  }
}

export async function fetchTeamMembers(): Promise<TeamMember[]> {
  const { data: admins } = await supabase.from('web_admins').select('user_id');
  const ids = (admins ?? []).map((a: { user_id: string }) => a.user_id);
  if (ids.length === 0) return [];

  const { data: users } = await supabase
    .from('users')
    .select('id, full_name, username')
    .in('id', ids);

  return (users ?? []).map(
    (u: { id: string; full_name: string | null; username: string | null }): TeamMember => ({
      user_id: u.id,
      name: u.full_name || u.username || 'Member',
    })
  );
}

export async function deleteRoadmapItem(id: string): Promise<void> {
  await supabase.from('roadmap_items').delete().eq('id', id);
}

export async function fetchUsers(): Promise<AdminUser[]> {
  const { data, error } = await supabase
    .from('users')
    .select('id, username, full_name, user_type, avatar, created_at')
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  // Emails no longer live on public.users (readable by every logged-in user);
  // they moved to user_private, which RLS exposes only to the owner and admins.
  const { data: privateRows } = await supabase.from('user_private').select('id, email');
  const emailById = new Map<string, string | null>(
    (privateRows ?? []).map((p: { id: string; email: string | null }) => [p.id, p.email])
  );

  const { data: postRows } = await supabase.from('posts').select('author_id');
  const postCountByUser = new Map<string, number>();
  for (const row of (postRows ?? []) as { author_id: string }[]) {
    postCountByUser.set(row.author_id, (postCountByUser.get(row.author_id) ?? 0) + 1);
  }

  // Which affiliate (if any) gets credit for this signup. Only 'signup'
  // events carry a user_id (AttributionService.logSignup in the app) -- and
  // it only writes a row at all if the "Referred by" field was non-empty at
  // submission, so most users will show nothing here even when they really
  // did come from a QR code/link, if that field didn't get filled in.
  const { data: attributionRows } = await supabase
    .from('attribution_events')
    .select('user_id, affiliate_code, confirmed, created_at')
    .eq('event_type', 'signup')
    .not('user_id', 'is', null)
    .order('created_at', { ascending: true });
  const affiliateByUser = new Map<string, { code: string; confirmed: boolean }>();
  for (const row of (attributionRows ?? []) as { user_id: string; affiliate_code: string; confirmed: boolean }[]) {
    // Last one wins if a user somehow has more than one signup event.
    affiliateByUser.set(row.user_id, { code: row.affiliate_code, confirmed: row.confirmed });
  }

  // Admin-entered overrides win over whatever (if anything) the app itself
  // detected -- see manual_affiliate_overrides migration for why this is a
  // separate table rather than the app's own attribution_events.
  const { data: overrideRows } = await supabase
    .from('manual_affiliate_overrides')
    .select('user_id, affiliate_code');
  const overrideByUser = new Map<string, string>(
    (overrideRows ?? []).map((r: { user_id: string; affiliate_code: string }) => [r.user_id, r.affiliate_code])
  );

  return data.map((row: Record<string, unknown>): AdminUser => {
    const userId = row.id as string;
    const manualCode = overrideByUser.get(userId);
    const auto = affiliateByUser.get(userId);
    return {
      id: userId,
      username: (row.username as string | null) ?? null,
      full_name: (row.full_name as string | null) ?? null,
      email: emailById.get(userId) ?? null,
      user_type: row.user_type as string,
      avatar: (row.avatar as string | null) ?? null,
      created_at: row.created_at as string,
      post_count: postCountByUser.get(userId) ?? 0,
      affiliate_code: manualCode ?? auto?.code ?? null,
      affiliate_confirmed: manualCode ? false : (auto?.confirmed ?? false),
      affiliate_source: manualCode ? 'manual' : auto ? 'auto' : null,
    };
  });
}

export async function fetchAffiliateOptions(): Promise<AffiliateOption[]> {
  const { data, error } = await supabase
    .from('affiliates')
    .select('code, name')
    .order('code', { ascending: true });
  if (error || !data) return [];
  return data as AffiliateOption[];
}

async function logAdminAction(action: string, entityId: string): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession();
  const adminId = sessionData.session?.user?.id;
  if (!adminId) return;
  await supabase.from('admin_audit_log').insert({
    admin_id: adminId,
    action,
    entity_type: 'user',
    entity_id: entityId,
  });
}

export async function setManualAffiliate(userId: string, affiliateCode: string): Promise<boolean> {
  const { data: sessionData } = await supabase.auth.getSession();
  const adminId = sessionData.session?.user?.id;
  if (!adminId) return false;

  const { error } = await supabase.from('manual_affiliate_overrides').upsert(
    {
      user_id: userId,
      affiliate_code: affiliateCode,
      set_by: adminId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) {
    console.error('[setManualAffiliate] failed:', error);
    return false;
  }
  await logAdminAction(`manual_affiliate_set:${affiliateCode}`, userId);
  return true;
}

export async function clearManualAffiliate(userId: string): Promise<boolean> {
  const { error } = await supabase.from('manual_affiliate_overrides').delete().eq('user_id', userId);
  if (error) {
    console.error('[clearManualAffiliate] failed:', error);
    return false;
  }
  await logAdminAction('manual_affiliate_cleared', userId);
  return true;
}

export const PASSWORD_RESET_REDIRECT = 'https://tatulogue.com/admin/reset-password';

export async function sendPasswordReset(email: string, userId: string): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: PASSWORD_RESET_REDIRECT,
  });

  if (error) return { ok: false, error: error.message };

  const { data: sessionData } = await supabase.auth.getSession();
  const adminId = sessionData.session?.user?.id;
  if (adminId) {
    await supabase.from('admin_audit_log').insert({
      admin_id: adminId,
      action: 'password_reset_sent',
      entity_type: 'user',
      entity_id: userId,
    });
  }

  return { ok: true };
}

export async function fetchArtists(): Promise<ArtistRow[]> {
  // artist_profiles has no timestamp column -- "joined" date comes from users.
  const { data, error } = await supabase
    .from('artist_profiles')
    .select(
      'id, professional_name, shop_name, business_address, city, state, zip, country, phone, instagram_handle, specializations, verification_status'
    );

  if (error || !data) {
    console.error('[fetchArtists] artist_profiles query failed:', error);
    return [];
  }

  const ids = data.map((row: Record<string, unknown>) => row.id as string);
  if (ids.length === 0) return [];

  const { data: userRows, error: userError } = await supabase
    .from('users')
    .select('id, username, full_name, avatar, created_at')
    .in('id', ids);

  if (userError) {
    console.error('[fetchArtists] users query failed:', userError);
  }

  // Email lives in user_private, off the main users table, since it's
  // owner/admin-only -- web admins are allowed to read it (RLS:
  // user_private_select_self_or_admin), which is exactly the verification
  // use case here.
  const { data: emailRows, error: emailError } = await supabase
    .from('user_private')
    .select('id, email')
    .in('id', ids);

  if (emailError) {
    console.error('[fetchArtists] user_private query failed:', emailError);
  }

  const userById = new Map(
    (userRows ?? []).map(
      (u: { id: string; username: string | null; full_name: string | null; avatar: string | null; created_at: string | null }) => [u.id, u]
    )
  );
  const emailById = new Map(
    (emailRows ?? []).map((u: { id: string; email: string | null }) => [u.id, u.email])
  );

  return data
    .map((row: Record<string, unknown>): ArtistRow => {
      const user = userById.get(row.id as string);
      return {
        id: row.id as string,
        username: user?.username ?? null,
        full_name: user?.full_name ?? null,
        avatar: user?.avatar ?? null,
        professional_name: row.professional_name as string,
        shop_name: (row.shop_name as string | null) ?? null,
        business_address: (row.business_address as string | null) ?? null,
        city: (row.city as string | null) ?? null,
        state: (row.state as string | null) ?? null,
        zip: (row.zip as string | null) ?? null,
        country: (row.country as string | null) ?? null,
        phone: (row.phone as string | null) ?? null,
        email: emailById.get(row.id as string) ?? null,
        instagram_handle: (row.instagram_handle as string | null) ?? null,
        specializations: (row.specializations as string[] | null) ?? [],
        verification_status: row.verification_status as VerificationStatus,
        created_at: user?.created_at ?? null,
      };
    })
    .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
}

export async function fetchArtistDocPaths(artistId: string): Promise<ArtistDocPaths> {
  const { data, error } = await supabase
    .from('artist_profiles')
    .select('id_doc, license_doc, certificate_doc')
    .eq('id', artistId)
    .maybeSingle();

  if (error || !data) return { id_doc: null, license_doc: null, certificate_doc: null };
  return {
    id_doc: (data.id_doc as string | null) ?? null,
    license_doc: (data.license_doc as string | null) ?? null,
    certificate_doc: (data.certificate_doc as string | null) ?? null,
  };
}

const MEDIA_SIGN_ENDPOINT = 'https://app.tatulogue.com/api/media/verification-sign';
const MEDIA_PUBLIC_BASE_URL = 'https://media.tatulogue.com';
const DOC_URL_TTL_SECONDS = 3600;
const LEGACY_BUG_ATTACHMENT_PREFIX = 'docs/';
const BUG_ATTACHMENT_PREFIX = 'bug-reports/';

export type DocUrlResult = { url: string } | { error: string };

const DOC_URL_ERRORS: Record<number, string> = {
  401: 'Your admin session was rejected. Sign out and back in, then try again.',
  403: 'Your account is not allowed to view verification documents.',
  404: 'This document was not found in storage.',
};

export async function getArtistDocSignedUrl(path: string): Promise<DocUrlResult> {
  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (!accessToken) return { error: 'You are not signed in. Sign in again to view documents.' };

  const endpoint = `${MEDIA_SIGN_ENDPOINT}?path=${encodeURIComponent(path)}&expiresIn=${DOC_URL_TTL_SECONDS}`;
  let response: Response;
  try {
    response = await fetch(endpoint, { headers: { Authorization: `Bearer ${accessToken}` } });
  } catch {
    return { error: 'Could not reach the document service. Check your connection and retry.' };
  }

  if (!response.ok) {
    return { error: DOC_URL_ERRORS[response.status] ?? `Document request failed (HTTP ${response.status}).` };
  }
  const body = (await response.json().catch(() => null)) as { url?: string } | null;
  if (!body?.url) return { error: 'The document service returned no link.' };
  return { url: body.url };
}

export function getBugAttachmentUrl(attachmentPath: string): string {
  if (attachmentPath.startsWith('http')) return attachmentPath;
  const key = attachmentPath.startsWith(LEGACY_BUG_ATTACHMENT_PREFIX)
    ? BUG_ATTACHMENT_PREFIX + attachmentPath.slice(LEGACY_BUG_ATTACHMENT_PREFIX.length)
    : attachmentPath;
  return `${MEDIA_PUBLIC_BASE_URL}/${key}`;
}

export async function setArtistVerificationStatus(
  artistId: string,
  status: VerificationStatus
): Promise<boolean> {
  const { error } = await supabase.rpc('set_artist_verification_status', {
    target_artist_id: artistId,
    new_status: status,
  });
  return !error;
}

export async function fetchWaitlist(): Promise<WaitlistEntry[]> {
  const { data, error } = await supabase
    .from('waitlist')
    .select('id, first_name, last_name, email, state, city, account_type, created_at')
    .order('created_at', { ascending: false });

  if (error || !data) return [];

  return data.map((row: Record<string, unknown>): WaitlistEntry => ({
    id: row.id as string,
    first_name: row.first_name as string,
    last_name: (row.last_name as string | null) ?? null,
    email: row.email as string,
    state: row.state as string,
    city: (row.city as string | null) ?? null,
    account_type: row.account_type as string,
    created_at: row.created_at as string,
  }));
}

export async function fetchAffiliateStats(): Promise<AffiliateStat[]> {
  const { data: affiliates, error: affiliatesError } = await supabase
    .from('affiliates')
    .select('code, name')
    .order('created_at', { ascending: true });

  if (affiliatesError || !affiliates) return [];

  const [{ data: events, error: eventsError }, manualByCode] = await Promise.all([
    supabase
      .from('attribution_events')
      .select('affiliate_code, event_type, confirmed')
      .limit(ANALYTICS_ROW_CAP),
    fetchManualAssignmentCounts(),
  ]);

  const rows = eventsError || !events ? [] : events;

  return affiliates.map((a: { code: string; name: string | null }): AffiliateStat => {
    const forCode = rows.filter((r: Record<string, unknown>) => r.affiliate_code === a.code);
    const clicks = forCode.filter((r: Record<string, unknown>) => r.event_type === 'click').length;
    const installs = forCode.filter((r: Record<string, unknown>) => r.event_type === 'install').length;
    const signupRows = forCode.filter((r: Record<string, unknown>) => r.event_type === 'signup');
    const confirmedSignups = signupRows.filter((r: Record<string, unknown>) => r.confirmed === true).length;

    return {
      code: a.code,
      name: a.name,
      clicks,
      installs,
      signups: signupRows.length,
      confirmedSignups,
      unconfirmedSignups: signupRows.length - confirmedSignups,
      manualAssignments: manualByCode.get(a.code) ?? 0,
      conversionPct: clicks > 0 ? (signupRows.length / clicks) * 100 : 0,
    };
  });
}

// Admin overrides live in their own table and never write attribution_events
// (see the manual_affiliate_overrides migration), so they are counted apart
// from signups rather than folded into them.
async function fetchManualAssignmentCounts(): Promise<Map<string, number>> {
  const { data, error } = await supabase
    .from('manual_affiliate_overrides')
    .select('affiliate_code')
    .limit(ANALYTICS_ROW_CAP);
  const counts = new Map<string, number>();
  if (error || !data) return counts;
  for (const row of data as { affiliate_code: string }[]) {
    counts.set(row.affiliate_code, (counts.get(row.affiliate_code) ?? 0) + 1);
  }
  return counts;
}

export async function createAffiliate(code: string, name: string): Promise<boolean> {
  const { error } = await supabase.from('affiliates').insert({
    code: code.trim(),
    name: name.trim() || null,
  });
  return !error;
}

export async function fetchOverviewMetrics(): Promise<OverviewMetrics> {
  const [users, posts, comments, openBugs, totalEvents, searches] = await Promise.all([
    countRows('users'),
    countRows('posts', (q) => q.is('deleted_at', null)),
    countRows('comments'),
    countRows('bug_reports', (q) => q.eq('status', 'open')),
    countRows('analytics_events'),
    countRows('analytics_events', (q) => q.eq('event', 'search_executed')),
  ]);

  return { users, posts, comments, openBugs, totalEvents, searches };
}

export async function fetchSearchQueries(limit = 50): Promise<SearchQueryStat[]> {
  const { data, error } = await supabase
    .from('analytics_events')
    .select('props')
    .eq('event', 'search_executed')
    .limit(ANALYTICS_ROW_CAP);

  if (error || !data) return [];

  const counts = new Map<string, number>();
  for (const row of data as { props: { query?: unknown } | null }[]) {
    const raw = row.props?.query;
    if (typeof raw !== 'string') continue;
    const query = raw.trim().toLowerCase();
    if (!query) continue;
    counts.set(query, (counts.get(query) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([query, count]): SearchQueryStat => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export async function fetchEventCounts(): Promise<EventCountStat[]> {
  const { data, error } = await supabase
    .from('analytics_events')
    .select('event')
    .limit(ANALYTICS_ROW_CAP);

  if (error || !data) return [];

  const counts = new Map<string, number>();
  for (const row of data as { event: string | null }[]) {
    if (!row.event) continue;
    counts.set(row.event, (counts.get(row.event) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([event, count]): EventCountStat => ({ event, count }))
    .sort((a, b) => b.count - a.count);
}

export async function fetchScreenVisits(): Promise<ScreenVisitStat[]> {
  const { data, error } = await supabase
    .from('analytics_events')
    .select('event')
    .limit(ANALYTICS_ROW_CAP);

  if (error || !data) return [];

  const counts = new Map<string, number>();
  for (const row of data as { event: string | null }[]) {
    const screen = row.event ? SCREEN_NAMES[row.event] : undefined;
    if (!screen) continue;
    counts.set(screen, (counts.get(screen) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([screen, count]): ScreenVisitStat => ({ screen, count }))
    .sort((a, b) => b.count - a.count);
}

function toPostStat(row: Record<string, unknown>): PostStat {
  const articleTitle = row.article_title as string | null;
  const caption = row.caption as string | null;
  const title = articleTitle || caption?.slice(0, 60) || '(untitled)';
  const likeUserIds = (row.like_user_ids as string[] | null) ?? [];
  return {
    id: row.id as string,
    title,
    author_type: row.author_type as string,
    likes: likeUserIds.length,
    comments: (row.comments_count as number | null) ?? 0,
    created_at: row.created_at as string,
  };
}

export async function fetchPostStats(limit = 20): Promise<PostStat[]> {
  const { data, error } = await supabase
    .from('posts')
    .select('id, article_title, caption, author_type, like_user_ids, comments_count, created_at')
    .is('deleted_at', null);

  if (error || !data) return [];

  return data
    .map((row: Record<string, unknown>) => toPostStat(row))
    .sort((a, b) => b.likes - a.likes || b.comments - a.comments)
    .slice(0, limit);
}

export async function fetchBangers(limit = 10): Promise<PostStat[]> {
  const { data, error } = await supabase
    .from('posts')
    .select('id, article_title, caption, author_type, like_user_ids, comments_count, created_at')
    .is('deleted_at', null);

  if (error || !data) return [];

  return data
    .map((row: Record<string, unknown>) => toPostStat(row))
    .filter((post) => post.likes >= 1)
    .sort((a, b) => b.likes - a.likes)
    .slice(0, limit);
}

export async function fetchBlogIdeas(): Promise<BlogIdea[]> {
  const { data, error } = await supabase
    .from('blog_ideas')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as BlogIdea[];
}

export async function createBlogIdea(
  input: Partial<BlogIdea> & { title: string }
): Promise<BlogIdea | null> {
  const { data, error } = await supabase.from('blog_ideas').insert(input).select().single();
  if (error || !data) return null;
  return data as BlogIdea;
}

export async function updateBlogIdea(id: string, patch: Partial<BlogIdea>): Promise<void> {
  await supabase
    .from('blog_ideas')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
}

export async function deleteBlogIdea(id: string): Promise<void> {
  await supabase.from('blog_ideas').delete().eq('id', id);
}
