// The admin portal's Alt Influencers list: its table
// (supabase/migrations/20261229030000_alt_influencers.sql, run in PGlite with
// Supabase's roles and default privileges), the helpers
// (lib/admin/altInfluencers.js) and the page. All people here are made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import {
  CSV_COLUMNS,
  createAltInfluencer,
  filterAltInfluencers,
  formatFollowers,
  newRowFromForm,
  parseFollowers,
  saveInlineEdit,
  toCsv,
} from '../lib/admin/altInfluencers.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const ADMIN = '11111111-1111-4111-8111-111111111111';
const WEB_ADMIN = '22222222-2222-4222-8222-222222222222';
const USER = '33333333-3333-4333-8333-333333333333';

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    create table public.admins (user_id uuid primary key);
    create table public.web_admins (user_id uuid primary key);
    create function public.is_admin() returns boolean language sql stable security definer
      set search_path = public as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
    create function public.is_web_admin() returns boolean language sql stable security definer
      set search_path = public as $$ select exists (select 1 from public.web_admins where user_id = auth.uid()) $$;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    insert into public.admins values ('${ADMIN}');
    insert into public.web_admins values ('${WEB_ADMIN}');
  `);
  await db.exec(read('../supabase/migrations/20261215200000_instagram_artists.sql'));
  await db.exec(read('../supabase/migrations/20261229030000_alt_influencers.sql'));
  await db.exec(`insert into public.alt_influencers (instagram_handle, followers) values (' @Made.Up ', 1200000)`);
  return db;
}

async function as(db, role, uid, sql) {
  await db.exec(`set role ${role}`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? '']);
  try {
    return await db.query(sql);
  } finally {
    await db.exec('reset role');
  }
}

test('database: only admins and web admins see or change the list, and nobody deletes', async () => {
  const db = await freshDb();
  const T = 'public.alt_influencers';
  await assert.rejects(as(db, 'anon', null, `select * from ${T}`), /permission denied/);
  assert.equal((await as(db, 'authenticated', USER, `select * from ${T}`)).rows.length, 0);
  await assert.rejects(as(db, 'authenticated', USER, `insert into ${T} (instagram_handle) values ('sneaky')`), /row-level security/);
  assert.equal((await as(db, 'authenticated', USER, `update ${T} set notes = 'x' returning id`)).rows.length, 0);
  for (const uid of [ADMIN, WEB_ADMIN]) {
    const { rows } = await as(db, 'authenticated', uid, `update ${T} set picked = true, answer = 'Yes' returning *`);
    assert.equal(rows[0].instagram_handle, 'made.up');
    assert.equal(rows[0].instagram_link, 'https://www.instagram.com/made.up/');
    await assert.rejects(as(db, 'authenticated', uid, `delete from ${T}`), /permission denied/);
    await assert.rejects(as(db, 'authenticated', uid, `update ${T} set created_at = now()`), /permission denied/);
  }
  const add = (cols, vals) => as(db, 'authenticated', ADMIN, `insert into ${T} (${cols}) values (${vals})`);
  await assert.rejects(add('instagram_handle', `'@MADE.UP'`), /alt_influencers_handle_key/);
  await assert.rejects(add('instagram_handle, priority', `'ok', 'D'`), /priority_check/);
  await assert.rejects(add('instagram_handle, followers', `'ok', -1`), /followers_check/);
  await assert.rejects(add('instagram_handle, instagram_link', `'ok', 'javascript:alert(1)'`), /link_check/);
  await db.close();
});

test('database: every column the add form sends and the export reads exists', async () => {
  const db = await freshDb();
  const { rows } = await db.query(`select column_name from information_schema.columns where table_name = 'alt_influencers'`);
  const columns = rows.map((r) => r.column_name);
  const { row } = newRowFromForm({ instagram_handle: 'x', followers: '1k' });
  for (const c of [...Object.keys(row), ...CSV_COLUMNS]) assert.ok(columns.includes(c), c);
  await db.close();
});

test('followers: read as typed and shown short', () => {
  for (const [typed, n] of [['408.7K', 408700], ['1.2m', 1200000], ['95,000', 95000], ['', null], [null, null]]) {
    assert.equal(parseFollowers(typed), n, String(typed));
  }
  for (const bad of ['lots', '-5', '10k-20k', '99999m']) assert.ok(Number.isNaN(parseFollowers(bad)), bad);
  assert.deepEqual([3172129, 408700, 999960, 950, 0, null].map(formatFollowers), ['3.2M', '408.7K', '1M', '950', '0', '']);
});

test('add form: checks the handle, count and dates before saving', () => {
  const { row } = newRowFromForm({ instagram_handle: 'https://instagram.com/Made.Up/', followers: '95K', followers_checked_on: '2026-12-26' });
  assert.equal(row.instagram_handle, 'made.up');
  assert.equal(row.followers, 95000);
  assert.equal(row.instagram_link, 'https://www.instagram.com/made.up/');
  assert.match(newRowFromForm({ instagram_handle: 'no spaces!' }).error, /handle/);
  assert.match(newRowFromForm({ instagram_handle: 'ok', followers: 'lots' }).error, /Followers/);
  assert.match(newRowFromForm({ instagram_handle: 'ok', followers_checked_on: '26/12/2026' }).error, /real date/);
});

test('filters and search', () => {
  const rows = [
    { instagram_handle: 'one', priority: 'A', area: 'US, Canada, Australia or New Zealand', scenes: 'goth', picked: true, dm_sent_on: '2026-12-29', archived_at: null },
    { instagram_handle: 'two', priority: 'B', area: 'Location not confirmed', other_platforms: 'Twitch', picked: false, dm_sent_on: null, archived_at: null },
    { instagram_handle: 'three', priority: 'C', picked: false, archived_at: '2026-12-29' },
  ];
  const got = (f) => filterAltInfluencers(rows, f).map((r) => r.instagram_handle);
  assert.deepEqual(got({}), ['one', 'two']);
  assert.deepEqual(got({ archived: 'archived' }), ['three']);
  assert.deepEqual(got({ priority: 'A' }), ['one']);
  assert.deepEqual(got({ area: 'Location not confirmed' }), ['two']);
  assert.deepEqual(got({ picked: 'no' }), ['two']);
  assert.deepEqual(got({ sent: 'yes' }), ['one']);
  assert.deepEqual(got({ search: 'twitch' }), ['two']);
});

test('export: handles keep their @, formulas are defused', () => {
  const csv = toCsv([{ instagram_handle: 'one', name_shown: '=HYPERLINK("x")', followers: 5000 }]);
  const [header, line] = csv.split('\n');
  assert.equal(header, CSV_COLUMNS.join(','));
  assert.match(line, /,@one,/);
  assert.match(line, /'=HYPERLINK/);
});

test('saves go to alt_influencers, never to the artists list', async () => {
  const tables = [];
  const q = { update: () => q, insert: () => q, eq: () => q, select: () => q, maybeSingle: async () => ({ data: { id: '1' }, error: null }) };
  const client = { from: (t) => (tables.push(t), q) };
  await saveInlineEdit(client, '1', 'answer', 'Yes');
  await createAltInfluencer(client, { instagram_handle: 'ok' });
  assert.deepEqual(tables, ['alt_influencers', 'alt_influencers']);
  assert.ok((await saveInlineEdit(client, '1', 'instagram_handle', 'x')).error);
});

test('page: in the admin menu, inside the admin shell, and the list stays out of the repository', () => {
  assert.match(read('../components/admin/Sidebar.tsx'), /label: 'Alt Influencers', href: '\/admin\/alt-influencers'/);
  const page = read('../app/admin/alt-influencers/page.tsx');
  assert.match(page, /<AdminShell active="alt-influencers" title="Alt Influencers">/);
  for (const src of [page, read('../lib/admin/altInfluencers.js')]) assert.doesNotMatch(src, /\.delete\(/);
  assert.doesNotMatch(execSync('git ls-files', { encoding: 'utf8' }), /alt-influencers.*\.(csv|sql)$/m);
});
