import type { SupabaseClient } from '@supabase/supabase-js';

export interface PatchNotesPhoto {
  id: string;
  src: string;
  who: string;
  photographer: string;
  page: string;
}

export interface Release {
  id: string;
  version: string;
  /** Null until it is out on both stores. */
  released_on: string | null;
  notes: string;
  /** A PHOTOS id, or null for a photo from someone's device. */
  photo: string | null;
  image_url: string | null;
  instagram_sent_at: string | null;
  app_post_id: string | null;
  app_posted_at: string | null;
  created_at: string;
}

type Result = Promise<{ release: Release; error: null } | { release: null; error: string }>;

export const PHOTOS: PatchNotesPhoto[];
export function findPhoto(id: string | null): PatchNotesPhoto | null;
export function suggestPhoto(releases: Pick<Release, 'photo'>[]): string;
export function noteLines(notes: string): string[];
export function buildCaption(release: Pick<Release, 'version' | 'notes'>): string;
export function sortReleases<T extends { version: string }>(releases: T[]): T[];
export function fetchReleases(client: SupabaseClient): Promise<{ releases: Release[]; error: string | null }>;
export function addRelease(
  client: SupabaseClient,
  release: { version: string; released_on: string; notes: string; photo: string }
): Result;
export function updateRelease(
  client: SupabaseClient,
  id: string,
  changes: Partial<Pick<Release, 'released_on' | 'notes' | 'instagram_sent_at'>>
): Result;
export function saveReleaseImage(
  client: SupabaseClient,
  release: Release,
  blob: Blob,
  photoId: string | null,
  fetchImpl?: typeof fetch
): Result;
export function postReleaseToApp(client: SupabaseClient, id: string, caption: string): Result;
export function patchNotesFileName(version: string): string;
export function downloadBlob(blob: Blob, fileName: string): void;
