// Releases and patch notes: the table and the post-to-app function
// (20261229130000, run in PGlite) and the helpers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import {
  PHOTOS,
  buildCaption,
  findPhoto,
  noteLines,
  saveReleaseImage,
  sortReleases,
  suggestPhoto,
} from '../lib/admin/patchNotes.js';
import { assertKeywords } from './support/postText.mjs';

const ADMIN = '11111111-1111-4111-8111-111111111111';
const WEB_ADMIN = '22222222-2222-4222-8222-222222222222';
const FAN = '33333333-3333-4333-8333-333333333333';
const URL_OK = 'https://media.tatulogue.com/patch-notes/a.jpg';
const T = 'public.release_posts';

async function freshDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    create function public.is_admin() returns boolean language sql stable as $$ select auth.uid() = '${ADMIN}'::uuid $$;
    create function public.is_web_admin() returns boolean language sql stable as $$ select auth.uid() = '${WEB_ADMIN}'::uuid $$;
    create table public.posts (id text primary key default gen_random_uuid()::text, media_urls text[], caption text, deleted_at timestamptz);
    create function public.create_post_as_official(payload jsonb) returns public.posts language sql security definer as $$
      insert into public.posts (media_urls, caption)
      values (array(select jsonb_array_elements_text(payload->'media_urls')), payload->>'caption') returning * $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;
  `);
  await db.exec(readFileSync(new URL('../supabase/migrations/20261229130000_release_posts.sql', import.meta.url), 'utf8'));
  return db;
}

async function as(db, uid, sql, role = 'authenticated') {
  await db.exec(`set role ${role}`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid ?? '']);
  try {
    return await db.query(sql);
  } finally {
    await db.exec('reset role');
  }
}

test('database: admins and website admins only, no deletes, no faking an app post', async () => {
  const db = await freshDb();
  await assert.rejects(as(db, null, `select * from ${T}`, 'anon'), /permission denied/);
  assert.equal((await as(db, FAN, `select * from ${T}`)).rows.length, 0);
  assert.equal((await as(db, WEB_ADMIN, `select * from ${T}`)).rows.length, 9);
  await assert.rejects(as(db, FAN, `insert into ${T} (version, notes) values ('9.9.9', 'x')`), /row-level security/);
  await as(db, ADMIN, `insert into ${T} (version, notes) values ('9.9.9', 'x')`);
  await assert.rejects(as(db, ADMIN, `insert into ${T} (version, notes) values ('9.9.9', 'x')`), /unique/);
  await assert.rejects(as(db, ADMIN, `delete from ${T}`), /permission denied/);
  await assert.rejects(as(db, ADMIN, `update ${T} set app_posted_at = now()`), /permission denied/);
  await assert.rejects(as(db, ADMIN, `update ${T} set image_url = 'https://evil.test/x.jpg'`), /url_check/);
});

test('database: posting to the app works once, for app admins, and needs an image', async () => {
  const db = await freshDb();
  const { id } = (await db.query(`select id from ${T} where version = '1.0.18'`)).rows[0];
  const post = (uid, caption = 'Hello') => as(db, uid, `select * from public.post_release_to_app('${id}', '${caption}')`);
  await assert.rejects(post(ADMIN), /Save an image first/);
  await as(db, ADMIN, `update ${T} set image_url = '${URL_OK}' where id = '${id}'`);
  await assert.rejects(post(FAN), /Only app admins/);
  await assert.rejects(post(WEB_ADMIN), /Only app admins/);
  await assert.rejects(post(ADMIN, ' '), /text is empty/);
  const row = (await post(ADMIN)).rows[0];
  assert.ok(row.app_posted_at);
  await assert.rejects(post(ADMIN), /already posted/);
  const posts = (await db.query('select * from public.posts')).rows;
  assert.deepEqual(posts.map((p) => [p.id, p.media_urls, p.caption]), [[row.app_post_id, [URL_OK], 'Hello']]);
  await db.query('update public.posts set deleted_at = now()');
  assert.notEqual((await post(ADMIN)).rows[0].app_post_id, row.app_post_id);
});

test('first releases: each has its own person from the library, and the brand in capitals', async () => {
  const db = await freshDb();
  const { rows } = await db.query(`select * from ${T}`);
  assert.equal(new Set(rows.map((r) => r.photo)).size, rows.length);
  for (const r of rows) {
    assert.ok(findPhoto(r.photo), r.photo);
    assert.doesNotMatch(buildCaption(r), /Tatulogue/);
    assertKeywords(buildCaption(r));
    assert.ok(buildCaption(r).length <= 2200, 'Instagram allows 2,200 characters');
  }
});

test('photos: every file exists and links to its source', () => {
  for (const p of PHOTOS) {
    assert.ok(existsSync(new URL(`../public${p.src}`, import.meta.url)), p.src);
    assert.match(p.page, /^https:\/\/www\.pexels\.com\/photo\/[a-z-]+-\d+\/$/);
    assert.ok(p.photographer);
  }
  assert.equal(new Set(PHOTOS.map((p) => p.id)).size, PHOTOS.length);
});

test('photo suggestion: unused first, then the least used', () => {
  assert.equal(suggestPhoto([]), PHOTOS[0].id);
  assert.equal(suggestPhoto([{ photo: PHOTOS[0].id }, { photo: null }]), PHOTOS[1].id);
  const all = PHOTOS.map((p) => ({ photo: p.id }));
  assert.equal(suggestPhoto([...all, { photo: PHOTOS[0].id }]), PHOTOS[1].id);
});

test('text: one arrow per line, whatever bullets were typed', () => {
  assert.deepEqual(noteLines('- One\n\n• Two \n→ Three\n@ mention'), ['One', 'Two', 'Three', '@ mention']);
  assert.match(buildCaption({ version: '1.0.20', notes: 'One\nTwo' }), /^NEW PATCH NOTES 🔧 TATULOGUE 1\.0\.20\n\n→ One\n→ Two\n\n/);
});

test('order: newest version first, by number', () => {
  const versions = sortReleases([{ version: '1.0.9' }, { version: '1.0.10' }, { version: '1.1.0' }]).map((r) => r.version);
  assert.deepEqual(versions, ['1.1.0', '1.0.10', '1.0.9']);
});

test('saving an image: a failed upload changes nothing', async () => {
  let touched = false;
  const client = {
    auth: { getSession: async () => ({ data: { session: { user: { id: ADMIN }, access_token: 't' } } }) },
    from: () => {
      touched = true;
    },
  };
  const result = await saveReleaseImage(client, { id: 'x', version: '1.0.18' }, new Blob(['x']), null, async () => ({ ok: false, status: 500 }));
  assert.deepEqual(result, { release: null, error: 'The upload failed (500).' });
  assert.equal(touched, false);
});
