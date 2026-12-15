// Full names for the admin screens. Plain JS so `npm test` can check it with a
// stubbed Supabase client; the admin queries pass in lib/supabase's client.
//
// The tat-logue migration 20261215190000_move_name_private.sql moves
// each account's full name off public.users (readable by every logged-in
// user, and blanked to '' for everyone) into user_private.full_name, which row
// security shows only to the owner, admins and web admins. Admin screens read
// the name here first, then fall back to users.full_name, then the username.
//
// Until that migration is applied user_private has no full_name column: the
// read fails with Postgres error 42703 (undefined column), these helpers
// return nothing, and callers keep the users.full_name they already read.
// Only id and full_name are selected, never the other private columns.
//
// Public (non-admin) pages must not import this file.

/** user_private.full_name does not exist yet (migration not applied). */
const UNDEFINED_COLUMN = '42703';
/** Ids per request, so the id list stays well inside a URL. */
export const ID_CHUNK_SIZE = 100;
/** Rows per page when every name is read (PostgREST caps a response at 1000). */
export const PAGE_SIZE = 1000;

function logError(where, error) {
  if (error?.code !== UNDEFINED_COLUMN) console.error(`[${where}] failed:`, error);
}

function addNames(names, rows) {
  for (const row of rows ?? []) {
    const name = typeof row.full_name === 'string' ? row.full_name.trim() : '';
    if (row.id && name) names.set(row.id, name);
  }
}

/**
 * Map of user id to full name from user_private, for the given ids, or for
 * every row the caller may read when ids is left out. Users without a stored
 * name are left out of the map. Returns an empty map on any error.
 */
export async function fetchPrivateNames(client, ids) {
  const names = new Map();
  if (ids) {
    const unique = [...new Set(ids.filter(Boolean))];
    for (let i = 0; i < unique.length; i += ID_CHUNK_SIZE) {
      const { data, error } = await client
        .from('user_private')
        .select('id, full_name')
        .in('id', unique.slice(i, i + ID_CHUNK_SIZE));
      if (error) {
        logError('fetchPrivateNames', error);
        return new Map();
      }
      addNames(names, data);
    }
    return names;
  }
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client
      .from('user_private')
      .select('id, full_name')
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      logError('fetchPrivateNames', error);
      return new Map();
    }
    addNames(names, data);
    if (!data || data.length < PAGE_SIZE) return names;
  }
}

/**
 * The name to show for one user: the private name, else users.full_name
 * (blank after the migration), else the fallback (usually the username).
 */
export function nameFor(names, id, usersFullName, fallback = null) {
  return names.get(id) || usersFullName || fallback;
}

/** The row with full_name taken from user_private when there is one; '' becomes null. */
export function withPrivateName(row, names) {
  return { ...row, full_name: nameFor(names, row.id, row.full_name) };
}

/**
 * Ids of users whose user_private.full_name contains the term (case-insensitive),
 * at most limit of them. The term must already be stripped of %, commas and
 * brackets, as searchAppUsers does. Returns [] on any error.
 */
export async function searchPrivateNameIds(client, term, limit) {
  const { data, error } = await client
    .from('user_private')
    .select('id')
    .ilike('full_name', `%${term}%`)
    .limit(limit);
  if (error) {
    logError('searchPrivateNameIds', error);
    return [];
  }
  return (data ?? []).map((row) => row.id);
}
