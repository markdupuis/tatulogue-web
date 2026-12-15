import { supabase } from '../supabase';
import { fetchPrivateNames, nameFor, searchPrivateNameIds, withPrivateName } from './privateNames';

export const CONTACT_TYPES = ['artist', 'shop', 'supplier', 'investor', 'media', 'convention', 'enthusiast', 'other'] as const;
export const PIPELINE_STAGES = [
  'new',
  'contacted',
  'responded',
  'interested',
  'committed',
  'onboarded',
  'not_interested',
  'dormant',
] as const;
export const INTEREST_LEVELS = ['hot', 'warm', 'cold', 'no'] as const;
export const RELATIONSHIP_SOURCES = ['eric', 'charlie', 'mark', 'referral', 'convention', 'cold', 'inbound', 'other'] as const;
export const ACTIVITY_TYPES = [
  'call',
  'sms',
  'instagram_dm',
  'email',
  'shop_visit',
  'convention',
  'video_call',
  'group_call',
  'social_tag',
  'note',
  'other',
] as const;
export const ACTIVITY_DIRECTIONS = ['outbound', 'inbound', 'none'] as const;
export const ACTIVITY_OUTCOMES = [
  'no_answer',
  'left_message',
  'replied',
  'interested',
  'not_interested',
  'committed',
  'meeting_booked',
  'onboarded',
  'referred_someone',
  'n/a',
] as const;
export const COMMITMENT_TYPES = [
  'invest',
  'promote',
  'artwork',
  'testimonial',
  'content_collab',
  'equity_partner',
  'kickstarter',
  'other',
] as const;
export const COMMITMENT_STATUSES = ['verbal', 'written', 'signed', 'received', 'withdrawn'] as const;
export const LIKENESS_PERMISSIONS = ['not_asked', 'asked', 'granted', 'declined'] as const;
const UNKNOWN_REGION = 'Unknown';
export const REGIONS = ['US', 'Canada', 'Mexico', 'South America', 'Europe', 'Oceania', 'APAC', UNKNOWN_REGION] as const;
const SHOP_SEARCH_LIMIT = 8;

export type ContactType = (typeof CONTACT_TYPES)[number];
export type PipelineStage = (typeof PIPELINE_STAGES)[number];
export type InterestLevel = (typeof INTEREST_LEVELS)[number];
export type ActivityType = (typeof ACTIVITY_TYPES)[number];
export type ActivityDirection = (typeof ACTIVITY_DIRECTIONS)[number];
export type Region = (typeof REGIONS)[number];

// Country is free text, so this keys on lowercased English names, common variants and ISO-2 codes.
// ISO-2 codes that are also US state or territory postal codes (CA, CO, DE, IN...) are left out,
// because a state typed into the country field would otherwise land in the wrong region.
// US territories count as US. Anything not listed (Caribbean, Central America, Africa,
// Middle East, blanks) is UNKNOWN_REGION.
const REGION_BY_COUNTRY: Record<string, Region> = {
  us: 'US', usa: 'US', 'u.s.': 'US', 'u.s.a.': 'US', 'united states': 'US', 'united states of america': 'US', america: 'US',
  'puerto rico': 'US', guam: 'US', 'american samoa': 'US', 'us virgin islands': 'US', 'u.s. virgin islands': 'US',
  'northern mariana islands': 'US',
  can: 'Canada', canada: 'Canada',
  mx: 'Mexico', mex: 'Mexico', mexico: 'Mexico', 'méxico': 'Mexico',

  argentina: 'South America',
  bo: 'South America', bolivia: 'South America',
  br: 'South America', brazil: 'South America', brasil: 'South America',
  cl: 'South America', chile: 'South America',
  colombia: 'South America', columbia: 'South America',
  ec: 'South America', ecuador: 'South America',
  gy: 'South America', guyana: 'South America',
  py: 'South America', paraguay: 'South America',
  pe: 'South America', peru: 'South America', 'perú': 'South America',
  sr: 'South America', suriname: 'South America',
  uy: 'South America', uruguay: 'South America',
  ve: 'South America', venezuela: 'South America',
  gf: 'South America', 'french guiana': 'South America',

  gb: 'Europe', uk: 'Europe', 'u.k.': 'Europe', 'united kingdom': 'Europe', 'great britain': 'Europe', britain: 'Europe',
  england: 'Europe', scotland: 'Europe', wales: 'Europe', 'northern ireland': 'Europe',
  ie: 'Europe', ireland: 'Europe',
  fr: 'Europe', france: 'Europe',
  germany: 'Europe', deutschland: 'Europe',
  es: 'Europe', spain: 'Europe', 'españa': 'Europe',
  pt: 'Europe', portugal: 'Europe',
  it: 'Europe', italy: 'Europe', italia: 'Europe',
  nl: 'Europe', netherlands: 'Europe', 'the netherlands': 'Europe', holland: 'Europe',
  be: 'Europe', belgium: 'Europe',
  lu: 'Europe', luxembourg: 'Europe',
  ch: 'Europe', switzerland: 'Europe',
  at: 'Europe', austria: 'Europe',
  li: 'Europe', liechtenstein: 'Europe',
  mc: 'Europe', monaco: 'Europe',
  ad: 'Europe', andorra: 'Europe',
  sm: 'Europe', 'san marino': 'Europe',
  'vatican city': 'Europe',
  malta: 'Europe',
  no: 'Europe', norway: 'Europe',
  se: 'Europe', sweden: 'Europe',
  dk: 'Europe', denmark: 'Europe',
  fi: 'Europe', finland: 'Europe',
  is: 'Europe', iceland: 'Europe',
  ee: 'Europe', estonia: 'Europe',
  lv: 'Europe', latvia: 'Europe',
  lt: 'Europe', lithuania: 'Europe',
  pl: 'Europe', poland: 'Europe',
  cz: 'Europe', czechia: 'Europe', 'czech republic': 'Europe',
  sk: 'Europe', slovakia: 'Europe',
  hu: 'Europe', hungary: 'Europe',
  si: 'Europe', slovenia: 'Europe',
  hr: 'Europe', croatia: 'Europe',
  ba: 'Europe', 'bosnia and herzegovina': 'Europe', bosnia: 'Europe',
  rs: 'Europe', serbia: 'Europe',
  montenegro: 'Europe',
  mk: 'Europe', 'north macedonia': 'Europe', macedonia: 'Europe',
  albania: 'Europe',
  xk: 'Europe', kosovo: 'Europe',
  gr: 'Europe', greece: 'Europe',
  bg: 'Europe', bulgaria: 'Europe',
  ro: 'Europe', romania: 'Europe',
  moldova: 'Europe',
  ua: 'Europe', ukraine: 'Europe',
  by: 'Europe', belarus: 'Europe',
  cy: 'Europe', cyprus: 'Europe',

  au: 'Oceania', australia: 'Oceania',
  nz: 'Oceania', 'new zealand': 'Oceania', aotearoa: 'Oceania',
  fj: 'Oceania', fiji: 'Oceania',
  pg: 'Oceania', 'papua new guinea': 'Oceania',
  sb: 'Oceania', 'solomon islands': 'Oceania',
  vu: 'Oceania', vanuatu: 'Oceania',
  'new caledonia': 'Oceania',
  pf: 'Oceania', 'french polynesia': 'Oceania', tahiti: 'Oceania',
  ws: 'Oceania', samoa: 'Oceania',
  to: 'Oceania', tonga: 'Oceania',
  ki: 'Oceania', kiribati: 'Oceania',
  tv: 'Oceania', tuvalu: 'Oceania',
  nr: 'Oceania', nauru: 'Oceania',
  micronesia: 'Oceania',
  'marshall islands': 'Oceania',
  palau: 'Oceania',
  ck: 'Oceania', 'cook islands': 'Oceania',

  cn: 'APAC', china: 'APAC',
  hk: 'APAC', 'hong kong': 'APAC',
  macau: 'APAC', macao: 'APAC',
  tw: 'APAC', taiwan: 'APAC',
  jp: 'APAC', japan: 'APAC',
  kr: 'APAC', 'south korea': 'APAC', korea: 'APAC', 'republic of korea': 'APAC',
  kp: 'APAC', 'north korea': 'APAC',
  mongolia: 'APAC',
  th: 'APAC', thailand: 'APAC',
  vn: 'APAC', vietnam: 'APAC', 'viet nam': 'APAC',
  kh: 'APAC', cambodia: 'APAC',
  laos: 'APAC',
  mm: 'APAC', myanmar: 'APAC', burma: 'APAC',
  my: 'APAC', malaysia: 'APAC',
  sg: 'APAC', singapore: 'APAC',
  indonesia: 'APAC', bali: 'APAC',
  ph: 'APAC', philippines: 'APAC',
  bn: 'APAC', brunei: 'APAC',
  tl: 'APAC', 'timor-leste': 'APAC', 'east timor': 'APAC',
  india: 'APAC',
  pk: 'APAC', pakistan: 'APAC',
  bd: 'APAC', bangladesh: 'APAC',
  lk: 'APAC', 'sri lanka': 'APAC',
  np: 'APAC', nepal: 'APAC',
  bt: 'APAC', bhutan: 'APAC',
  mv: 'APAC', maldives: 'APAC',
};

export function regionFor(country: string | null | undefined): Region {
  return REGION_BY_COUNTRY[(country ?? '').trim().toLowerCase()] ?? UNKNOWN_REGION;
}

export interface CrmContact {
  id: string;
  contact_type: ContactType;
  display_name: string;
  first_name: string | null;
  last_name: string | null;
  shop_name: string | null;
  shop_contact_id: string | null;
  role_title: string | null;
  phone: string | null;
  email: string | null;
  instagram: string | null;
  other_socials: string[];
  address_line1: string | null;
  address_line2: string | null;
  postal_code: string | null;
  city: string | null;
  state: string | null;
  country: string;
  styles: string[];
  relationship_source: string | null;
  referred_by_contact_id: string | null;
  owner_user_id: string;
  pipeline_stage: PipelineStage;
  interest_level: InterestLevel | null;
  last_contacted_at: string | null;
  next_follow_up_at: string | null;
  next_action: string | null;
  referral_asked: boolean;
  nda_signed_at: string | null;
  do_not_contact: boolean;
  linked_user_id: string | null;
  linked_at: string | null;
  link_method: string | null;
  converted_user_type: string | null;
  converted_verified_at: string | null;
  first_post_at: string | null;
  tags: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type CrmContactInput = Partial<Omit<CrmContact, 'id' | 'created_at' | 'updated_at'>> & {
  display_name: string;
  contact_type: ContactType;
  owner_user_id: string;
};

export interface CrmActivity {
  id: string;
  contact_id: string;
  activity_type: ActivityType;
  direction: ActivityDirection;
  occurred_at: string;
  duration_minutes: number | null;
  performed_by: string;
  outcome: string | null;
  summary: string;
  referral_asked: boolean;
  next_follow_up_at: string | null;
  signups_on_site: number;
  created_at: string;
}

export interface CrmActivityInput {
  contact_id: string;
  activity_type: ActivityType;
  direction: ActivityDirection;
  occurred_at: string;
  duration_minutes: number | null;
  outcome: string | null;
  summary: string;
  referral_asked: boolean;
  next_follow_up_at: string | null;
  signups_on_site: number;
}

export interface CrmCommitment {
  id: string;
  contact_id: string;
  commitment_type: string;
  status: string;
  committed_at: string | null;
  amount_usd: number | null;
  likeness_permission: string;
  notes: string | null;
  created_at: string;
}

export interface CrmCommitmentInput {
  contact_id: string;
  commitment_type: string;
  status: string;
  committed_at: string | null;
  amount_usd: number | null;
  likeness_permission: string;
  notes: string | null;
}

export interface CrmOwner {
  id: string;
  name: string;
}

export interface CrmLinkedUser {
  id: string;
  username: string | null;
  full_name: string | null;
  user_type: string;
  created_at: string;
  verification_status: string | null;
}

export function labelFor(value: string): string {
  const spaced = value.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

// Only what the CRM list, its search and its filters read; the panel loads the full row on open.
const CONTACT_LIST_COLUMNS =
  'id, display_name, shop_name, instagram, email, phone, contact_type, pipeline_stage, owner_user_id, ' +
  'last_contacted_at, next_follow_up_at, linked_user_id, converted_verified_at, shop_contact_id, tags, city, state, country, created_at';
// PostgREST returns at most 1,000 rows per request, so the list is fetched in pages of that size.
const CONTACT_FETCH_PAGE_SIZE = 1000;

export type CrmContactSummary = Pick<
  CrmContact,
  | 'id'
  | 'display_name'
  | 'shop_name'
  | 'instagram'
  | 'email'
  | 'phone'
  | 'contact_type'
  | 'pipeline_stage'
  | 'owner_user_id'
  | 'last_contacted_at'
  | 'next_follow_up_at'
  | 'linked_user_id'
  | 'converted_verified_at'
  | 'shop_contact_id'
  | 'tags'
  | 'city'
  | 'state'
  | 'country'
  | 'created_at'
>;

export function isOverdue(contact: Pick<CrmContact, 'next_follow_up_at'>): boolean {
  return Boolean(contact.next_follow_up_at) && (contact.next_follow_up_at as string) < todayIso();
}

async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id ?? null;
}

export async function getCurrentAdminId(): Promise<string | null> {
  return currentUserId();
}

export async function fetchCrmContacts(): Promise<CrmContactSummary[]> {
  const { count, error: countError } = await supabase.from('crm_contacts').select('id', { count: 'exact', head: true });
  if (countError) {
    console.error('[fetchCrmContacts] count failed:', countError);
    return [];
  }
  const pageStarts = Array.from({ length: Math.ceil((count ?? 0) / CONTACT_FETCH_PAGE_SIZE) }, (_, i) => i * CONTACT_FETCH_PAGE_SIZE);
  const pages = await Promise.all(
    pageStarts.map((from) =>
      supabase
        .from('crm_contacts')
        .select(CONTACT_LIST_COLUMNS)
        .order('next_follow_up_at', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: true })
        .range(from, from + CONTACT_FETCH_PAGE_SIZE - 1)
    )
  );
  const failed = pages.find((page) => page.error);
  if (failed) {
    console.error('[fetchCrmContacts] failed:', failed.error);
    return [];
  }
  return pages.flatMap((page) => (page.data ?? []) as unknown as CrmContactSummary[]);
}

export async function fetchCrmOwners(): Promise<CrmOwner[]> {
  const { data: admins, error } = await supabase.from('web_admins').select('user_id');
  if (error || !admins?.length) {
    if (error) console.error('[fetchCrmOwners] failed:', error);
    return [];
  }
  const ids = admins.map((a) => a.user_id as string);
  const [{ data: users }, names] = await Promise.all([
    supabase.from('users').select('id, username, full_name').in('id', ids),
    fetchPrivateNames(supabase, ids),
  ]);
  return ids.map((id) => {
    const user = users?.find((u) => u.id === id);
    return { id, name: nameFor(names, id, user?.full_name, user?.username) || id.slice(0, 8) };
  });
}

export async function createCrmContact(input: CrmContactInput): Promise<CrmContact | null> {
  const adminId = await currentUserId();
  const { data, error } = await supabase
    .from('crm_contacts')
    .insert({ ...input, created_by: adminId, updated_by: adminId })
    .select('*')
    .single();
  if (error) {
    console.error('[createCrmContact] failed:', error);
    return null;
  }
  return data as CrmContact;
}

export async function updateCrmContact(id: string, patch: Partial<CrmContactInput>): Promise<CrmContact | null> {
  const adminId = await currentUserId();
  const { data, error } = await supabase
    .from('crm_contacts')
    .update({ ...patch, updated_by: adminId })
    .eq('id', id)
    .select('*')
    .single();
  if (error) {
    console.error('[updateCrmContact] failed:', error);
    return null;
  }
  return data as CrmContact;
}

const BULK_UPDATE_CHUNK = 200;

// Changes the type of many contacts at once. Contacts that become shops lose
// their own shop link, the same rule the Details form applies to one contact.
// Returns the ids that were saved, so the caller can update only those rows.
export async function bulkUpdateCrmContactType(ids: string[], contactType: ContactType): Promise<string[]> {
  const adminId = await currentUserId();
  const patch: Partial<CrmContact> & { updated_by: string | null } = { contact_type: contactType, updated_by: adminId };
  if (contactType === 'shop') patch.shop_contact_id = null;
  const saved: string[] = [];
  for (let i = 0; i < ids.length; i += BULK_UPDATE_CHUNK) {
    const chunk = ids.slice(i, i + BULK_UPDATE_CHUNK);
    const { data, error } = await supabase.from('crm_contacts').update(patch).in('id', chunk).select('id');
    if (error) {
      console.error('[bulkUpdateCrmContactType] failed:', error);
      break;
    }
    saved.push(...(data ?? []).map((row) => row.id as string));
  }
  return saved;
}

export async function deleteCrmContact(id: string): Promise<boolean> {
  const { error } = await supabase.from('crm_contacts').delete().eq('id', id);
  if (error) console.error('[deleteCrmContact] failed:', error);
  return !error;
}

export async function fetchCrmActivities(contactId: string): Promise<CrmActivity[]> {
  const { data, error } = await supabase
    .from('crm_activities')
    .select('*')
    .eq('contact_id', contactId)
    .order('occurred_at', { ascending: false });
  if (error) {
    console.error('[fetchCrmActivities] failed:', error);
    return [];
  }
  return (data ?? []) as CrmActivity[];
}

export async function addCrmActivity(input: CrmActivityInput): Promise<boolean> {
  const { error } = await supabase.from('crm_activities').insert(input);
  if (error) console.error('[addCrmActivity] failed:', error);
  return !error;
}

export async function deleteCrmActivity(id: string): Promise<boolean> {
  const { error } = await supabase.from('crm_activities').delete().eq('id', id);
  if (error) console.error('[deleteCrmActivity] failed:', error);
  return !error;
}

export async function fetchCrmCommitments(contactId: string): Promise<CrmCommitment[]> {
  const { data, error } = await supabase
    .from('crm_commitments')
    .select('*')
    .eq('contact_id', contactId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[fetchCrmCommitments] failed:', error);
    return [];
  }
  return (data ?? []) as CrmCommitment[];
}

export async function addCrmCommitment(input: CrmCommitmentInput): Promise<boolean> {
  const adminId = await currentUserId();
  const { error } = await supabase.from('crm_commitments').insert({ ...input, sourced_by: adminId });
  if (error) console.error('[addCrmCommitment] failed:', error);
  return !error;
}

export async function deleteCrmCommitment(id: string): Promise<boolean> {
  const { error } = await supabase.from('crm_commitments').delete().eq('id', id);
  if (error) console.error('[deleteCrmCommitment] failed:', error);
  return !error;
}

export async function fetchLinkedUser(userId: string): Promise<CrmLinkedUser | null> {
  const { data: user } = await supabase
    .from('users')
    .select('id, username, full_name, user_type, created_at')
    .eq('id', userId)
    .maybeSingle();
  if (!user) return null;
  const [{ data: profile }, names] = await Promise.all([
    supabase.from('artist_profiles').select('verification_status').eq('id', userId).maybeSingle(),
    fetchPrivateNames(supabase, [userId]),
  ]);
  return withPrivateName(
    { ...user, verification_status: profile?.verification_status ?? null } as CrmLinkedUser,
    names
  );
}

const SEARCH_APP_USERS_LIMIT = 8;

export async function searchAppUsers(term: string): Promise<CrmLinkedUser[]> {
  const cleaned = term.trim().replace(/[%,()]/g, '');
  if (!cleaned) return [];
  // Full names are matched in user_private: users.full_name is blank once the
  // privacy migration is applied, so the users filter alone would only match
  // usernames. Before it, no ids come back and the users filter does the work.
  const nameMatchIds = await searchPrivateNameIds(supabase, cleaned, SEARCH_APP_USERS_LIMIT);
  const idFilter = nameMatchIds.length > 0 ? `,id.in.(${nameMatchIds.join(',')})` : '';
  const { data, error } = await supabase
    .from('users')
    .select('id, username, full_name, user_type, created_at')
    .or(`username.ilike.%${cleaned}%,full_name.ilike.%${cleaned}%${idFilter}`)
    .limit(SEARCH_APP_USERS_LIMIT);
  if (error) {
    console.error('[searchAppUsers] failed:', error);
    return [];
  }
  const rows = (data ?? []) as Omit<CrmLinkedUser, 'verification_status'>[];
  const names = await fetchPrivateNames(supabase, rows.map((u) => u.id));
  return rows.map((u) => ({ ...withPrivateName(u, names), verification_status: null }));
}

export async function linkContactToUser(contactId: string, user: CrmLinkedUser): Promise<CrmContact | null> {
  return updateCrmContact(contactId, {
    linked_user_id: user.id,
    linked_at: new Date().toISOString(),
    link_method: 'manual',
    converted_user_type: user.user_type,
  });
}

export async function unlinkContact(contactId: string): Promise<boolean> {
  const { error } = await supabase.rpc('crm_unlink_user', { p_contact_id: contactId });
  if (error) console.error('[unlinkContact] failed:', error);
  return !error;
}

export function formatStreetAddress(contact: CrmContact): string {
  const cityLine = [[contact.city, contact.state].filter(Boolean).join(', '), contact.postal_code].filter(Boolean).join(' ');
  return [contact.address_line1, contact.address_line2, cityLine].filter(Boolean).join(', ');
}

export async function searchShopContacts(term: string): Promise<CrmContact[]> {
  const cleaned = term.trim().replace(/[%_\\]/g, (ch) => `\\${ch}`);
  if (!cleaned) return [];
  const { data, error } = await supabase
    .from('crm_contacts')
    .select('*')
    .eq('contact_type', 'shop')
    .ilike('display_name', `%${cleaned}%`)
    .order('display_name')
    .limit(SHOP_SEARCH_LIMIT);
  if (error) {
    console.error('[searchShopContacts] failed:', error);
    return [];
  }
  return (data ?? []) as CrmContact[];
}

export async function fetchShopArtists(shopId: string): Promise<CrmContact[]> {
  const { data, error } = await supabase
    .from('crm_contacts')
    .select('*')
    .eq('shop_contact_id', shopId)
    .order('display_name');
  if (error) {
    console.error('[fetchShopArtists] failed:', error);
    return [];
  }
  return (data ?? []) as CrmContact[];
}

/** Finds a CRM contact already tied to this app user, by linked user id or by email. */
export async function findCrmContactForUser(userId: string, email: string | null): Promise<CrmContact | null> {
  const { data: linked, error } = await supabase
    .from('crm_contacts')
    .select('*')
    .eq('linked_user_id', userId)
    .limit(1)
    .maybeSingle();
  if (error) console.error('[findCrmContactForUser] linked lookup failed:', error);
  if (linked) return linked as CrmContact;
  if (!email) return null;

  const escaped = email.trim().replace(/[%_\\]/g, (ch) => `\\${ch}`);
  const { data: byEmail, error: emailError } = await supabase
    .from('crm_contacts')
    .select('*')
    .ilike('email', escaped)
    .limit(1)
    .maybeSingle();
  if (emailError) console.error('[findCrmContactForUser] email lookup failed:', emailError);
  return (byEmail as CrmContact | null) ?? null;
}

export interface CrmUserSource {
  id: string;
  username: string | null;
  full_name: string | null;
  email: string | null;
  user_type: string;
}

interface ArtistProfileForCrm {
  professional_name: string | null;
  shop_name: string | null;
  business_address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country: string | null;
  phone: string | null;
  instagram_handle: string | null;
  specializations: string[] | null;
}

const CONVERTED_USER_TYPES = ['artist', 'canvas', 'enthusiast', 'admin'];
// App user types with a matching CRM contact type; every other user type becomes 'other'.
const CONTACT_TYPE_BY_USER_TYPE: Partial<Record<string, ContactType>> = {
  artist: 'artist',
  enthusiast: 'enthusiast',
};

async function fetchArtistProfileForCrm(userId: string): Promise<ArtistProfileForCrm | null> {
  const { data, error } = await supabase
    .from('artist_profiles')
    .select('professional_name, shop_name, business_address, city, state, zip, country, phone, instagram_handle, specializations')
    .eq('id', userId)
    .maybeSingle();
  if (error) console.error('[fetchArtistProfileForCrm] failed:', error);
  return (data as ArtistProfileForCrm | null) ?? null;
}

/**
 * Builds a new CRM contact from an app user, copying what the admin view can
 * see: name, email, user type, a profile link, and the artist profile's shop,
 * address, phone, Instagram and styles when the user has one. The contact is
 * linked to the user so it counts as converted and is not added twice.
 */
export async function buildCrmContactFromUser(
  user: CrmUserSource,
  ownerId: string,
  profileUrl: string,
): Promise<CrmContactInput> {
  const profile = await fetchArtistProfileForCrm(user.id);
  const [firstName, ...rest] = (user.full_name ?? '').trim().split(/\s+/).filter(Boolean);
  const noteLines = [
    'Added from the admin Users page.',
    user.username ? `Username: @${user.username}` : null,
    `User type: ${labelFor(user.user_type)}`,
    `Profile: ${profileUrl}`,
  ].filter(Boolean);

  return {
    display_name: profile?.professional_name || user.full_name || user.username || 'Unnamed user',
    contact_type: CONTACT_TYPE_BY_USER_TYPE[user.user_type] ?? 'other',
    owner_user_id: ownerId,
    first_name: firstName ?? null,
    last_name: rest.length ? rest.join(' ') : null,
    email: user.email,
    shop_name: profile?.shop_name ?? null,
    address_line1: profile?.business_address ?? null,
    city: profile?.city ?? null,
    state: profile?.state ?? null,
    postal_code: profile?.zip ?? null,
    country: profile?.country || 'US',
    phone: profile?.phone ?? null,
    instagram: profile?.instagram_handle?.replace(/^@/, '') || null,
    styles: profile?.specializations ?? [],
    linked_user_id: user.id,
    linked_at: new Date().toISOString(),
    link_method: 'manual',
    converted_user_type: CONVERTED_USER_TYPES.includes(user.user_type) ? user.user_type : null,
    notes: noteLines.join('\n'),
  };
}

export async function fetchCrmContact(id: string): Promise<CrmContact | null> {
  const { data, error } = await supabase.from('crm_contacts').select('*').eq('id', id).maybeSingle();
  if (error) console.error('[fetchCrmContact] failed:', error);
  return (data as CrmContact | null) ?? null;
}
