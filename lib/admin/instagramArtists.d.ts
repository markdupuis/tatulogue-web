import type { SupabaseClient } from '@supabase/supabase-js';

export type Priority = 'A' | 'B' | 'C';

export interface InstagramArtist {
  id: string;
  priority: Priority;
  instagram_handle: string;
  instagram_link: string | null;
  name_shown: string | null;
  city: string | null;
  state_region: string | null;
  country: string | null;
  area: string | null;
  main_styles: string | null;
  follower_range: string | null;
  shop: string | null;
  why_they_fit: string | null;
  dm_draft: string | null;
  source: string | null;
  what_was_confirmed: string | null;
  on_tatulogue_or_admin_portal: string | null;
  picked: boolean;
  dm_sent_on: string | null;
  answer: string | null;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export type InlineField = 'picked' | 'dm_sent_on' | 'answer' | 'notes';

export interface InstagramArtistFilters {
  search?: string;
  priority?: 'all' | Priority;
  area?: string;
  picked?: 'all' | 'yes' | 'no';
  sent?: 'all' | 'yes' | 'no';
  archived?: 'active' | 'archived' | 'all';
}

export interface InstagramArtistSummary {
  total: number;
  priorityA: number;
  picked: number;
  sent: number;
  answered: number;
  archived: number;
}

export type InstagramArtistForm = Partial<Record<keyof InstagramArtist, string | boolean | null>>;

export interface RowResult {
  row: InstagramArtist | null;
  error: string | null;
}

export const TABLE: string;
export const CSV_COLUMNS: string[];
export const EXTRA_EXPORT_COLUMNS: string[];
export const INLINE_FIELDS: InlineField[];
export const TEXT_FIELDS: string[];
export const PRIORITIES: Priority[];
export const PAGE_SIZE: number;
export const LOAD_COLUMNS: string[];

export function normalizeHandle(value: unknown): string;
export function isValidHandle(handle: string): boolean;
export function instagramLink(handle: string): string;
export function isHttpsLink(value: unknown): boolean;
export function profileLink(row: Pick<InstagramArtist, 'instagram_link' | 'instagram_handle'>): string;
export function blankToNull(value: unknown): unknown;
export function csvCell(value: unknown, column: string): string;
export function isIsoDate(value: string): boolean;
export function filterInstagramArtists(rows: InstagramArtist[], filters?: InstagramArtistFilters): InstagramArtist[];
export function areasOf(rows: Pick<InstagramArtist, 'area'>[]): string[];
export function summarize(rows: Pick<InstagramArtist, 'archived_at' | 'priority' | 'picked' | 'dm_sent_on' | 'answer'>[]): InstagramArtistSummary;
export function toCsv(rows: InstagramArtist[]): string;
export function parseCsv(text: string): string[][];
export function recordsFromCsv(text: string): Record<string, string | boolean | null>[];
export function buildLoadSql(records: Record<string, string | boolean | null>[], options?: { from?: string }): string;
export function fetchInstagramArtists(client: SupabaseClient): Promise<{ rows: InstagramArtist[]; error: string | null }>;
export function inlinePatch(field: string, value: unknown): Partial<InstagramArtist> | null;
export function saveInlineEdit(client: SupabaseClient, id: string, field: InlineField, value: string | boolean | null): Promise<RowResult>;
export function archiveInstagramArtist(client: SupabaseClient, id: string): Promise<RowResult>;
export function restoreInstagramArtist(client: SupabaseClient, id: string): Promise<RowResult>;
export function newRowFromForm(form: InstagramArtistForm): { row?: Record<string, unknown>; error?: string };
export function createInstagramArtist(client: SupabaseClient, form: InstagramArtistForm): Promise<RowResult>;
