// The admin portal's Blocked Instagram list (app/admin/blocked-instagram).
// Plain JS so `npm test` can check it; the page passes in lib/supabase's
// client. The table and the sign-up checks are in
// supabase/migrations/20261222030000_blocked_instagram_usernames.sql.

import { PAGE_SIZE, isValidHandle, normalizeHandle } from './instagramArtists.js';

export const TABLE = 'blocked_instagram_usernames';
const COLUMNS = 'id, username, created_at';
const UNIQUE_VIOLATION = '23505';

/** What was typed or pasted as a bare username, without invisible characters. */
export function cleanUsername(value) {
  return normalizeHandle(String(value ?? '').replace(/[\u200b-\u200f\u2060\ufeff]/g, ''));
}

function logError(where, error) {
  console.error(`[blockedInstagram.${where}] failed:`, error);
}

/** Every blocked username, newest first (none unless an admin). */
export async function fetchBlockedInstagram(client) {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client
      .from(TABLE)
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      logError('fetch', error);
      return { rows, error: 'The list could not be loaded. Reload the page to try again.' };
    }
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return { rows, error: null };
  }
}

export async function addBlockedInstagram(client, value) {
  const username = cleanUsername(value);
  if (!isValidHandle(username)) {
    return { row: null, error: 'Enter an Instagram username: letters, numbers, dots and underscores, up to 30.' };
  }
  const { data, error } = await client.from(TABLE).insert({ username }).select(COLUMNS).maybeSingle();
  if (error || !data) {
    if (error?.code === UNIQUE_VIOLATION) return { row: null, error: `@${username} is already blocked.` };
    if (error) logError('add', error);
    return { row: null, error: 'Not added. Check your connection and try again.' };
  }
  return { row: data, error: null };
}

export async function removeBlockedInstagram(client, id) {
  const { error } = await client.from(TABLE).delete().eq('id', id);
  if (error) {
    logError('remove', error);
    return { error: 'Not removed. Check your connection and try again.' };
  }
  return { error: null };
}
