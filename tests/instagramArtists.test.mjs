// The admin portal's Instagram Artists list: its table
// (supabase/migrations/20261215200000_instagram_artists.sql), the page's
// helpers (lib/admin/instagramArtists.js), the load script
// (scripts/instagram-artists-load.mjs) and the page itself.
//
// The database checks run the migration in PGlite (Postgres compiled to
// WebAssembly, in this process: no server, no network), with Supabase's roles,
// auth.uid(), admin tables and default privileges set up as on the live
// project. All artists here are made up.
// Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync, execSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import {
  CSV_COLUMNS,
  INLINE_FIELDS,
  areasOf,
  buildLoadSql,
  filterInstagramArtists,
  inlinePatch,
  isIsoDate,
  isValidHandle,
  newRowFromForm,
  normalizeHandle,
  parseCsv,
  profileLink,
  recordsFromCsv,
  saveInlineEdit,
  summarize,
  toCsv,
} from '../lib/admin/instagramArtists.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const MIGRATION = read('../supabase/migrations/20261215200000_instagram_artists.sql');
const STATEMENTS = MIGRATION.replace(/--.*$/gm, ''); // without comments

const ADMIN = '11111111-1111-4111-8111-111111111111';
const WEB_ADMIN = '22222222-2222-4222-8222-222222222222';
const USER = '33333333-3333-4333-8333-333333333333';

// Supabase as the live project has it (read 15 Dec 2026): the anon,
// authenticated and service_role roles; auth.uid() from the request's JWT;
// public.admins and public.web_admins with is_admin() and is_web_admin()
// (security definer, as live); and default privileges that give anon and
// authenticated every right on each new table and function in public.
const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  create table public.admins (user_id uuid primary key);
  create table public.web_admins (id uuid primary key default gen_random_uuid(), user_id uuid unique);
  create function public.is_admin() returns boolean language sql stable security definer
    set search_path = public as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
  create function public.is_web_admin() returns boolean language sql stable security definer
    set search_path = public as $$ select exists (select 1 from public.web_admins where user_id = auth.uid()) $$;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  insert into public.admins values ('${ADMIN}');
  insert into public.web_admins (user_id) values ('${WEB_ADMIN}');
`;

const CSV_HEADER = CSV_COLUMNS.join(',');
const FIXTURE_CSV = [
  CSV_HEADER,
  'A,@Made.Up_One,https://www.instagram.com/made.up_one/,Made Up One,Salt Lake City,UT,USA,Utah and Idaho,fine line; realism,5k-10k,Test Shop,"Fine line, in SLC","English, draft 1 or 2",https://example.com/list,handle from a list,No match (checked 2026-12-14),,,',
  'B,@made_up_two,,Made Up Two,Mexico City,CDMX,Mexico,Mexico,blackwork,unconfirmed,,"Says ""hola""","Spanish (Mexico), draft 3 or 4",https://example.com/mx,handle seen,No match (checked 2026-12-14),yes,2026-12-10,Said yes',
  'C,made.up.three,,,,,USA,"West (CO, CA, WA, NV, NM)",traditional,unconfirmed,,"Two\nlines",English,https://example.com/old,,No match (checked 2026-12-14),,,',
].join('\n') + '\n';

async function freshDb() {
  const db = new PGlite();
  await db.exec(SUPABASE);
  await db.exec(MIGRATION);
  return db;
}

/** Runs sql as a request from role (anon or authenticated), signed in as uid. */
async function as(db, role, uid, sql, params) {
  await db.exec(`set role ${role}`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? '']);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec('reset role');
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
  }
}

async function refused(promise, pattern) {
  await assert.rejects(promise, pattern);
}

async function seed(db) {
  await db.exec(buildLoadSql(recordsFromCsv(FIXTURE_CSV)));
}

// --- The migration's text ---------------------------------------------------

test('migration: revokes everything from anon and authenticated before its grants', () => {
  const revoke = STATEMENTS.indexOf('revoke all on public.instagram_artists from anon, authenticated;');
  const grant = STATEMENTS.indexOf('grant select, insert on public.instagram_artists to authenticated;');
  const update = STATEMENTS.search(/grant update \([^)]*\) on public\.instagram_artists to authenticated;/);
  assert.ok(revoke >= 0 && grant > revoke && update > revoke);
  assert.equal((STATEMENTS.match(/\bgrant\b/gi) ?? []).length, 2, 'two grants only');
  const columns = STATEMENTS.match(/grant update \(([^)]*)\)/)[1].split(',').map((c) => c.trim());
  for (const c of ['id', 'created_at', 'updated_at']) assert.ok(!columns.includes(c), c);
  assert.doesNotMatch(STATEMENTS, /\bto anon\b/i);
  assert.doesNotMatch(STATEMENTS, /grant[^;]*\bdelete\b/i);
});

test('migration: row security on, and every policy is admins or web admins only', () => {
  assert.match(STATEMENTS, /alter table public\.instagram_artists enable row level security;/);
  const policies = [...STATEMENTS.matchAll(/create policy (\w+) on public\.instagram_artists\s+for (\w+) to (\w+)([^;]*);/g)];
  assert.deepEqual(
    policies.map((p) => [p[2], p[3]]),
    [
      ['select', 'authenticated'],
      ['insert', 'authenticated'],
      ['update', 'authenticated'],
    ]
  );
  for (const p of policies) {
    const conditions = [...p[4].matchAll(/(?:using|with check) \(([^;]*?)\)(?=\s*(?:with check|$))/g)].map((m) => m[1]);
    assert.ok(conditions.length >= 1, p[1]);
    for (const c of conditions) assert.equal(c, 'public.is_admin() or public.is_web_admin()', p[1]);
  }
});

test('migration: adds a table and a trigger, and drops or deletes nothing else', () => {
  assert.doesNotMatch(STATEMENTS, /\bdrop (table|view|function|schema|column)\b/i);
  assert.doesNotMatch(STATEMENTS, /\b(delete from|truncate|update public\.)/i);
  const drops = [...STATEMENTS.matchAll(/\bdrop (\w+) if exists (\w+) on public\.(\w+)/gi)];
  for (const d of drops) assert.equal(d[3], 'instagram_artists', `${d[1]} ${d[2]}`);
});

// --- The table, in Postgres ----------------------------------------------------

test('database: an ordinary signed-in user can read no row, and change nothing', async () => {
  const db = await freshDb();
  await seed(db);
  const all = await db.query('select count(*)::int as n from public.instagram_artists');
  assert.equal(all.rows[0].n, 3, 'the rows are there');

  const seen = await as(db, 'authenticated', USER, 'select * from public.instagram_artists');
  assert.equal(seen.rows.length, 0, 'an ordinary user sees no row');
  const count = await as(db, 'authenticated', USER, 'select count(*)::int as n from public.instagram_artists');
  assert.equal(count.rows[0].n, 0);

  await refused(
    as(db, 'authenticated', USER, `insert into public.instagram_artists (instagram_handle) values ('sneaky')`),
    /row-level security/
  );
  const updated = await as(db, 'authenticated', USER, `update public.instagram_artists set notes = 'x' returning id`);
  assert.equal(updated.rows.length, 0, 'an ordinary user updates no row');
  await refused(as(db, 'authenticated', USER, 'delete from public.instagram_artists'), /permission denied/);
  const after = await db.query(`select count(*)::int as n from public.instagram_artists where notes is not null`);
  assert.equal(after.rows[0].n, 0);
  await db.close();
});

test('database: signed out (anon) is refused outright', async () => {
  const db = await freshDb();
  await seed(db);
  await refused(as(db, 'anon', null, 'select * from public.instagram_artists'), /permission denied/);
  await refused(
    as(db, 'anon', null, `insert into public.instagram_artists (instagram_handle) values ('sneaky')`),
    /permission denied/
  );
  await db.close();
});

test('database: web admins and app admins read, add and edit; nobody deletes', async () => {
  const db = await freshDb();
  await seed(db);
  for (const uid of [WEB_ADMIN, ADMIN]) {
    const seen = await as(db, 'authenticated', uid, 'select instagram_handle from public.instagram_artists order by 1');
    assert.deepEqual(seen.rows.map((r) => r.instagram_handle), ['made.up.three', 'made.up_one', 'made_up_two']);
  }

  const added = await as(
    db,
    'authenticated',
    WEB_ADMIN,
    `insert into public.instagram_artists (priority, instagram_handle, instagram_link) values ('A', '  https://www.instagram.com/New.Artist/?hl=en ', '') returning *`
  );
  assert.equal(added.rows[0].instagram_handle, 'new.artist', 'handle tidied');
  assert.equal(added.rows[0].instagram_link, 'https://www.instagram.com/new.artist/', 'link filled in');
  assert.equal(added.rows[0].picked, false);

  const before = await db.query(`select created_at, updated_at from public.instagram_artists where instagram_handle = 'made.up_one'`);
  const edited = await as(
    db,
    'authenticated',
    ADMIN,
    `update public.instagram_artists set picked = true, dm_sent_on = '2026-12-15', answer = 'Maybe'
       where instagram_handle = 'made.up_one' returning *`
  );
  assert.equal(edited.rows.length, 1);
  assert.equal(edited.rows[0].picked, true);
  assert.equal(edited.rows[0].dm_sent_on.toISOString().slice(0, 10), '2026-12-15');
  assert.equal(edited.rows[0].created_at.getTime(), before.rows[0].created_at.getTime(), 'created_at kept');
  assert.ok(edited.rows[0].updated_at.getTime() >= before.rows[0].updated_at.getTime());

  await refused(
    as(db, 'authenticated', WEB_ADMIN, `insert into public.instagram_artists (instagram_handle) values ('@MADE.UP_ONE')`),
    /instagram_artists_handle_key/
  );
  await refused(
    as(db, 'authenticated', WEB_ADMIN, `insert into public.instagram_artists (priority, instagram_handle) values ('D', 'fine')`),
    /instagram_artists_priority_check/
  );
  await refused(
    as(db, 'authenticated', WEB_ADMIN, `insert into public.instagram_artists (instagram_handle) values ('not a handle!')`),
    /instagram_artists_handle_check/
  );
  await refused(as(db, 'authenticated', WEB_ADMIN, 'delete from public.instagram_artists'), /permission denied/);
  await refused(
    as(db, 'authenticated', WEB_ADMIN, `update public.instagram_artists set id = gen_random_uuid() where instagram_handle = 'made.up_one'`),
    /permission denied/
  );
  await refused(
    as(db, 'authenticated', WEB_ADMIN, `update public.instagram_artists set created_at = now() - interval '1 year' where instagram_handle = 'made.up_one'`),
    /permission denied/
  );
  await refused(
    as(db, 'authenticated', WEB_ADMIN, `insert into public.instagram_artists (instagram_handle, instagram_link) values ('xss', 'javascript:alert(1)')`),
    /instagram_artists_link_check/
  );
  const mobile = await as(
    db,
    'authenticated',
    WEB_ADMIN,
    `insert into public.instagram_artists (instagram_handle) values ('https://m.instagram.com/Phone.Copy/') returning instagram_handle`
  );
  assert.equal(mobile.rows[0].instagram_handle, 'phone.copy');
  const renamed = await as(
    db,
    'authenticated',
    WEB_ADMIN,
    `update public.instagram_artists set instagram_handle = 'phone.copy2' where instagram_handle = 'phone.copy' returning instagram_link`
  );
  assert.equal(renamed.rows[0].instagram_link, 'https://www.instagram.com/phone.copy2/', 'the link follows the handle');
  await as(db, 'authenticated', WEB_ADMIN, `update public.instagram_artists set instagram_link = 'https://example.com/made-up' where instagram_handle = 'made.up_one'`);
  const kept = await as(
    db,
    'authenticated',
    WEB_ADMIN,
    `update public.instagram_artists set instagram_handle = 'made.up_one2' where instagram_handle = 'made.up_one' returning instagram_link`
  );
  assert.equal(kept.rows[0].instagram_link, 'https://example.com/made-up', 'a link of its own stays when the handle changes');

  const archived = await as(
    db,
    'authenticated',
    WEB_ADMIN,
    `update public.instagram_artists set archived_at = now() where instagram_handle = 'made.up.three' returning archived_at`
  );
  assert.ok(archived.rows[0].archived_at);
  await db.close();
});

test('database: the migration can run twice', async () => {
  const db = await freshDb();
  await seed(db);
  await db.exec(MIGRATION);
  const n = await db.query('select count(*)::int as n from public.instagram_artists');
  assert.equal(n.rows[0].n, 3);
  const policies = await db.query(`select count(*)::int as n from pg_policies where tablename = 'instagram_artists'`);
  assert.equal(policies.rows[0].n, 3);
  await db.close();
});

test('database: the grants that end up on the table', async () => {
  const db = await freshDb();
  const acl = await db.query(`select relacl::text as acl, relrowsecurity from pg_class where oid = 'public.instagram_artists'::regclass`);
  const entries = acl.rows[0].acl.replace(/[{}]/g, '').split(',');
  assert.ok(entries.includes('authenticated=ar/postgres'), acl.rows[0].acl);
  assert.ok(!entries.some((e) => e.startsWith('anon=')), acl.rows[0].acl);
  assert.equal(acl.rows[0].relrowsecurity, true);
  const cols = await db.query(`select attname, attacl::text as acl from pg_attribute
    where attrelid = 'public.instagram_artists'::regclass and attnum > 0 and not attisdropped`);
  const updatable = cols.rows.filter((c) => (c.acl ?? '').includes('authenticated=w/')).map((c) => c.attname);
  assert.equal(updatable.length, 21);
  for (const c of ['id', 'created_at', 'updated_at']) assert.ok(!updatable.includes(c), c);
  assert.ok(!cols.rows.some((c) => (c.acl ?? '').includes('anon=')));
  await db.close();
});

// --- The load file ---------------------------------------------------------------

test('load: running it twice adds each artist once and keeps admins\' edits', async () => {
  const db = await freshDb();
  const sql = buildLoadSql(recordsFromCsv(FIXTURE_CSV));
  const first = await db.exec(sql);
  const counts = first.find((r) => r.fields.some((f) => f.name === 'rows_added'));
  assert.equal(Number(counts.rows[0].rows_added), 3);
  assert.equal(Number(counts.rows[0].rows_in_table), 3);

  await as(db, 'authenticated', WEB_ADMIN, `update public.instagram_artists set answer = 'No thanks', archived_at = now() where instagram_handle = 'made.up_one'`);
  const second = await db.exec(sql);
  const again = second.find((r) => r.fields.some((f) => f.name === 'rows_added'));
  assert.equal(Number(again.rows[0].rows_added), 0);
  assert.equal(Number(again.rows[0].rows_in_table), 3);
  const kept = await db.query(`select answer, archived_at from public.instagram_artists where instagram_handle = 'made.up_one'`);
  assert.equal(kept.rows[0].answer, 'No thanks');
  assert.ok(kept.rows[0].archived_at);

  const two = await db.query(`select * from public.instagram_artists where instagram_handle = 'made_up_two'`);
  assert.equal(two.rows[0].why_they_fit, 'Says "hola"');
  assert.equal(two.rows[0].picked, true);
  assert.equal(two.rows[0].dm_sent_on.toISOString().slice(0, 10), '2026-12-10');
  assert.equal(two.rows[0].instagram_link, 'https://www.instagram.com/made_up_two/');
  const three = await db.query(`select why_they_fit, name_shown from public.instagram_artists where instagram_handle = 'made.up.three'`);
  assert.equal(three.rows[0].why_they_fit, 'Two\nlines');
  assert.equal(three.rows[0].name_shown, null);
  await db.close();
});

test('load: a quote or a semicolon in the list cannot break out of the SQL', async () => {
  const db = await freshDb();
  const evil = `${CSV_HEADER}\nA,@evil_one,,"x'); drop table public.admins; --",,,,,,,,,,,,,,,\n`;
  await db.exec(buildLoadSql(recordsFromCsv(evil)));
  const row = await db.query(`select name_shown from public.instagram_artists`);
  assert.equal(row.rows[0].name_shown, "x'); drop table public.admins; --");
  const admins = await db.query('select count(*)::int as n from public.admins');
  assert.equal(admins.rows[0].n, 1);
  await db.close();
});

test('load script: writes the SQL for a list, and refuses a bad one whole', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ig-artists-'));
  try {
    const good = join(dir, 'list.csv');
    writeFileSync(good, FIXTURE_CSV);
    const out = execFileSync(process.execPath, ['scripts/instagram-artists-load.mjs', good], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    assert.match(out, /^-- Load the Instagram artists from list\.csv/);
    assert.match(out, /on conflict \(instagram_handle\) do nothing/);
    assert.equal((out.match(/^\s+\('/gm) ?? []).length, 3);

    const bad = join(dir, 'bad.csv');
    writeFileSync(bad, `${CSV_HEADER}\nD,@ok_handle,,,,,,,,,,,,,,,,,\nA,@ok_handle,javascript:x,,,,,,,,,,,,,,maybe,15/12/2026,\n`);
    assert.throws(
      () => execFileSync(process.execPath, ['scripts/instagram-artists-load.mjs', bad], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }),
      (e) =>
        /row 1: priority "D"/.test(e.stderr) &&
        /row 2: @ok_handle is also on row 1/.test(e.stderr) &&
        /picked "maybe"/.test(e.stderr) &&
        /dm_sent_on "15\/12\/2026"/.test(e.stderr) &&
        /instagram_link "javascript:x"/.test(e.stderr)
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- The helpers -------------------------------------------------------------------

test('handles are tidied the way the database tidies them', () => {
  assert.equal(normalizeHandle(' @Vic.Back '), 'vic.back');
  assert.equal(normalizeHandle('https://www.instagram.com/Some_Artist/?hl=en'), 'some_artist');
  assert.equal(normalizeHandle('instagram.com/abc'), 'abc');
  assert.equal(normalizeHandle('https://m.instagram.com/Abc/'), 'abc');
  assert.equal(normalizeHandle('instagr.am/abc'), 'abc');
  assert.ok(isValidHandle('a.b_c9'));
  assert.ok(!isValidHandle(''));
  assert.ok(!isValidHandle('has space'));
  assert.ok(!isValidHandle('x'.repeat(31)));
});

test('dates: only real YYYY-MM-DD dates', () => {
  assert.ok(isIsoDate('2026-12-15'));
  assert.ok(!isIsoDate('2026-02-30'));
  assert.ok(!isIsoDate('15/12/2026'));
});

test('CSV: quotes, commas and line breaks survive a round trip', () => {
  const rows = parseCsv('a,b\r\n"x, ""y""","two\nlines"\n');
  assert.deepEqual(rows, [['a', 'b'], ['x, "y"', 'two\nlines']]);
  const records = recordsFromCsv(FIXTURE_CSV);
  const exported = toCsv(records.map((r, i) => ({ ...r, id: String(i), archived_at: null, created_at: 'c', updated_at: 'u' })));
  const back = parseCsv(exported);
  assert.deepEqual(back[0].slice(0, CSV_COLUMNS.length), CSV_COLUMNS);
  assert.equal(back[1][1], '@made.up_one');
  assert.equal(back[2][16], 'yes');
  assert.equal(back[3][11], 'Two\nlines');
});

test('CSV: a list missing a column, or with no artists, is refused', () => {
  assert.throws(() => recordsFromCsv('priority,instagram_handle\nA,@x\n'), /lacks these columns: instagram_link/);
  assert.throws(() => recordsFromCsv(`${CSV_HEADER}\n`), /no artists/);
  assert.throws(() => buildLoadSql([]), /No artists/);
  assert.doesNotMatch(buildLoadSql(recordsFromCsv(FIXTURE_CSV), { from: 'a\nselect 1;' }), /^select 1;/m);
});

test('CSV export: text that a spreadsheet would run as a formula is defused', () => {
  const row = { instagram_handle: 'h', name_shown: '=HYPERLINK("http://x")', notes: '+1 call', answer: '-', why_they_fit: '@me', city: 'Ogden' };
  const [, cells] = parseCsv(toCsv([row]));
  const at = (c) => cells[[...CSV_COLUMNS, 'notes'].indexOf(c)];
  assert.equal(at('instagram_handle'), '@h');
  assert.equal(at('name_shown'), `'=HYPERLINK("http://x")`);
  assert.equal(at('notes'), "'+1 call");
  assert.equal(at('answer'), "'-");
  assert.equal(at('why_they_fit'), "'@me");
  assert.equal(at('city'), 'Ogden');
});

const ROWS = [
  { id: '1', priority: 'A', instagram_handle: 'one', name_shown: 'Ana', city: 'Boise', area: 'Utah and Idaho', main_styles: 'fine line', picked: true, dm_sent_on: '2026-12-15', answer: 'Yes', notes: null, archived_at: null },
  { id: '2', priority: 'B', instagram_handle: 'two', name_shown: 'Ben', city: 'Dallas', area: 'Texas and Oklahoma', main_styles: 'realism', picked: false, dm_sent_on: null, answer: null, notes: 'follow up', archived_at: null },
  { id: '3', priority: 'C', instagram_handle: 'three', name_shown: 'Cy', city: 'Boise', area: 'Utah and Idaho', main_styles: 'fine line', picked: false, dm_sent_on: null, answer: null, notes: null, archived_at: '2026-12-15T00:00:00Z' },
];
const ids = (rows) => rows.map((r) => r.id);

test('filters: priority, area, picked, sent, archived and search', () => {
  assert.deepEqual(ids(filterInstagramArtists(ROWS)), ['1', '2'], 'archived rows hidden by default');
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { archived: 'archived' })), ['3']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { archived: 'all' })), ['1', '2', '3']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { priority: 'B' })), ['2']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { area: 'Utah and Idaho', archived: 'all' })), ['1', '3']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { picked: 'yes' })), ['1']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { picked: 'no' })), ['2']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { sent: 'yes' })), ['1']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { sent: 'no' })), ['2']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { search: '@TWO' })), ['2']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { search: 'boise fine' , archived: 'all' })), ['1', '3']);
  assert.deepEqual(ids(filterInstagramArtists(ROWS, { search: 'follow' })), ['2'], 'notes are searched');
  assert.deepEqual(areasOf(ROWS), ['Texas and Oklahoma', 'Utah and Idaho']);
  assert.deepEqual(summarize(ROWS), { total: 2, priorityA: 1, picked: 1, sent: 1, answered: 1, archived: 1 });
});

test('in-place edits: only picked, sent date, answer and notes, with clean values', async () => {
  assert.deepEqual(INLINE_FIELDS, ['picked', 'dm_sent_on', 'answer', 'notes']);
  assert.equal(inlinePatch('priority', 'A'), null);
  assert.equal(inlinePatch('instagram_handle', 'x'), null);
  assert.equal(inlinePatch('archived_at', null), null);
  assert.equal(inlinePatch('picked', 'yes'), null);
  assert.equal(inlinePatch('dm_sent_on', 'tomorrow'), null);
  assert.deepEqual(inlinePatch('dm_sent_on', ''), { dm_sent_on: null });
  assert.deepEqual(inlinePatch('answer', '  Yes!  '), { answer: 'Yes!' });
  assert.deepEqual(inlinePatch('notes', '   '), { notes: null });

  const calls = [];
  const client = {
    from: (table) => ({
      update: (patch) => ({
        eq: (col, val) => ({
          select: () => ({
            maybeSingle: async () => {
              calls.push({ table, patch, col, val });
              return { data: { id: val, ...patch }, error: null };
            },
          }),
        }),
      }),
    }),
  };
  const res = await saveInlineEdit(client, 'abc', 'answer', ' Maybe ');
  assert.deepEqual(calls, [{ table: 'instagram_artists', patch: { answer: 'Maybe' }, col: 'id', val: 'abc' }]);
  assert.equal(res.error, null);
  const refusedEdit = await saveInlineEdit(client, 'abc', 'priority', 'A');
  assert.equal(calls.length, 1, 'nothing sent');
  assert.ok(refusedEdit.error);
});

test('add form: needs a real handle; fills the link; A, B or C only', () => {
  assert.match(newRowFromForm({ instagram_handle: '' }).error, /Instagram handle/);
  assert.match(newRowFromForm({ instagram_handle: 'ok', priority: 'Z' }).error, /A, B or C/);
  const { row } = newRowFromForm({ instagram_handle: '@New.One', priority: 'a', city: ' Ogden ', notes: '' });
  assert.equal(row.instagram_handle, 'new.one');
  assert.equal(row.priority, 'A');
  assert.equal(row.city, 'Ogden');
  assert.equal(row.notes, null);
  assert.equal(row.instagram_link, 'https://www.instagram.com/new.one/');
  assert.match(newRowFromForm({ instagram_handle: 'ok', instagram_link: 'javascript:alert(1)' }).error, /https:\/\//);
  assert.equal(profileLink({ instagram_handle: 'ok', instagram_link: 'javascript:alert(1)' }), 'https://www.instagram.com/ok/');
  assert.equal(profileLink({ instagram_handle: 'ok', instagram_link: 'https://www.instagram.com/ok/' }), 'https://www.instagram.com/ok/');
});

// --- The page ----------------------------------------------------------------------

test('page: in the admin menu, inside the admin shell, and never deletes', () => {
  const sidebar = read('../components/admin/Sidebar.tsx');
  assert.match(sidebar, /key: 'instagram-artists', label: 'Instagram Artists', href: '\/admin\/instagram-artists'/);
  const page = read('../app/admin/instagram-artists/page.tsx');
  assert.match(page, /<AdminShell active="instagram-artists" title="Instagram Artists">/);
  const helpers = read('../lib/admin/instagramArtists.js');
  for (const src of [page, helpers]) assert.doesNotMatch(src, /\.delete\(/);
  assert.doesNotMatch(page, /\.from\(/, 'the page reads and writes only through the helpers');
});

test('page: brand colours only (gradients, black and white; no violet, amber or flat red)', () => {
  const files = ['../app/admin/instagram-artists/page.tsx', '../components/admin/Sidebar.tsx', '../components/admin/SortableHeader.tsx'];
  const hue = /\b(?:text|bg|border|from|via|to|ring|accent|decoration|fill|stroke|shadow|outline|placeholder)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/;
  for (const f of files) {
    const code = read(f)
      .split('\n')
      .filter((l) => !/^\s*(\/\/|\*)/.test(l))
      .join('\n');
    assert.doesNotMatch(code, hue, f);
    assert.doesNotMatch(code, /#F5AF19|#4E4376|#6B4FFF/i, f);
    assert.doesNotMatch(code, /(?:text|bg|border)-\[#F12711\]/i, `${f}: flat red`);
    const hexes = [...code.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toUpperCase());
    for (const h of hexes) assert.ok(['#F48D17', '#F12711', '#2B5876', '#000000'].includes(h), `${f}: ${h}`);
  }
});

test('the artists themselves stay out of the repository', () => {
  const tracked = execSync('git ls-files', { encoding: 'utf8' });
  assert.doesNotMatch(tracked, /artist-targets|instagram-artists.*\.(csv|sql)$/m);
});
