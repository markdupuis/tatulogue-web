import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminUser, FindMeRow } from './types';

export const FIND_ME_STATUS: {
  sent: string;
  notSent: string;
  needsPhoto: string;
  needsTattoo: string;
  none: string;
};
export const EMPTY_FIND_ME: FindMeRow;

export interface TattooPost {
  media_urls: string[] | null;
  like_user_ids: string[] | null;
  content_type: string;
  is_nsfw: boolean | null;
  ai_detection_status: string | null;
}

export function findMeStatus(user: Pick<AdminUser, 'user_type' | 'avatar' | 'post_count' | 'find_me'>): string | null;
export function fetchFindMeImages(client: SupabaseClient): Promise<Map<string, FindMeRow>>;
export function fetchTattooChoices(client: SupabaseClient, artistId: string): Promise<string[]>;
export function pickTattoos(posts: TattooPost[]): string[];
export function fetchInstagramHandle(client: SupabaseClient, artistId: string): Promise<string | null>;
export function cleanInstagramHandle(value: string | null | undefined): string | null;
export function buildCaption(username: string, instagramHandle: string | null): string;
export function saveFindMeImage(
  client: SupabaseClient,
  artistId: string,
  blob: Blob,
  fetchImpl?: typeof fetch
): Promise<{ ok: true; row: FindMeRow } | { ok: false; error: string }>;
export function setInstagramSent(
  client: SupabaseClient,
  artistId: string,
  sent: boolean
): Promise<{ ok: true; instagram_sent_at: string | null } | { ok: false; error: string }>;
export function downloadFindMeBlob(blob: Blob, username: string): void;
export function downloadFindMeImage(imageUrl: string, username: string): Promise<void>;
