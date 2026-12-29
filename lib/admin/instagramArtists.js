// The admin portal's Instagram Artists list (app/admin/instagram-artists), and
// the load script that turns the outreach spreadsheet into SQL
// (scripts/instagram-artists-load.mjs). Plain JS so `npm test` can check it;
// the page passes in lib/supabase's client.
//
// The table is public.instagram_artists
// (supabase/migrations/20261215200000_instagram_artists.sql): admins and web
// admins only. Rows are archived (archived_at), never deleted.

export const TABLE = 'instagram_artists';

/** The outreach list's columns, in its order: the CSV header and the export. */
export const CSV_COLUMNS = [
  'priority',
  'instagram_handle',
  'instagram_link',
  'name_shown',
  'city',
  'state_region',
  'country',
  'area',
  'main_styles',
  'follower_range',
  'shop',
  'why_they_fit',
  'dm_draft',
  'source',
  'what_was_confirmed',
  'on_tatulogue_or_admin_portal',
  'picked',
  'dm_sent_on',
  'answer',
];

/** Columns the page's export adds after the list's own. */
export const EXTRA_EXPORT_COLUMNS = ['notes', 'archived_at', 'created_at', 'updated_at'];

/** What an admin edits in place on the list. */
export const INLINE_FIELDS = ['picked', 'dm_sent_on', 'answer', 'notes'];

/** Text fields the add form takes (besides the handle and priority). */
export const TEXT_FIELDS = [
  'instagram_link',
  'name_shown',
  'city',
  'state_region',
  'country',
  'area',
  'main_styles',
  'follower_range',
  'shop',
  'why_they_fit',
  'dm_draft',
  'source',
  'what_was_confirmed',
  'on_tatulogue_or_admin_portal',
  'answer',
  'notes',
];

export const PRIORITIES = ['A', 'B', 'C'];

const HANDLE_RE = /^[a-z0-9._]{1,30}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Rows per request (PostgREST caps a response at 1000). */
export const PAGE_SIZE = 1000;
const UNIQUE_VIOLATION = '23505';

/**
 * The handle as the table stores it: lower case, no @, no web address around
 * it. The database trigger does the same; this lets the page check first.
 */
export function normalizeHandle(value) {
  let h = String(value ?? '').trim().toLowerCase();
  h = h.replace(/^(https?:\/\/)?((www|m)\.)?(instagram\.com|instagr\.am)\//, '');
  h = h.replace(/[/?#].*$/, '');
  h = h.replace(/^@/, '');
  return h;
}

export function isValidHandle(handle) {
  return HANDLE_RE.test(handle);
}

export function instagramLink(handle) {
  return `https://www.instagram.com/${handle}/`;
}

/** A web address the page may link to: https only (the table refuses others too). */
export function isHttpsLink(value) {
  return typeof value === 'string' && /^https:\/\/\S+$/.test(value.trim());
}

/** Where the handle links to: its stored https link, else its Instagram page. */
export function profileLink(row) {
  return isHttpsLink(row.instagram_link) ? row.instagram_link.trim() : instagramLink(row.instagram_handle);
}

/** A real calendar date written YYYY-MM-DD. */
export function isIsoDate(value) {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function blankToNull(value) {
  const s = typeof value === 'string' ? value.trim() : value;
  return s === '' || s === undefined ? null : s;
}

// ---------------------------------------------------------------------------
// The list on the page

/**
 * Rows that match the page's search box and filters.
 * filters: { search, priority: 'all'|'A'|'B'|'C', area: 'all'|<area>,
 *   picked: 'all'|'yes'|'no', sent: 'all'|'yes'|'no', archived: 'active'|'archived'|'all' }
 */
export function filterInstagramArtists(rows, filters = {}) {
  const {
    search = '',
    priority = 'all',
    area = 'all',
    picked = 'all',
    sent = 'all',
    archived = 'active',
  } = filters;
  const words = search.trim().toLowerCase().replace(/^@/, '').split(/\s+/).filter(Boolean);
  return rows.filter((row) => {
    if (archived === 'active' && row.archived_at) return false;
    if (archived === 'archived' && !row.archived_at) return false;
    if (priority !== 'all' && row.priority !== priority) return false;
    if (area !== 'all' && (row.area ?? '') !== area) return false;
    if (picked === 'yes' && !row.picked) return false;
    if (picked === 'no' && row.picked) return false;
    if (sent === 'yes' && !row.dm_sent_on) return false;
    if (sent === 'no' && row.dm_sent_on) return false;
    if (words.length === 0) return true;
    const haystack = [
      row.instagram_handle,
      row.name_shown,
      row.city,
      row.state_region,
      row.country,
      row.area,
      row.main_styles,
      row.shop,
      row.answer,
      row.notes,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

/** Distinct areas, for the area filter, sorted. */
export function areasOf(rows) {
  return [...new Set(rows.map((r) => (r.area ?? '').trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

/** Counts for the tiles over the list: active rows only. */
export function summarize(rows) {
  const active = rows.filter((r) => !r.archived_at);
  return {
    total: active.length,
    priorityA: active.filter((r) => r.priority === 'A').length,
    picked: active.filter((r) => r.picked).length,
    sent: active.filter((r) => r.dm_sent_on).length,
    answered: active.filter((r) => (r.answer ?? '').trim() !== '').length,
    archived: rows.length - active.length,
  };
}

// ---------------------------------------------------------------------------
// CSV in and out

export function csvCell(value, column) {
  if (value === null || value === undefined) return '';
  let s = typeof value === 'boolean' ? (value ? 'yes' : '') : String(value);
  // A spreadsheet runs a cell starting with = + - @ as a formula: text from a
  // profile must not. The handle column is always @ plus a plain handle.
  if (column !== 'instagram_handle' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** The rows as CSV, in the outreach list's columns, then notes and times. The page adds a BOM for Excel. */
export function toCsv(rows) {
  const cols = [...CSV_COLUMNS, ...EXTRA_EXPORT_COLUMNS];
  const lines = [cols.join(',')];
  for (const row of rows) {
    lines.push(
      cols
        .map((c) => csvCell(c === 'instagram_handle' && row[c] ? `@${row[c]}` : row[c], c))
        .join(',')
    );
  }
  return lines.join('\n') + '\n';
}

/** RFC 4180 CSV to an array of string arrays. Accepts \n or \r\n and a BOM. */
export function parseCsv(text) {
  const src = String(text).replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (quoted) throw new Error('CSV ends inside a quoted cell');
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''));
}

const YES = new Set(['yes', 'y', 'true', 'x', '1', 'si', 'sí']);
const NO = new Set(['', 'no', 'n', 'false', '0']);

/**
 * The outreach CSV's rows as table records. Throws with every problem found
 * (missing column, bad handle, priority, picked or date, a handle twice), so
 * nothing half-loads.
 */
export function recordsFromCsv(text) {
  const [header, ...body] = parseCsv(text);
  if (!header) throw new Error('The CSV is empty');
  const names = header.map((h) => h.trim());
  const missing = CSV_COLUMNS.filter((c) => !names.includes(c));
  if (missing.length) throw new Error(`The CSV lacks these columns: ${missing.join(', ')}`);
  const problems = [];
  const seen = new Map();
  const records = body.map((cells, index) => {
    const line = `row ${index + 1}`;
    const raw = Object.fromEntries(names.map((n, i) => [n, cells[i] ?? '']));
    const handle = normalizeHandle(raw.instagram_handle);
    if (!isValidHandle(handle)) problems.push(`${line}: handle "${raw.instagram_handle}" is not an Instagram handle`);
    if (seen.has(handle)) problems.push(`${line}: @${handle} is also on ${seen.get(handle)}`);
    seen.set(handle, line);
    const priority = raw.priority.trim().toUpperCase();
    if (!PRIORITIES.includes(priority)) problems.push(`${line}: priority "${raw.priority}" is not A, B or C`);
    const pickedText = raw.picked.trim().toLowerCase();
    if (!YES.has(pickedText) && !NO.has(pickedText)) problems.push(`${line}: picked "${raw.picked}" is not yes or empty`);
    const sentOn = raw.dm_sent_on.trim();
    if (sentOn && !isIsoDate(sentOn)) problems.push(`${line}: dm_sent_on "${raw.dm_sent_on}" is not a YYYY-MM-DD date`);
    const record = { priority, instagram_handle: handle };
    for (const field of TEXT_FIELDS) {
      if (field === 'notes') continue;
      record[field] = blankToNull(raw[field] ?? '');
    }
    record.instagram_link = record.instagram_link ?? instagramLink(handle);
    if (!isHttpsLink(record.instagram_link)) problems.push(`${line}: instagram_link "${raw.instagram_link}" does not start with https://`);
    record.picked = YES.has(pickedText);
    record.dm_sent_on = sentOn || null;
    record.notes = blankToNull(raw.notes ?? '');
    return record;
  });
  if (problems.length) throw new Error(`The CSV has problems (rows counted after the header):\n${problems.join('\n')}`);
  if (records.length === 0) throw new Error('The CSV has no artists in it');
  return records;
}

// ---------------------------------------------------------------------------
// The load file

/** Column order of the load file's insert. */
export const LOAD_COLUMNS = [...CSV_COLUMNS, 'notes'];

function sqlLiteral(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  // Standard SQL string: only the quote is special (standard_conforming_strings
  // is on in Supabase and every Postgres since 9.1). No NUL bytes allowed.
  const s = String(value);
  if (s.includes('\u0000')) throw new Error('A value holds a NUL byte');
  return `'${s.replace(/'/g, "''")}'`;
}

/**
 * SQL that adds the records to public.instagram_artists. Safe to run twice:
 * a handle already in the table is skipped, so nothing an admin changed
 * (picked, sent date, answer, notes, archive) is ever overwritten.
 */
export function buildLoadSql(records, { from = 'the outreach list' } = {}) {
  if (!records.length) throw new Error('No artists to load');
  const cols = LOAD_COLUMNS;
  const source = String(from).replace(/[\r\n]+/g, ' ');
  const values = records.map(
    (r) => `  (${cols.map((c) => (c === 'dm_sent_on' && r[c] ? `${sqlLiteral(r[c])}::date` : sqlLiteral(r[c]))).join(', ')})`
  );
  return [
    `-- Load the Instagram artists from ${source} into public.instagram_artists.`,
    `-- ${records.length} rows. Made by scripts/instagram-artists-load.mjs in the tatulogue-web repository.`,
    '-- Run after supabase/migrations/20261215200000_instagram_artists.sql, in the SQL editor.',
    '-- Safe to run twice: a handle already in the table is skipped, so admins\' edits stay.',
    '-- Shows how many rows it added and how many are in the table afterwards.',
    '',
    'begin;',
    '',
    'with added as (',
    `  insert into public.instagram_artists (${cols.join(', ')})`,
    '  values',
    values.join(',\n'),
    '  on conflict (instagram_handle) do nothing',
    '  returning 1',
    ')',
    'select (select count(*) from added) as rows_added,',
    '       (select count(*) from public.instagram_artists) + (select count(*) from added) as rows_in_table;',
    '',
    'commit;',
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Reads and writes, with the signed-in admin's client

function logError(where, error) {
  console.error(`[instagramArtists.${where}] failed:`, error);
}

/** Every row the signed-in user may read (none unless an admin). */
export async function fetchInstagramArtists(client) {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client
      .from(TABLE)
      .select('*')
      .order('priority', { ascending: true })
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

/** The patch the page may send for one in-place edit, or null if it is not allowed. */
export function inlinePatch(field, value) {
  if (!INLINE_FIELDS.includes(field)) return null;
  if (field === 'picked') return typeof value === 'boolean' ? { picked: value } : null;
  if (field === 'dm_sent_on') {
    const v = blankToNull(value ?? '');
    if (v !== null && !isIsoDate(v)) return null;
    return { dm_sent_on: v };
  }
  return { [field]: blankToNull(value ?? '') };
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

export async function archiveInstagramArtist(client, id) {
  return updateRow(client, id, { archived_at: new Date().toISOString() }, 'archive');
}

export async function restoreInstagramArtist(client, id) {
  return updateRow(client, id, { archived_at: null }, 'restore');
}

/** The add form's values as a row to insert, or { error } in words for the admin. */
export function newRowFromForm(form) {
  const handle = normalizeHandle(form.instagram_handle);
  if (!isValidHandle(handle)) {
    return { error: 'Enter the Instagram handle: letters, numbers, dots and underscores, up to 30.' };
  }
  const priority = String(form.priority ?? 'B').toUpperCase();
  if (!PRIORITIES.includes(priority)) return { error: 'Pick priority A, B or C.' };
  const row = { instagram_handle: handle, priority, picked: Boolean(form.picked) };
  for (const field of TEXT_FIELDS) row[field] = blankToNull(form[field] ?? '');
  row.instagram_link = row.instagram_link ?? instagramLink(handle);
  if (!isHttpsLink(row.instagram_link)) return { error: 'The Instagram link must start with https://, or leave it empty.' };
  const sentOn = blankToNull(form.dm_sent_on ?? '');
  if (sentOn !== null && !isIsoDate(sentOn)) return { error: 'The DM date must be a real date.' };
  row.dm_sent_on = sentOn;
  return { row };
}

/** Adds one artist. A handle already on the list (archived too) is refused by name. */
export async function createInstagramArtist(client, form) {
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
