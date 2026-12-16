import type { SupabaseClient } from '@supabase/supabase-js';

export interface PostItem {
  file: string;
  w: number;
  h: number;
  kind: 'slide' | 'shot' | 'cover' | 'card' | 'story' | string;
  label: string;
  need?: string;
  secs?: number;
  card?: string;
  rect?: { x: number; y: number; w: number; h: number; r: number } | null;
}

export interface RecordShot {
  what: string;
  len: string;
  way: string;
  steps: string[];
  note?: string;
  optional?: boolean;
}

export interface PostAlt {
  title: string;
  format: string;
  when: string;
  link: string;
  caption: string;
  tags: string;
}

export interface PlanPost {
  n: string;
  date: string;
  format: string;
  aud: string;
  lang: string;
  title: string;
  why: string;
  link: string;
  caption: string;
  tags: string;
  folder: string;
  items: PostItem[];
  record: RecordShot[];
  notes: string[];
  reelPlan: Array<[string, string, string | null, string]>;
  alt: PostAlt | null;
  altItems: PostItem[];
  postedAt: string | null;
  postedBy: string | null;
}

export const TABLE: string;
export const BUCKET: string;
export const KEEP_DAYS: number;
export const SIGNED_SECONDS: number;

export function localDay(d?: Date): string;
export function isIsoDate(s: unknown): boolean;
export function daysSince(date: string, today: string): number;
export function formatDay(date: string, opts?: Intl.DateTimeFormatOptions): string;
export function isHttpsLink(url: unknown): boolean;
export function rowToPost(row: Record<string, unknown>): PlanPost;
export function isSafeFile(file: unknown): boolean;
export function mediaPath(post: PlanPost, item: PostItem, kind?: 'img' | 'vid'): string | null;
export function hasClip(item: PostItem): boolean;
export function mediaPaths(posts: PlanPost[]): string[];
export function fileName(post: PlanPost, item: PostItem, ext?: string): string;
export function fullCaption(src: { caption: string; tags: string }): string;
export function livePosts(posts: PlanPost[], today: string): PlanPost[];
export function needsShots(p: PlanPost): boolean;
export function postState(p: PlanPost): ['done' | 'need' | 'ready', string];
export function progress(posts: PlanPost[]): { posted: number; total: number; percent: number };
export function nextUp(live: PlanPost[], today: string): PlanPost | null;
export function recordRows(live: PlanPost[]): Array<{ post: PlanPost; rec: RecordShot }>;
export function fetchPostPlan(client: SupabaseClient): Promise<{ posts: PlanPost[]; error: string | null }>;
export function signMedia(
  client: SupabaseClient,
  paths: string[],
  seconds?: number
): Promise<{ urls: Record<string, string>; error: string | null }>;
export function setPosted(
  client: SupabaseClient,
  n: string,
  posted: boolean
): Promise<{ post: PlanPost | null; error: string | null }>;
export function buildLoadSql(deck: unknown[], folder: string): string;

export interface PostRequest {
  id: string;
  direction: string;
  audience: 'fans' | 'artists' | 'both';
  topic: string | null;
  format: 'any' | 'photo' | 'carousel' | 'reel' | 'story';
  wanted_date: string | null;
  language: 'English' | 'Spanish' | 'Both';
  must_include: string | null;
  links: string | null;
  notes: string | null;
  status: 'new' | 'in_progress' | 'done' | 'declined';
  post_n: string | null;
  team_note: string | null;
  requested_by: string | null;
  requested_at: string;
  updated_at: string;
}

export type RequestForm = Partial<Record<'direction' | 'audience' | 'topic' | 'format' | 'wanted_date' | 'language' | 'must_include' | 'links' | 'notes', string>>;

export const REQUEST_TABLE: string;
export const AUDIENCES: Array<[string, string]>;
export const FORMATS: Array<[string, string]>;
export const LANGUAGES: string[];
export const REQUEST_STATUS: Record<string, string>;
export const REQUEST_FIELDS: string[];
export function requestFromForm(form: RequestForm, today?: string): { row: Record<string, string | null> | null; error: string | null };
export function fetchRequests(client: SupabaseClient): Promise<{ requests: PostRequest[]; error: string | null }>;
export function createRequest(
  client: SupabaseClient,
  form: RequestForm,
  today?: string
): Promise<{ request: PostRequest | null; error: string | null }>;
