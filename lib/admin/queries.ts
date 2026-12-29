import { supabase } from '../supabase';
import { banUser, fetchBannedUserIds, unbanUser, type BanResult } from './userBans';
import { EMPTY_FIND_ME, fetchFindMeImages } from './findMe';
import { fetchPrivateNames, nameFor } from './privateNames';
import type {
  AdminUser,
  AffiliateOption,
  AppLinkVisitStat,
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
  SignupSourceStat,
} from './types';

const ANALYTICS_ROW_CAP = 10000;
const FETCH_PAGE_SIZE = 1000;
const ATTRIBUTION_EVENT_ORDER = ['created_at', 'id'];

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

  const [{ data: users }, names] = await Promise.all([
    supabase.from('users').select('id, full_name, username').in('id', ids),
    fetchPrivateNames(supabase, ids),
  ]);

  return (users ?? []).map(
    (u: { id: string; full_name: string | null; username: string | null }): TeamMember => ({
      user_id: u.id,
      name: nameFor(names, u.id, u.full_name, u.username) || 'Member',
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
  // Full names move to user_private too (users.full_name becomes '').
  const nameById = await fetchPrivateNames(supabase);

  const postRows = await fetchAllRows<{ author_id: string }>('posts', 'author_id', ['id']);
  const postCountByUser = new Map<string, number>();
  for (const row of postRows) {
    postCountByUser.set(row.author_id, (postCountByUser.get(row.author_id) ?? 0) + 1);
  }

  const [signupRows, overrides] = await Promise.all([fetchSignupEvents(), fetchManualOverrides()]);
  const affiliateByUser = resolveUserAffiliates(signupRows, overrides);

  const bannedIds = await fetchBannedUserIds(supabase).catch((err: unknown) => {
    console.error('[fetchUsers] block list read failed:', err);
    return null;
  });
  const findMeById = await fetchFindMeImages(supabase).catch((err: unknown) => {
    console.error('[fetchUsers] find me images read failed:', err);
    return null;
  });

  return data.map((row: Record<string, unknown>): AdminUser => {
    const userId = row.id as string;
    const affiliate = affiliateByUser.get(userId);
    return {
      id: userId,
      username: (row.username as string | null) ?? null,
      full_name: nameFor(nameById, userId, row.full_name as string | null),
      email: emailById.get(userId) ?? null,
      user_type: row.user_type as string,
      avatar: (row.avatar as string | null) ?? null,
      created_at: row.created_at as string,
      post_count: postCountByUser.get(userId) ?? 0,
      affiliate_code: affiliate?.code ?? null,
      affiliate_confirmed: affiliate?.confirmed ?? false,
      affiliate_source: affiliate?.source ?? null,
      banned: bannedIds ? bannedIds.has(userId) : null,
      find_me: findMeById ? findMeById.get(userId) ?? EMPTY_FIND_ME : null,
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

export async function setUserBanned(userId: string, banned: boolean, reason = ''): Promise<BanResult> {
  const result = banned ? await banUser(supabase, userId, reason) : await unbanUser(supabase, userId);
  if (result.ok) await logAdminAction(banned ? 'user_banned' : 'user_unbanned', userId);
  return result;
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

// The signed-in admin's user id, or null. The Artists page hides Approve
// certificate on the admin's own artist row: another admin approves it.
export async function fetchCurrentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

export async function fetchArtists(): Promise<ArtistRow[]> {
  // artist_profiles has no timestamp column -- "joined" date comes from users.
  const { data, error } = await supabase
    .from('artist_profiles')
    .select(
      'id, professional_name, shop_name, business_address, city, state, zip, country, phone, instagram_handle, specializations, verification_status, certificate_doc, cert_expires_at, has_bloodborne_pathogen_cert'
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
  // Full names live in user_private as well once users.full_name is blanked.
  const nameById = await fetchPrivateNames(supabase, ids);

  return data
    .map((row: Record<string, unknown>): ArtistRow => {
      const user = userById.get(row.id as string);
      return {
        id: row.id as string,
        username: user?.username ?? null,
        full_name: nameFor(nameById, row.id as string, user?.full_name),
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
        certificate_doc: (row.certificate_doc as string | null) ?? null,
        cert_expires_at: (row.cert_expires_at as string | null) ?? null,
        has_bloodborne_pathogen_cert: row.has_bloodborne_pathogen_cert === true,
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
): Promise<{ ok: true } | { error: string }> {
  try {
    const { error } = await supabase.rpc('set_artist_verification_status', {
      target_artist_id: artistId,
      new_status: status,
    });
    if (error) {
      console.error('[setArtistVerificationStatus] failed:', error);
      return { error: error.message || 'unknown error' };
    }
    return { ok: true };
  } catch (e) {
    console.error('[setArtistVerificationStatus] failed:', e);
    return { error: e instanceof Error ? e.message : 'network error' };
  }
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
  const [{ data: affiliates, error: affiliatesError }, events, overrides] = await Promise.all([
    supabase.from('affiliates').select('code, name').order('created_at', { ascending: true }),
    fetchAllRows<AttributionEventRow>(
      'attribution_events',
      'user_id, affiliate_code, event_type, confirmed',
      ATTRIBUTION_EVENT_ORDER
    ),
    fetchManualOverrides(),
  ]);

  if (affiliatesError || !affiliates) return [];

  const counts = new Map<string, AffiliateCounts>();
  const countsFor = (code: string): AffiliateCounts => {
    const existing = counts.get(code);
    if (existing) return existing;
    const created = { clicks: 0, installs: 0, signups: 0, confirmedSignups: 0, manualAssignments: 0 };
    counts.set(code, created);
    return created;
  };

  const signupRows: AttributionEventRow[] = [];
  for (const event of events) {
    if (!event.affiliate_code) continue;
    if (event.event_type === 'click') countsFor(event.affiliate_code).clicks += 1;
    if (event.event_type === 'install') countsFor(event.affiliate_code).installs += 1;
    if (event.event_type !== 'signup') continue;
    if (event.user_id) {
      signupRows.push(event);
    } else {
      // A signup event with no user_id cannot be matched to a user, so it can
      // neither be overridden nor appear on the Users page; count it as-is.
      const anonymous = countsFor(event.affiliate_code);
      anonymous.signups += 1;
      if (event.confirmed) anonymous.confirmedSignups += 1;
    }
  }

  for (const affiliate of resolveUserAffiliates(signupRows, overrides).values()) {
    const forCode = countsFor(affiliate.code);
    if (affiliate.source === 'manual') {
      forCode.manualAssignments += 1;
      continue;
    }
    forCode.signups += 1;
    if (affiliate.confirmed) forCode.confirmedSignups += 1;
  }

  return affiliates.map((a: { code: string; name: string | null }): AffiliateStat => {
    const c = countsFor(a.code);
    return {
      code: a.code,
      name: a.name,
      clicks: c.clicks,
      installs: c.installs,
      signups: c.signups,
      confirmedSignups: c.confirmedSignups,
      unverifiedSignups: c.signups - c.confirmedSignups,
      manualAssignments: c.manualAssignments,
      conversionPct: c.clicks > 0 ? (c.signups / c.clicks) * 100 : 0,
    };
  });
}

interface AttributionEventRow {
  user_id: string | null;
  affiliate_code: string | null;
  event_type?: string;
  confirmed: boolean;
}

interface ManualOverrideRow {
  user_id: string;
  affiliate_code: string;
}

interface UserAffiliate {
  code: string;
  confirmed: boolean;
  source: 'manual' | 'auto';
}

interface AffiliateCounts {
  clicks: number;
  installs: number;
  signups: number;
  confirmedSignups: number;
  manualAssignments: number;
}

/**
 * One affiliate per user, shared by the Users and Affiliates pages so their
 * numbers cannot drift: an admin override wins, otherwise the user's latest
 * signup event. Signup rows must be ordered oldest first.
 */
function resolveUserAffiliates(
  signupRows: AttributionEventRow[],
  overrides: ManualOverrideRow[]
): Map<string, UserAffiliate> {
  const byUser = new Map<string, UserAffiliate>();
  for (const row of signupRows) {
    if (!row.user_id || !row.affiliate_code) continue;
    byUser.set(row.user_id, { code: row.affiliate_code, confirmed: row.confirmed, source: 'auto' });
  }
  // Overrides live in their own table and never write attribution_events (see
  // the manual_affiliate_overrides migration), so they are applied on top here.
  for (const override of overrides) {
    byUser.set(override.user_id, { code: override.affiliate_code, confirmed: false, source: 'manual' });
  }
  return byUser;
}

function fetchSignupEvents(): Promise<AttributionEventRow[]> {
  // Only 'signup' events carry a user_id (AttributionService.logSignup in the
  // app), and only when the "Referred by" field was non-empty at submission.
  return fetchAllRows<AttributionEventRow>(
    'attribution_events',
    'user_id, affiliate_code, confirmed',
    ATTRIBUTION_EVENT_ORDER,
    { event_type: 'signup' }
  );
}

function fetchManualOverrides(): Promise<ManualOverrideRow[]> {
  return fetchAllRows<ManualOverrideRow>('manual_affiliate_overrides', 'user_id, affiliate_code', ['user_id']);
}

// PostgREST caps every response at its max-rows setting, so a single read
// (even with a larger .limit()) silently truncates. Count first, then fetch
// fixed-size pages in parallel over a stable order.
async function fetchAllRows<T>(
  table: string,
  columns: string,
  orderColumns: string[],
  match: Record<string, string> = {}
): Promise<T[]> {
  const { count, error: countError } = await supabase
    .from(table)
    .select(columns, { count: 'exact', head: true })
    .match(match);
  if (countError) {
    console.error(`[fetchAllRows] ${table} count failed:`, countError);
    return [];
  }
  const pageStarts = Array.from({ length: Math.ceil((count ?? 0) / FETCH_PAGE_SIZE) }, (_, i) => i * FETCH_PAGE_SIZE);
  const pages = await Promise.all(
    pageStarts.map((from) => {
      let query = supabase.from(table).select(columns).match(match);
      for (const column of orderColumns) query = query.order(column, { ascending: true });
      return query.range(from, from + FETCH_PAGE_SIZE - 1);
    })
  );
  const failed = pages.find((page) => page.error);
  if (failed) {
    console.error(`[fetchAllRows] ${table} failed:`, failed.error);
    return [];
  }
  return pages.flatMap((page) => (page.data ?? []) as unknown as T[]);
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

/** Weekly app link visits (tatulogue.com/app and /get/<code>), newest first,
 * from people only: bots and crawler sweeps are left out (see
 * supabase/migrations/20261214000001_app_link_visit_sweeps.sql). Falls back to
 * app_link_visit_counts, which still counts sweeps, if that view is missing.
 * Empty until the app_link_visits migration is applied. */
export async function fetchAppLinkVisits(): Promise<AppLinkVisitStat[]> {
  // With how many were sent to each store (20261214210000_app_link_visit_store.sql),
  // else without, until that migration is applied.
  const withStore = await supabase
    .from('app_link_visit_people_counts')
    .select('week, link, code, src, platform, visits, qr_page_scans, sweep_visits, to_app_store, to_google_play')
    .order('week', { ascending: false })
    .limit(ANALYTICS_ROW_CAP);

  if (!withStore.error && withStore.data) return withStore.data as AppLinkVisitStat[];

  const people = await supabase
    .from('app_link_visit_people_counts')
    .select('week, link, code, src, platform, visits, qr_page_scans, sweep_visits')
    .order('week', { ascending: false })
    .limit(ANALYTICS_ROW_CAP);

  if (!people.error && people.data) return people.data as AppLinkVisitStat[];

  const { data, error } = await supabase
    .from('app_link_visit_counts')
    .select('week, link, code, src, platform, visits, qr_page_scans')
    .order('week', { ascending: false })
    .limit(ANALYTICS_ROW_CAP);

  if (error || !data) return [];
  return data as AppLinkVisitStat[];
}

/** Weekly new accounts by the source they recorded, on every platform (web,
 * ios, android): a tatulogue.com page, an Android invite link or an answer to
 * "How did you hear about Tatulogue?" (signup_source_counts, from the
 * Tat-logue repository's signup_sources). Read in pages of FETCH_PAGE_SIZE,
 * in a fixed order, so the server's row limit can't cut weeks off "All time".
 * null when it could not be read. */
export async function fetchSignupSources(): Promise<SignupSourceStat[] | null> {
  const rows: SignupSourceStat[] = [];
  for (let from = 0; from < ANALYTICS_ROW_CAP; from += FETCH_PAGE_SIZE) {
    const { data, error } = await supabase
      .from('signup_source_counts')
      .select('week, src, platform, signups')
      .order('week', { ascending: false })
      .order('src', { ascending: true })
      .order('platform', { ascending: true })
      .range(from, from + FETCH_PAGE_SIZE - 1);
    if (error || !data) return null;
    rows.push(...(data as SignupSourceStat[]));
    if (data.length < FETCH_PAGE_SIZE) break;
  }
  return rows;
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
