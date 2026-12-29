import type { SupabaseClient } from '@supabase/supabase-js';
import type { InlineField, InstagramArtistFilters, Priority } from './instagramArtists';

export interface AltInfluencer {
  id: string;
  priority: Priority;
  instagram_handle: string;
  instagram_link: string | null;
  name_shown: string | null;
  city: string | null;
  state_region: string | null;
  country: string | null;
  area: string | null;
  scenes: string | null;
  followers: number | null;
  followers_checked_on: string | null;
  other_platforms: string | null;
  why_they_could_pivot: string | null;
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

export type AltInfluencerFilters = InstagramArtistFilters;
export type AltInfluencerForm = Partial<Record<keyof AltInfluencer, string | boolean | null>>;

export interface RowResult {
  row: AltInfluencer | null;
  error: string | null;
}

export const TABLE: string;
export const TEXT_FIELDS: string[];
export const CSV_COLUMNS: string[];

export function parseFollowers(value: unknown): number | null;
export function formatFollowers(n: number | null | undefined): string;
export function filterAltInfluencers(rows: AltInfluencer[], filters?: AltInfluencerFilters): AltInfluencer[];
export function toCsv(rows: AltInfluencer[]): string;
export function fetchAltInfluencers(client: SupabaseClient): Promise<{ rows: AltInfluencer[]; error: string | null }>;
export function saveInlineEdit(client: SupabaseClient, id: string, field: InlineField, value: string | boolean | null): Promise<RowResult>;
export function setArchived(client: SupabaseClient, id: string, archived: boolean): Promise<RowResult>;
export function newRowFromForm(form: AltInfluencerForm): { row?: Record<string, unknown>; error?: string };
export function createAltInfluencer(client: SupabaseClient, form: AltInfluencerForm): Promise<RowResult>;
