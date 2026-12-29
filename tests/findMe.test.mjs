// "Find me on Tatulogue" images on the admin Users page: the table
// (20261229040000, run in PGlite) and the helpers. All people are made up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import {
  EMPTY_FIND_ME,
  FIND_ME_STATUS,
  buildCaption,
  cleanInstagramHandle,
  findMeStatus,
  pickTattoos,
  saveFindMeImage,
  setInstagramSent,
} from '../lib/admin/findMe.js';
import { coverCrop, handleText } from '../lib/admin/findMeImage.js';
import { assertKeywords } from './support/postText.mjs';

const ADMIN = '11111111-1111-4111-8111-111111111111';
const ARTIST = '22222222-2222-4222-8222-222222222222';
const FAN = '33333333-3333-4333-8333-333333333333';
const URL_OK = 'https://media.tatulogue.com/find-me/a.jpg';
const T = 'public.artist_find_me_images';

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    create table public.users (id uuid primary key, user_type text);
    insert into public.users values ('${ADMIN}', 'admin'), ('${ARTIST}', 'artist'), ('${FAN}', 'enthusiast');
    create function public.is_admin() returns boolean language sql stable as $$ select auth.uid() = '${ADMIN}'::uuid $$;
    create function public.is_web_admin() returns boolean language sql stable as $$ select false $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;
  `);
  await db.exec(readFileSync(new URL('../supabase/migrations/20261229040000_artist_find_me_images.sql', import.meta.url), 'utf8'));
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

test('database: admins only, artists only, no deletes', async () => {
  const db = await freshDb();
  const insert = (id) => `insert into ${T} (artist_id, image_url) values ('${id}', '${URL_OK}')`;
  await assert.rejects(as(db, 'anon', null, `select * from ${T}`), /permission denied/);
  await assert.rejects(as(db, 'authenticated', FAN, insert(ARTIST)), /row-level security/);
  await as(db, 'authenticated', ADMIN, insert(ARTIST));
  await assert.rejects(as(db, 'authenticated', ADMIN, insert(FAN)), /artists only/);
  assert.equal((await as(db, 'authenticated', ARTIST, `select * from ${T}`)).rows.length, 0);
  assert.equal((await as(db, 'authenticated', ADMIN, `select * from ${T}`)).rows.length, 1);
  await assert.rejects(as(db, 'authenticated', ADMIN, `delete from ${T}`), /permission denied/);
  await assert.rejects(as(db, 'authenticated', ADMIN, `update ${T} set image_url = 'https://evil.test/x.jpg'`), /url_check/);
});

test('database: an artist without an image cannot be marked as sent', async () => {
  const db = await freshDb();
  await assert.rejects(
    as(db, 'authenticated', ADMIN, `insert into ${T} (artist_id, instagram_sent_at) values ('${ARTIST}', now())`),
    /sent_check/
  );
});

test('status: sent, not sent, or what is missing; nothing for people who are not artists', () => {
  const artist = { user_type: 'artist', avatar: 'a', post_count: 2, find_me: EMPTY_FIND_ME };
  assert.equal(findMeStatus(artist), FIND_ME_STATUS.none);
  assert.equal(findMeStatus({ ...artist, avatar: null }), FIND_ME_STATUS.needsPhoto);
  assert.equal(findMeStatus({ ...artist, find_me: { ...EMPTY_FIND_ME, needs_photo: true } }), FIND_ME_STATUS.needsPhoto);
  assert.equal(findMeStatus({ ...artist, post_count: 0 }), FIND_ME_STATUS.needsTattoo);
  const made = { ...EMPTY_FIND_ME, image_url: URL_OK };
  assert.equal(findMeStatus({ ...artist, avatar: null, find_me: made }), FIND_ME_STATUS.notSent);
  assert.equal(findMeStatus({ ...artist, find_me: { ...made, instagram_sent_at: '2026-12-29' } }), FIND_ME_STATUS.sent);
  assert.equal(findMeStatus({ ...artist, user_type: 'enthusiast' }), null);
  assert.equal(findMeStatus({ ...artist, find_me: null }), null);
});

test('tattoo choices: most liked first, without videos, sensitive or uncleared posts', () => {
  const post = (name, extra = {}) => ({
    media_urls: [`https://media.tatulogue.com/${name}.jpg`],
    like_user_ids: [],
    content_type: 'single',
    is_nsfw: false,
    ai_detection_status: 'clear',
    ...extra,
  });
  const urls = pickTattoos([
    post('plain'),
    post('liked', { like_user_ids: ['a', 'b'] }),
    post('nsfw', { is_nsfw: true }),
    post('video', { content_type: 'video' }),
    post('ai', { ai_detection_status: 'quarantined' }),
  ]);
  assert.deepEqual(urls, ['https://media.tatulogue.com/liked.jpg', 'https://media.tatulogue.com/plain.jpg']);
});

test('image: handle text and crops that keep the shape of the picture', () => {
  assert.equal(handleText(' @made.up_1 '), '@MADE.UP_1');
  const c = coverCrop(1000, 2000, 580, 605, 0);
  assert.equal(c.sy, 0);
  assert.equal(Math.round(c.sw), 1000);
  assert.ok(Math.abs(c.sw / c.sh - 580 / 605) < 1e-9);
  assert.equal(coverCrop(1000, 2000, 580, 605, 1).sy, 2000 - c.sh);
});

test('instagram names: junk is dropped', () => {
  assert.equal(cleanInstagramHandle(' @Made.Up '), 'made.up');
  assert.equal(cleanInstagramHandle('two names'), null);
  assert.equal(cleanInstagramHandle(null), null);
});

test('caption: the brand name is always in capitals', () => {
  const caption = buildCaption('made.up', 'made.up.ink');
  assert.match(caption, /Find @made\.up\.ink on TATULOGUE/);
  assert.doesNotMatch(caption, /Tatulogue/);
  assert.match(caption, /www\.tatulogue\.com/);
  assertKeywords(caption);
});

function fakeClient({ session = { access_token: 't', user: { id: ADMIN } }, error = null, updated = [{}] } = {}) {
  const saved = [];
  return {
    saved,
    auth: { getSession: async () => ({ data: { session } }) },
    from: () => ({
      upsert: async (row) => (saved.push(row), { error }),
      update: (row) => ({ eq: () => ({ select: async () => (saved.push(row), { data: updated, error }) }) }),
    }),
  };
}

test('saving uploads under the admin folder and starts as not sent', async () => {
  const client = fakeClient();
  let asked;
  const fetchImpl = async (url, init) => ((asked = { url, init }), { ok: true, json: async () => ({ url: URL_OK }) });
  const result = await saveFindMeImage(client, ARTIST, 'blob', fetchImpl);
  assert.equal(result.ok, true);
  assert.ok(decodeURIComponent(asked.url).includes(`path=uploads/${ADMIN}/find-me-${ARTIST}-`));
  assert.equal(client.saved[0].image_url, URL_OK);
  assert.equal(client.saved[0].instagram_sent_at, null);
});

test('a failed upload or save is reported and nothing is marked', async () => {
  const client = fakeClient();
  const failed = await saveFindMeImage(client, ARTIST, 'blob', async () => ({ ok: false, status: 413 }));
  assert.equal(failed.ok, false);
  assert.equal(client.saved.length, 0);
  assert.equal((await setInstagramSent(fakeClient({ updated: [] }), ARTIST, true)).ok, false);
  const sent = await setInstagramSent(client, ARTIST, true);
  assert.ok(sent.instagram_sent_at);
});
