// The admin portal's Blocked Instagram list: its helpers
// (lib/admin/blockedInstagram.js) and the database rules that refuse a sign-up
// (supabase/migrations/20261222030000_blocked_instagram_usernames.sql), run in
// PGlite (Postgres in this process: no server, no network). Names are made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { addBlockedInstagram, cleanUsername } from '../lib/admin/blockedInstagram.js';

const MIGRATION = readFileSync(
  new URL('../supabase/migrations/20261222030000_blocked_instagram_usernames.sql', import.meta.url),
  'utf8'
);
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ADMIN = id(1);
const WEB_ADMIN = id(2);
const USER = id(3);

// The parts of the live project the migration touches.
const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create table public.users (id uuid primary key, username text, bio text);
  create table public.artist_profiles (id uuid primary key, instagram_handle text, phone text);
  create table public.admins (user_id uuid primary key);
  create table public.web_admins (user_id uuid primary key);
  create function public.is_admin() returns boolean language sql stable security definer as
    $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
  create function public.is_web_admin() returns boolean language sql stable security definer as
    $$ select exists (select 1 from public.web_admins where user_id = auth.uid()) $$;
  create function public.platform_block_matches(p_email text, p_username text) returns boolean language sql stable as
    $$ select coalesce(p_email = 'blocked@example.com' or p_username = 'oldblock', false) $$;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
  insert into auth.users (id) values ('${ADMIN}'), ('${WEB_ADMIN}'), ('${USER}');
  insert into public.admins values ('${ADMIN}');
  insert into public.web_admins values ('${WEB_ADMIN}');
  grant select, insert, update on public.users, public.artist_profiles to authenticated;
`;

async function freshDb() {
  const db = new PGlite();
  await db.exec(SUPABASE);
  await db.exec(MIGRATION);
  return db;
}

async function as(db, role, uid, sql, params) {
  await db.exec(`set role ${role}`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? '']);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec('reset role');
  }
}

const ADD = 'insert into public.blocked_instagram_usernames (username) values ($1) returning username, created_by';
const signUp = (db, n, meta) =>
  db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)', [id(n), `p${n}@example.com`, meta]);
const artist = (username, instagramHandle) => ({
  username,
  signup_profile: { user_type: 'artist', artist: { instagramHandle } },
});

test('the list starts empty; admins and web admins add and remove, nobody else', async () => {
  const db = await freshDb();
  const LIST = 'select username from public.blocked_instagram_usernames';
  assert.equal((await db.query(LIST)).rows.length, 0);

  const added = await as(db, 'authenticated', WEB_ADMIN, ADD, ['https://www.instagram.com/Bad.Actor/?hl=en']);
  assert.deepEqual(added.rows[0], { username: 'bad.actor', created_by: WEB_ADMIN });
  await as(db, 'authenticated', ADMIN, ADD, ['@second_one']);
  await assert.rejects(as(db, 'authenticated', ADMIN, ADD, ['BAD.ACTOR']), /duplicate key/);
  await assert.rejects(as(db, 'authenticated', ADMIN, ADD, ['  ']), /check constraint/);

  await assert.rejects(as(db, 'authenticated', USER, ADD, ['someone']), /row-level security/);
  assert.equal((await as(db, 'authenticated', USER, LIST)).rows.length, 0);
  await as(db, 'authenticated', USER, 'delete from public.blocked_instagram_usernames');
  assert.equal((await db.query(LIST)).rows.length, 2);
  await assert.rejects(as(db, 'anon', null, LIST), /permission denied/);
  await assert.rejects(as(db, 'authenticated', USER, `select public.instagram_username_blocked('x')`), /permission denied/);

  await as(db, 'authenticated', WEB_ADMIN, `delete from public.blocked_instagram_usernames where username = 'second_one'`);
  assert.equal((await db.query(LIST)).rows.length, 1);
});

test('sign-up is refused for a blocked Instagram handle or username, however it is written', async () => {
  const db = await freshDb();
  await db.query(ADD, ['bad.actor']);
  for (const handle of ['bad.actor', '@Bad.Actor', ' bad.actor\u2060', 'instagram.com/bad.actor', 'https://instagram.com/bad.actor?igsh=1']) {
    await assert.rejects(signUp(db, 10, artist('fine_name', handle)), /blocked from Tatulogue/, handle);
  }
  await assert.rejects(signUp(db, 10, { username: 'Bad.Actor' }), /blocked from Tatulogue/);

  await signUp(db, 11, artist('fine_name', 'bad.actor2'));
  await signUp(db, 12, artist('no_handle', ''));
  await signUp(db, 13, null); // Google, Apple or dashboard: no form answers
  await signUp(db, 14, { full_name: 'Bad Actor', name: 'bad.actor' });

  const allowed = async (e, u) =>
    (await as(db, 'anon', null, 'select public.check_signup_allowed($1, $2) as ok', [e, u])).rows[0].ok;
  assert.equal(await allowed('', 'Bad.Actor'), false);
  assert.equal(await allowed('', 'fine_name'), true);
  assert.equal(await allowed('new@example.com', null), true);
  assert.equal(await allowed('', 'oldblock'), false, 'the older blocklist still counts');
  assert.equal(await allowed('blocked@example.com', null), false);

  await db.query('delete from public.blocked_instagram_usernames');
  await signUp(db, 10, artist('fine_name', 'bad.actor'));
});

test('profiles: a blocked name is refused after a Google or Apple sign-up; existing accounts keep saving', async () => {
  const db = await freshDb();
  await db.exec(`insert into public.users values ('${id(20)}', 'bad.actor');
    insert into public.artist_profiles values ('${id(20)}', 'Bad.Actor');`);
  await db.query(ADD, ['bad.actor']);

  const user = (n, name) =>
    as(db, 'authenticated', id(n), `insert into public.users (id, username, bio) values ($1, $2, 'hi')
      on conflict (id) do update set username = excluded.username, bio = excluded.bio`, [id(n), name]);
  const profile = (n, handle) =>
    as(db, 'authenticated', id(n), `insert into public.artist_profiles values ($1, $2, '555')
      on conflict (id) do update set instagram_handle = excluded.instagram_handle, phone = excluded.phone`, [id(n), handle]);

  await assert.rejects(user(21, 'bad.actor'), /not available/);
  await user(21, 'fine_name');
  await assert.rejects(user(21, 'bad.actor'), /not available/);
  await assert.rejects(profile(21, '@bad.actor'), /blocked from Tatulogue/);
  await profile(21, null);
  await assert.rejects(profile(21, 'bad.actor'), /blocked from Tatulogue/);

  await user(20, 'bad.actor');
  await profile(20, 'Bad.Actor');
  assert.equal((await db.query(`select phone from public.artist_profiles where id = '${id(20)}'`)).rows[0].phone, '555');
});

test('the migration can run twice', async () => {
  const db = await freshDb();
  await db.query(ADD, ['bad.actor']);
  await db.exec(MIGRATION);
  assert.equal((await db.query('select * from public.blocked_instagram_usernames')).rows.length, 1);
});

test('the add box: cleans what is pasted, and explains a bad or repeated username', async () => {
  assert.equal(cleanUsername(' @Bad.Actor\u2060 '), 'bad.actor');
  assert.equal(cleanUsername('https://www.instagram.com/bad.actor/'), 'bad.actor');

  const client = (result, sent = []) => ({
    sent,
    from: () => ({ insert: (row) => (sent.push(row), { select: () => ({ maybeSingle: async () => result }) }) }),
  });
  const none = client({});
  assert.match((await addBlockedInstagram(none, 'two words')).error, /Enter an Instagram username/);
  assert.equal(none.sent.length, 0);
  const twice = client({ data: null, error: { code: '23505' } });
  assert.equal((await addBlockedInstagram(twice, '@Bad.Actor')).error, '@bad.actor is already blocked.');
  assert.deepEqual(twice.sent, [{ username: 'bad.actor' }]);
});
