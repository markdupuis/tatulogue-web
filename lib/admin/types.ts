// 'resolved' is legacy: existing reports were migrated to 'closed' and it's
// no longer offered as an action here, but it stays in the type since the
// Flutter app's own admin screen can still write it.
export type ReportStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type ReportType = 'bug' | 'feature_request';
export type Priority = 'low' | 'medium' | 'high' | 'critical';

export interface BugReport {
  id: string;
  reporter_id: string;
  reporter_username: string | null;
  title: string;
  description: string;
  steps_to_reproduce: string | null;
  expected_behavior: string | null;
  actual_behavior: string | null;
  device_info: string | null;
  status: ReportStatus;
  priority: Priority;
  report_type: ReportType;
  created_at: string;
}

export type RoadmapStatus = 'backlog' | 'planned' | 'in_progress' | 'completed';

export interface RoadmapItem {
  id: string;
  title: string;
  description: string | null;
  status: RoadmapStatus;
  priority: number;
  quarter: string | null;
  category: string | null;
  source_bug_id: string | null;
  start_date: string | null;
  due_date: string | null;
  progress: number;
  assignees: string[];
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  user_id: string;
  name: string;
}

export type AffiliateSource = 'manual' | 'auto' | null;

export interface FindMeRow {
  image_url: string | null;
  source: 'template' | 'uploaded';
  needs_photo: boolean;
  instagram_sent_at: string | null;
}

export interface AdminUser {
  id: string;
  username: string | null;
  full_name: string | null;
  email: string | null;
  user_type: string;
  avatar: string | null;
  created_at: string;
  post_count: number;
  affiliate_code: string | null;
  affiliate_confirmed: boolean;
  affiliate_source: AffiliateSource;
  /** null when the block list couldn't be read. */
  banned: boolean | null;
  /** Their "Find me on Tatulogue" image; null when that list couldn't be read. */
  find_me: FindMeRow | null;
}

export interface AffiliateOption {
  code: string;
  name: string | null;
}

export interface SearchQueryStat {
  query: string;
  count: number;
}

export interface EventCountStat {
  event: string;
  count: number;
}

/** One row of the app_link_visit_people_counts view: visits from people to
 * /app or /get/<code> in one week, for one source and one device type.
 * sweep_visits counts the crawler-sweep visits left out of visits; it is
 * missing when the page falls back to app_link_visit_counts. */
export interface AppLinkVisitStat {
  week: string;
  link: 'app' | 'get';
  code: string | null;
  src: string;
  platform: 'ios' | 'android' | 'desktop';
  visits: number;
  qr_page_scans: number;
  /** Of visits, how many were sent to the App Store / Google Play (absent
   * before 20261214210000_app_link_visit_store.sql; null-store visits got a page). */
  to_app_store?: number;
  to_google_play?: number;
  sweep_visits?: number;
}

/** One row of signup_source_counts: new accounts per week, source and platform. */
export interface SignupSourceStat {
  week: string;
  src: string;
  platform: 'web' | 'ios' | 'android';
  signups: number;
  /** How many of these accounts are also in the answer rows. Missing before Tat-logue migration 20261229071000. */
  also_counted?: number;
}

export interface ScreenVisitStat {
  screen: string;
  count: number;
}

export interface PostStat {
  id: string;
  title: string;
  author_type: string;
  likes: number;
  comments: number;
  created_at: string;
}

export interface OverviewMetrics {
  users: number;
  posts: number;
  comments: number;
  openBugs: number;
  totalEvents: number;
  searches: number;
}

export type BlogIdeaStatus = 'idea' | 'writing' | 'published';

export interface BlogIdea {
  id: string;
  title: string;
  angle: string | null;
  target_keyword: string | null;
  category: string | null;
  status: BlogIdeaStatus;
  published_slug: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExistingPostSummary {
  slug: string;
  title: string;
  category: string;
  date: string;
}

export type VerificationStatus = 'pending' | 'verified' | 'rejected';

export interface ArtistRow {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar: string | null;
  professional_name: string;
  shop_name: string | null;
  business_address: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country: string | null;
  phone: string | null;
  email: string | null;
  instagram_handle: string | null;
  specializations: string[];
  verification_status: VerificationStatus;
  created_at: string | null;
  /** Storage path of the Bloodborne Pathogen Certificate, if one is on file. */
  certificate_doc: string | null;
  cert_expires_at: string | null;
  /** The "Bloodborne pathogen certified" mark; only an admin's approval sets it. */
  has_bloodborne_pathogen_cert: boolean;
}

export interface ArtistDocPaths {
  id_doc: string | null;
  license_doc: string | null;
  certificate_doc: string | null;
}

export interface WaitlistEntry {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  state: string;
  city: string | null;
  account_type: string;
  created_at: string;
}

export interface AffiliateStat {
  code: string;
  name: string | null;
  clicks: number;
  installs: number;
  signups: number;
  confirmedSignups: number;
  unverifiedSignups: number;
  manualAssignments: number; // manual_affiliate_overrides rows, never part of signups
  conversionPct: number; // signups / clicks, 0 when clicks is 0
}
