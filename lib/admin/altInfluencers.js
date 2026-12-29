// The admin portal's Alt Influencers list (app/admin/alt-influencers): goth,
// punk, metal, alt fashion and tattooed creators to invite. The same list
// format as the Instagram Artists page, on its own table,
// public.alt_influencers (supabase/migrations/20261229030000_alt_influencers.sql).
// Admins and web admins only. Rows are archived (archived_at), never deleted.
// Handles, links, dates and CSV cells are handled by the Instagram Artists helpers.
import {
  PAGE_SIZE,
  PRIORITIES,
  blankToNull,
  csvCell,
  inlinePatch,
  instagramLink,
  isHttpsLink,
  isIsoDate,
  isValidHandle,
  normalizeHandle,
} from './instagramArtists.js';

export const TABLE = 'alt_influencers';

/** Text fields the add form takes, besides the handle, priority, followers and dates. */
export const TEXT_FIELDS = [
  'instagram_link',
  'name_shown',
  'city',
  'state_region',
  'country',
  'area',
  'scenes',
  'other_platforms',
  'why_they_could_pivot',
  'dm_draft',
  'source',
  'what_was_confirmed',
  'on_tatulogue_or_admin_portal',
  'answer',
  'notes',
];

/** The export's columns, in order. */
export const CSV_COLUMNS = [
  'priority',
  'instagram_handle',
  'instagram_link',
  'name_shown',
  'followers',
  'followers_checked_on',
  'scenes',
  'city',
  'state_region',
  'country',
  'area',
  'other_platforms',
  'why_they_could_pivot',
  'dm_draft',
  'source',
  'what_was_confirmed',
  'on_tatulogue_or_admin_portal',
  'picked',
  'dm_sent_on',
  'answer',
  'notes',
  'archived_at',
  'created_at',
  'updated_at',
];

const UNIQUE_VIOLATION = '23505';
const MAX_FOLLOWERS = 2147483647;

/**
 * A follower count as typed ("408.7K", "1.2m", "95,000") as a whole number;
 * null when empty, NaN when it is not a count.
 */
export function parseFollowers(value) {
  const s = String(value ?? '').trim().toLowerCase().replace(/,/g, '');
  if (s === '') return null;
  const m = /^(\d+(?:\.\d+)?)\s*([km]?)$/.exec(s);
  if (!m) return NaN;
  const n = Math.round(Number(m[1]) * { '': 1, k: 1e3, m: 1e6 }[m[2]]);
  return n <= MAX_FOLLOWERS ? n : NaN;
}

/** 408700 as "408.7K", 3200000 as "3.2M". */
export function formatFollowers(n) {
  if (n === null || n === undefined) return '';
  if (n >= 999950) return `${Number((n / 1e6).toFixed(1))}M`;
  if (n >= 1000) return `${Number((n / 1e3).toFixed(1))}K`;
  return String(n);
}

/** Rows that match the page's search box and filters (as on Instagram Artists). */
export function filterAltInfluencers(rows, filters = {}) {
  const { search = '', priority = 'all', area = 'all', picked = 'all', sent = 'all', archived = 'active' } = filters;
  const words = search.trim().toLowerCase().replace(/^@/, '').split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (archived === 'active' && row.archived_at) return false;
    if (archived === 'archived' && !row.archived_at) return false;
    if (priority !== 'all' && row.priority !== priority) return false;
    if (area !== 'all' && (row.area ?? '') !== area) return false;
    if (picked !== 'all' && Boolean(row.picked) !== (picked === 'yes')) return false;
    if (sent !== 'all' && Boolean(row.dm_sent_on) !== (sent === 'yes')) return false;
    const haystack = [
      row.instagram_handle,
      row.name_shown,
      row.city,
      row.state_region,
      row.country,
      row.area,
      row.scenes,
      row.other_platforms,
      row.why_they_could_pivot,
      row.answer,
      row.notes,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

/** The rows as CSV. The page adds a BOM for Excel. */
export function toCsv(rows) {
  const lines = rows.map((row) =>
    CSV_COLUMNS.map((c) => csvCell(c === 'instagram_handle' && row[c] ? `@${row[c]}` : row[c], c)).join(',')
  );
  return [CSV_COLUMNS.join(','), ...lines].join('\n') + '\n';
}

function logError(where, error) {
  console.error(`[altInfluencers.${where}] failed:`, error);
}

/** Every row the signed-in user may read (none unless an admin). */
export async function fetchAltInfluencers(client) {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client
      .from(TABLE)
      .select('*')
      .order('followers', { ascending: false, nullsFirst: false })
      .order('instagram_handle', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) {
      logError('fetch', error);
      return { rows, error: 'The list could not be loaded. Reload the page to try again.' };
    }
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return { rows, error: null };
  }
}

async function updateRow(client, id, patch, where) {
  const { data, error } = await client.from(TABLE).update(patch).eq('id', id).select('*').maybeSingle();
  if (error || !data) {
    if (error) logError(where, error);
    return { row: null, error: 'Not saved. Check your connection and try again.' };
  }
  return { row: data, error: null };
}

/** Saves one in-place edit (picked, dm_sent_on, answer or notes). */
export async function saveInlineEdit(client, id, field, value) {
  const patch = inlinePatch(field, value);
  if (!patch) return { row: null, error: 'That value can\'t be saved here.' };
  return updateRow(client, id, patch, 'save');
}

export async function setArchived(client, id, archived) {
  return updateRow(client, id, { archived_at: archived ? new Date().toISOString() : null }, 'archive');
}

/** The add form's values as a row to insert, or { error } in words for the admin. */
export function newRowFromForm(form) {
  const handle = normalizeHandle(form.instagram_handle);
  if (!isValidHandle(handle)) {
    return { error: 'Enter the Instagram handle: letters, numbers, dots and underscores, up to 30.' };
  }
  const priority = String(form.priority ?? 'B').toUpperCase();
  if (!PRIORITIES.includes(priority)) return { error: 'Pick priority A, B or C.' };
  const followers = parseFollowers(form.followers);
  if (Number.isNaN(followers)) return { error: 'Followers must be a number, like 95000, 95K or 1.2M.' };
  const row = { instagram_handle: handle, priority, picked: Boolean(form.picked), followers };
  for (const field of TEXT_FIELDS) row[field] = blankToNull(form[field] ?? '');
  row.instagram_link = row.instagram_link ?? instagramLink(handle);
  if (!isHttpsLink(row.instagram_link)) return { error: 'The Instagram link must start with https://, or leave it empty.' };
  for (const [field, label] of [['followers_checked_on', 'follower count date'], ['dm_sent_on', 'DM date']]) {
    row[field] = blankToNull(form[field] ?? '');
    if (row[field] !== null && !isIsoDate(row[field])) return { error: `The ${label} must be a real date.` };
  }
  return { row };
}

/** Adds one influencer. A handle already on the list (archived too) is refused by name. */
export async function createAltInfluencer(client, form) {
  const { row, error: formError } = newRowFromForm(form);
  if (formError) return { row: null, error: formError };
  const { data, error } = await client.from(TABLE).insert(row).select('*').maybeSingle();
  if (error || !data) {
    if (error?.code === UNIQUE_VIOLATION) {
      return { row: null, error: `@${row.instagram_handle} is already on the list (look under Archived too).` };
    }
    if (error) logError('create', error);
    return { row: null, error: 'Not added. Check your connection and try again.' };
  }
  return { row: data, error: null };
}
