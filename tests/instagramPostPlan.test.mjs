// The admin portal's Instagram post plan: its table and private bucket
// (supabase/migrations/20261216090000_instagram_post_plan.sql), the page's
// helpers (lib/admin/instagramPostPlan.js), the load script
// (scripts/instagram-post-plan-load.mjs) and the page itself.
//
// The database checks run the migration in PGlite (Postgres compiled to
// WebAssembly, in this process: no server, no network), with Supabase's roles,
// auth.uid(), admin tables, default privileges and a stand-in for the storage
// schema's two tables, set up as on the live project. All posts here are made up.
// Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { PGlite } from '@electric-sql/pglite';
import {
  BUCKET,
  KEEP_DAYS,
  buildLoadSql,
  daysSince,
  fetchPostPlan,
  fileName,
  formatDay,
  fullCaption,
  livePosts,
  mediaPath,
  mediaPaths,
  nextUp,
  postState,
  progress,
  recordRows,
  rowToPost,
  requestFromForm,
  createRequest,
  REQUEST_FIELDS,
  setPosted,
  signMedia,
} from '../lib/admin/instagramPostPlan.js';
import { deckFrom } from '../scripts/instagram-post-plan-load.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const MIGRATION = read('../supabase/migrations/20261216090000_instagram_post_plan.sql');
const STATEMENTS = MIGRATION.replace(/--.*$/gm, ''); // without comments

const ADMIN = '11111111-1111-4111-8111-111111111111';
const WEB_ADMIN = '22222222-2222-4222-8222-222222222222';
const USER = '33333333-3333-4333-8333-333333333333';

// Supabase as the live project has it (read 15 Dec 2026): roles, auth.uid(),
// admins and web_admins with is_admin() and is_web_admin() (security definer),
// default privileges that give anon and authenticated every right on each new
// table in public, and the storage schema's buckets and objects tables with row
// security on, select granted to both roles, and one existing public bucket
// with a read-everything policy of its own (the app's posts bucket).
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

  create schema storage;
  grant usage on schema storage to anon, authenticated, service_role;
  create table storage.buckets (id text primary key, name text not null, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id),
    name text, owner uuid);
  alter table storage.objects enable row level security;
  grant select on storage.buckets to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  insert into storage.buckets (id, name, public) values ('posts', 'posts', true);
  create policy posts_public_read on storage.objects for select using (bucket_id = 'posts');
  insert into storage.objects (bucket_id, name) values ('posts', 'someone/photo.jpg');
`;

const item = (file, kind = 'slide', extra = {}) => ({ file, w: 1080, h: 1350, kind, label: file, ...extra });

const DECK = [
  {
    n: '01', date: '2026-12-15', format: 'Reel', aud: 'Tattoo fans', lang: 'English',
    title: 'Made-up reel', why: 'Testing.', link: 'https://tatulogue.com/app?src=instagram_01',
    caption: "It's a made-up caption.", tags: '#one #two',
    reel: { plan: [['0–2 s', 'card', 'open', 'Open card'], ['2–9 s', 'you', null, 'Screen recording']] },
    record: [{ what: 'A screen recording', len: '7 s', way: 'vertical', steps: ['Open the app'] }],
    notes: ['Keep text central.'],
    items: [item('p01-cover', 'cover'), item('p01-open', 'card', { secs: 2 }), item('p01-story', 'story')],
  },
  {
    n: '02', date: '2026-12-16', format: 'Carousel', aud: 'Artists', lang: 'English',
    title: 'Made-up carousel', why: 'Testing.', link: 'https://tatulogue.com/app?src=instagram_02',
    caption: 'Second caption.', tags: '#three',
    record: [], notes: [],
    items: [item('p02-s1'), item('p02-s2'), item('p02-story', 'story')],
    alt: { title: 'Alt', format: 'Carousel, 1 slide', when: 'Only if.', link: 'https://tatulogue.com/shop-kit', caption: 'Alt caption.', tags: '#alt' },
    altItems: [item('p02alt-s1')],
  },
];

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

async function seed(db) {
  await db.exec(buildLoadSql(DECK, 'deck-test'));
  await db.exec(`insert into storage.objects (bucket_id, name) values
    ('instagram_post_plan', 'deck-test/img/p01-cover.jpg'),
    ('instagram_post_plan', 'deck-test/vid/p01-open.mp4')`);
}

// --- The migration's text ---------------------------------------------------

test('migration: revokes everything from anon and authenticated before its four grants', () => {
  for (const t of ['instagram_post_plan', 'instagram_post_requests', 'instagram_post_plan_upload_keys']) {
    const revoke = STATEMENTS.indexOf(`revoke all on public.${t} from anon, authenticated;`);
    assert.ok(revoke >= 0, t);
    const grant = STATEMENTS.search(new RegExp(`grant [^;]* on public\\.${t} to`));
    assert.ok(grant < 0 || grant > revoke, t);
  }
  const grants = [...STATEMENTS.matchAll(/\bgrant ([^;]*?) on (public\.\w+) to (\w+);/gs)].map((m) => [m[1].replace(/\s+/g, ' '), m[2], m[3]]);
  assert.deepEqual(grants, [
    ['select', 'public.instagram_post_plan', 'authenticated'],
    ['update (posted_at)', 'public.instagram_post_plan', 'authenticated'],
    ['select', 'public.instagram_post_requests', 'authenticated'],
    ['insert ( direction, audience, topic, format, wanted_date, language, must_include, links, notes )', 'public.instagram_post_requests', 'authenticated'],
  ]);
  assert.doesNotMatch(STATEMENTS, /\bto anon\b/i);
  assert.doesNotMatch(STATEMENTS, /grant[^;]*\bdelete\b/i);
});

test('migration: every policy, table and storage, is admins or web admins only', () => {
  assert.match(STATEMENTS, /alter table public\.instagram_post_plan enable row level security;/);
  const policies = [...STATEMENTS.matchAll(/create policy (\w+) on (\w+\.\w+)\s+for (\w+) to (\w+)([^;]*);/g)];
  assert.deepEqual(
    policies.map((p) => [p[2], p[3], p[4]]),
    [
      ['public.instagram_post_plan', 'select', 'authenticated'],
      ['public.instagram_post_plan', 'update', 'authenticated'],
      ['storage.objects', 'select', 'authenticated'],
      ['public.instagram_post_requests', 'select', 'authenticated'],
      ['public.instagram_post_requests', 'insert', 'authenticated'],
    ]
  );
  for (const p of policies.filter((x) => x[2] !== 'storage.objects')) {
    for (const c of [...p[5].matchAll(/(?:using|with check) \((.*?)\)(?=\s*(?:with check|$))/gs)].map((m) => m[1])) {
      assert.equal(c, 'public.is_admin() or public.is_web_admin()', p[1]);
    }
  }
  assert.match(STATEMENTS, /alter table public\.instagram_post_requests enable row level security;/);
  assert.match(STATEMENTS, /alter table public\.instagram_post_plan_upload_keys enable row level security;/);
  assert.match(policies[2][5], /using \(bucket_id = 'instagram_post_plan' and \(public\.is_admin\(\) or public\.is_web_admin\(\)\)\)/);
});

test('migration: the bucket is private, pictures and clips only, and stays private on a rerun', () => {
  const bucket = STATEMENTS.match(/insert into storage\.buckets[\s\S]*?;/)[0];
  assert.match(bucket, /values \('instagram_post_plan', 'instagram_post_plan', false, 10485760,/);
  assert.match(bucket, /array\['image\/jpeg', 'video\/mp4'\]/);
  assert.match(bucket, /on conflict \(id\) do update\s+set public = false/);
});

test('migration: adds; drops, deletes or changes nothing that exists', () => {
  assert.doesNotMatch(STATEMENTS, /\bdrop (table|view|function|schema|column)\b/i);
  assert.doesNotMatch(STATEMENTS, /\b(delete from|truncate|update public\.|update storage\.|alter table storage)/i);
  const drops = [...STATEMENTS.matchAll(/\bdrop (\w+) if exists (\w+) on (\w+\.\w+)/gi)];
  for (const d of drops) {
    assert.ok(
      (/^public\.instagram_post_(plan|requests)$/.test(d[3]) && d[2].startsWith(d[3].slice(7))) ||
        (d[3] === 'storage.objects' && d[2] === 'instagram_post_plan_admin_read'),
      `${d[1]} ${d[2]} on ${d[3]}`
    );
  }
});

// --- The table and bucket, in Postgres ---------------------------------------

test('database: an ordinary signed-in user reads no post and no file, and ticks nothing', async () => {
  const db = await freshDb();
  await seed(db);
  assert.equal((await db.query('select count(*)::int as n from public.instagram_post_plan')).rows[0].n, 2);

  assert.equal((await as(db, 'authenticated', USER, 'select * from public.instagram_post_plan')).rows.length, 0);
  const ticked = await as(db, 'authenticated', USER, `update public.instagram_post_plan set posted_at = now() returning n`);
  assert.equal(ticked.rows.length, 0, 'ticks no row');
  await assert.rejects(
    as(db, 'authenticated', USER, `insert into public.instagram_post_plan (n, post_date, title, media_folder) values ('09', '2026-12-20', 'x', 'x')`),
    /permission denied/
  );
  await assert.rejects(as(db, 'authenticated', USER, 'delete from public.instagram_post_plan'), /permission denied/);

  const files = await as(db, 'authenticated', USER, `select name from storage.objects where bucket_id = 'instagram_post_plan'`);
  assert.equal(files.rows.length, 0, 'sees none of the bucket');
  const others = await as(db, 'authenticated', USER, `select name from storage.objects where bucket_id = 'posts'`);
  assert.equal(others.rows.length, 1, 'the app bucket is unchanged');
  assert.equal((await db.query('select count(*)::int as n from public.instagram_post_plan where posted_at is not null')).rows[0].n, 0);
  await db.close();
});

test('database: signed out (anon) gets nothing', async () => {
  const db = await freshDb();
  await seed(db);
  await assert.rejects(as(db, 'anon', null, 'select * from public.instagram_post_plan'), /permission denied/);
  await assert.rejects(as(db, 'anon', null, 'update public.instagram_post_plan set posted_at = now()'), /permission denied/);
  const files = await as(db, 'anon', null, `select name from storage.objects where bucket_id = 'instagram_post_plan'`);
  assert.equal(files.rows.length, 0);
  await db.close();
});

test('database: admins and web admins read posts and files, and tick; the tick names who ticked', async () => {
  const db = await freshDb();
  await seed(db);
  for (const uid of [ADMIN, WEB_ADMIN]) {
    const seen = await as(db, 'authenticated', uid, 'select n from public.instagram_post_plan order by n');
    assert.deepEqual(seen.rows.map((r) => r.n), ['01', '02']);
    const files = await as(db, 'authenticated', uid, `select name from storage.objects where bucket_id = 'instagram_post_plan' order by name`);
    assert.deepEqual(files.rows.map((r) => r.name), ['deck-test/img/p01-cover.jpg', 'deck-test/vid/p01-open.mp4']);
  }

  const t = await as(
    db, 'authenticated', WEB_ADMIN,
    `update public.instagram_post_plan set posted_at = '2001-01-01' where n = '01' returning posted_at, posted_by`
  );
  assert.equal(t.rows[0].posted_by, WEB_ADMIN, 'posted_by is the admin who ticked');
  assert.ok(new Date(t.rows[0].posted_at).getFullYear() > 2001, 'the time is the database clock, not the value sent');

  // A second tick by another admin keeps the first.
  const again = await as(db, 'authenticated', ADMIN, `update public.instagram_post_plan set posted_at = now() where n = '01' returning posted_by`);
  assert.equal(again.rows[0].posted_by, WEB_ADMIN);

  // Admins change nothing but the tick.
  await assert.rejects(
    as(db, 'authenticated', ADMIN, `update public.instagram_post_plan set caption = 'changed' where n = '01'`),
    /permission denied/
  );
  await assert.rejects(
    as(db, 'authenticated', ADMIN, `update public.instagram_post_plan set posted_by = '${USER}' where n = '01'`),
    /permission denied/
  );
  await assert.rejects(as(db, 'authenticated', ADMIN, `delete from public.instagram_post_plan`), /permission denied/);

  const un = await as(db, 'authenticated', ADMIN, `update public.instagram_post_plan set posted_at = null where n = '01' returning posted_at, posted_by`);
  assert.deepEqual(un.rows[0], { posted_at: null, posted_by: null });
  await db.close();
});

test('database: the migration and the load run twice cleanly; a reload keeps the ticks', async () => {
  const db = await freshDb();
  await db.exec(MIGRATION);
  await seed(db);
  await as(db, 'authenticated', ADMIN, `update public.instagram_post_plan set posted_at = now() where n = '02'`);
  const changed = DECK.map((p) => (p.n === '02' ? { ...p, caption: 'New words.' } : p));
  await db.exec(buildLoadSql(changed, 'deck-test'));
  const row = (await db.query(`select caption, posted_at, posted_by from public.instagram_post_plan where n = '02'`)).rows[0];
  assert.equal(row.caption, 'New words.');
  assert.ok(row.posted_at, 'tick kept');
  assert.equal(row.posted_by, ADMIN);
  assert.equal((await db.query(`select public from storage.buckets where id = 'instagram_post_plan'`)).rows[0].public, false);
  await db.close();
});

test('database: requests are admins only; the asker is always the signed-in admin; the team sets the status', async () => {
  const db = await freshDb();
  await seed(db);
  const ask = `insert into public.instagram_post_requests (direction, audience, format, wanted_date, topic)
    values ('Show how walk-ins work', 'artists', 'reel', '2027-01-05', 'Walk-ins') returning *`;
  await assert.rejects(as(db, 'anon', null, ask), /permission denied/);
  await assert.rejects(as(db, 'authenticated', USER, ask), /row-level security/);
  await assert.rejects(
    as(db, 'authenticated', ADMIN, `insert into public.instagram_post_requests (direction, status) values ('Sneaky', 'done')`),
    /permission denied/
  );
  await assert.rejects(
    as(db, 'authenticated', ADMIN, `insert into public.instagram_post_requests (direction, requested_by) values ('Sneaky', '${USER}')`),
    /permission denied/
  );
  await assert.rejects(
    as(db, 'authenticated', ADMIN, `insert into public.instagram_post_requests (direction, audience) values ('A post', 'everyone')`),
    /check constraint/
  );

  const made = await as(db, 'authenticated', WEB_ADMIN, ask);
  assert.equal(made.rows[0].requested_by, WEB_ADMIN);
  assert.equal(made.rows[0].status, 'new');
  const id = made.rows[0].id;

  assert.equal((await as(db, 'authenticated', USER, 'select * from public.instagram_post_requests')).rows.length, 0);
  await assert.rejects(as(db, 'anon', null, 'select * from public.instagram_post_requests'), /permission denied/);
  assert.equal((await as(db, 'authenticated', ADMIN, 'select * from public.instagram_post_requests')).rows.length, 1, 'every admin sees it');
  await assert.rejects(
    as(db, 'authenticated', ADMIN, `update public.instagram_post_requests set status = 'done' where id = '${id}'`),
    /permission denied/
  );
  await assert.rejects(as(db, 'authenticated', ADMIN, `delete from public.instagram_post_requests`), /permission denied/);

  // The team (service role, no signed-in user) works the request.
  const done = await db.query(
    `update public.instagram_post_requests set status = 'done', post_n = '02', team_note = 'Made it', requested_by = '${USER}' where id = $1 returning *`,
    [id]
  );
  assert.equal(done.rows[0].status, 'done');
  assert.equal(done.rows[0].post_n, '02');
  assert.equal(done.rows[0].requested_by, WEB_ADMIN, 'the asker never changes');
  await db.close();
});

test('database: upload keys are service role only', async () => {
  const db = await freshDb();
  await db.exec(`insert into public.instagram_post_plan_upload_keys (key_sha256, expires_at) values (repeat('a', 64), now() + interval '30 minutes')`);
  for (const role of ['anon', 'authenticated']) {
    await assert.rejects(as(db, role, ADMIN, 'select * from public.instagram_post_plan_upload_keys'), /permission denied/);
    await assert.rejects(
      as(db, role, ADMIN, `insert into public.instagram_post_plan_upload_keys values (repeat('b', 64), now())`),
      /permission denied/
    );
  }
  await assert.rejects(
    db.exec(`insert into public.instagram_post_plan_upload_keys (key_sha256, expires_at) values (repeat('c', 64), now() + interval '1 day')`),
    /check constraint/
  );
  await db.close();
});

// --- Helpers -------------------------------------------------------------------

const posts = DECK.map((p) =>
  rowToPost({
    n: p.n, post_date: p.date, format: p.format, audience: p.aud, language: p.lang, title: p.title, why: p.why,
    link: p.link, caption: p.caption, tags: p.tags, media_folder: 'deck-test',
    details: { items: p.items, record: p.record, notes: p.notes, reel: p.reel ?? null, alt: p.alt ?? null, altItems: p.altItems ?? [] },
    posted_at: null, posted_by: null,
  })
);

test('helpers: rows become posts; unsafe links and file names are dropped', () => {
  assert.equal(posts[0].reelPlan.length, 2);
  assert.equal(posts[1].alt.title, 'Alt');
  assert.equal(rowToPost({ n: '03', link: 'javascript:alert(1)', details: null }).link, '');
  assert.equal(rowToPost({ n: '03', details: { alt: { link: 'http://x' } } }).alt.link, '');
  assert.equal(mediaPath(posts[0], { file: '../secret' }), null);
  assert.equal(mediaPath({ ...posts[0], folder: '../x' }, { file: 'p01-cover' }), null);
  assert.equal(mediaPath(posts[0], { file: 'p01-cover' }), 'deck-test/img/p01-cover.jpg');
  assert.equal(mediaPath(posts[0], { file: 'p01-open' }, 'vid'), 'deck-test/vid/p01-open.mp4');
});

test('helpers: every picture, clip and alternative picture is signed once', () => {
  assert.deepEqual(mediaPaths(posts), [
    'deck-test/img/p01-cover.jpg',
    'deck-test/img/p01-open.jpg',
    'deck-test/vid/p01-open.mp4',
    'deck-test/img/p01-story.jpg',
    'deck-test/img/p02-s1.jpg',
    'deck-test/img/p02-s2.jpg',
    'deck-test/img/p02-story.jpg',
    'deck-test/img/p02alt-s1.jpg',
  ]);
});

test('helpers: file names, captions, states, progress, next up and the 14-day clearing', () => {
  assert.equal(fileName(posts[1], posts[1].items[1]), 'tatulogue-2026-12-16-02-s2.jpg');
  assert.equal(fileName(posts[1], posts[1].altItems[0]), 'tatulogue-2026-12-16-02-alts1.jpg');
  assert.equal(fileName(posts[0], posts[0].items[1], 'mp4'), 'tatulogue-2026-12-15-01-open.mp4');
  assert.equal(fullCaption(posts[0]), "It's a made-up caption.\n\n#one #two");
  assert.deepEqual(postState(posts[0]), ['need', 'Needs your shots']);
  assert.deepEqual(postState(posts[1]), ['ready', 'Ready to post']);
  assert.deepEqual(postState({ ...posts[1], postedAt: '2026-12-16T10:00:00Z' }), ['done', 'Posted']);
  assert.deepEqual(progress([{ ...posts[0], postedAt: 'x' }, posts[1]]), { posted: 1, total: 2, percent: 50 });
  assert.equal(nextUp(posts, '2026-12-16').n, '02');
  assert.equal(nextUp(posts, '2026-12-01').n, '01');
  assert.equal(nextUp([{ ...posts[0], postedAt: 'x' }, posts[1]], '2026-12-15').n, '02');
  assert.equal(nextUp([{ ...posts[1], postedAt: 'x' }], '2026-12-30'), null);
  assert.equal(recordRows(posts).length, 1);
  assert.equal(KEEP_DAYS, 14);
  assert.equal(daysSince('2026-12-15', '2026-12-29'), 14);
  assert.deepEqual(livePosts(posts, '2026-12-29').map((p) => p.n), ['01', '02']);
  assert.deepEqual(livePosts(posts, '2026-12-30').map((p) => p.n), ['02']);
  assert.deepEqual(livePosts(posts, '2027-01-06').map((p) => p.n), []);
  assert.equal(formatDay('2026-12-15'), 'Tue 15 Dec');
});

test('helpers: the page reads, signs and ticks only through its own table and bucket', async () => {
  const calls = [];
  const client = {
    from: (table) => ({
      select: () => ({ order: () => ({ order: async () => (calls.push(['select', table]), { data: [], error: null }) }) }),
      update: (patch) => ({
        eq: (col, val) => ({
          select: () => ({ maybeSingle: async () => (calls.push(['update', table, patch, col, val]), { data: { n: val, ...patch }, error: null }) }),
        }),
      }),
    }),
    storage: {
      from: (bucket) => ({
        createSignedUrls: async (paths, secs) => {
          calls.push(['sign', bucket, paths.length, secs]);
          return { data: paths.map((p, i) => (i === 0 ? { path: p, error: 'Object not found', signedUrl: null } : { path: p, signedUrl: `https://signed/${p}` })), error: null };
        },
      }),
    },
  };
  assert.deepEqual(await fetchPostPlan(client), { posts: [], error: null });
  const signed = await signMedia(client, ['a', 'b']);
  assert.deepEqual(signed.urls, { b: 'https://signed/b' });
  assert.match(signed.error, /1 picture could not be found/);
  const tick = await setPosted(client, '02', true);
  assert.equal(tick.error, null);
  const untick = await setPosted(client, '02', false);
  assert.equal(untick.post.postedAt, null);
  assert.equal((await setPosted(client, "02' or 1=1", true)).error, 'Unknown post.');
  assert.deepEqual(calls.map((c) => c.slice(0, 2)), [['select', 'instagram_post_plan'], ['sign', BUCKET], ['update', 'instagram_post_plan'], ['update', 'instagram_post_plan']]);
  assert.deepEqual(Object.keys(calls[2][2]), ['posted_at'], 'only the tick is sent');
  assert.equal(calls[3][2].posted_at, null);
});

test('request form: checks every field and sends only the request\'s own fields', async () => {
  assert.match(requestFromForm({}, '2026-12-16').error, /what the post should do/);
  assert.match(requestFromForm({ direction: 'A post', audience: 'everyone' }).error, /who the post is for/);
  assert.match(requestFromForm({ direction: 'A post', format: 'tiktok' }).error, /format/);
  assert.match(requestFromForm({ direction: 'A post', language: 'French' }).error, /language/);
  assert.match(requestFromForm({ direction: 'A post', wanted_date: '2026-02-30' }).error, /not a date/);
  assert.match(requestFromForm({ direction: 'A post', wanted_date: '2026-12-01' }, '2026-12-16').error, /passed/);
  assert.match(requestFromForm({ direction: 'A post', links: 'https://ok.example\njavascript:alert(1)' }).error, /https/);
  assert.match(requestFromForm({ direction: 'x'.repeat(2001) }).error, /under 2000/);
  const { row, error } = requestFromForm(
    { direction: '  Walk-ins for artists ', topic: '', wanted_date: '2027-01-05', links: 'https://tatulogue.com/for-tattoo-artists', status: 'done', requested_by: USER },
    '2026-12-16'
  );
  assert.equal(error, null);
  assert.deepEqual(Object.keys(row).sort(), [...REQUEST_FIELDS].sort(), 'no status, post or asker from the form');
  assert.equal(row.direction, 'Walk-ins for artists');
  assert.equal(row.topic, null);
  assert.equal(row.audience, 'both');
  assert.equal(row.format, 'any');

  const sent = [];
  const client = { from: (t) => ({ insert: (r) => ({ select: () => ({ maybeSingle: async () => (sent.push([t, r]), { data: { id: 'x', ...r, status: 'new' }, error: null }) }) }) }) };
  const res = await createRequest(client, { direction: 'A post' }, '2026-12-16');
  assert.equal(res.request.status, 'new');
  assert.equal(sent[0][0], 'instagram_post_requests');
  assert.match((await createRequest(client, {}, '2026-12-16')).error, /what the post/);
  assert.equal(sent.length, 1, 'a bad form sends nothing');
});

test('load: reads the deck page or JSON, and refuses bad input', () => {
  const page = `<script>\nconst DATA = ${JSON.stringify(DECK)};\nconst KEEP_DAYS = 14;</script>`;
  assert.deepEqual(deckFrom(page), DECK);
  assert.deepEqual(deckFrom(JSON.stringify(DECK)), DECK);
  assert.throws(() => deckFrom('<p>nothing</p>'), /No post list/);
  assert.throws(() => buildLoadSql([], 'x'), /No posts/);
  assert.throws(() => buildLoadSql(DECK, '../up'), /folder/);
  assert.throws(() => buildLoadSql([{ ...DECK[0], link: 'javascript:x' }], 'x'), /https/);
  assert.throws(() => buildLoadSql([{ ...DECK[0], items: [{ file: '../../x' }] }], 'x'), /file name/);
  assert.throws(() => buildLoadSql([DECK[0], DECK[0]], 'x'), /repeated/);
  assert.match(buildLoadSql(DECK, 'x'), /It''s a made-up caption\./);
});

test('upload function: writes only pictures and clips under a folder of the one bucket, with a live key', () => {
  const src = read('../supabase/functions/instagram-post-plan-upload/index.ts');
  const PATH = new RegExp(src.match(/const PATH = \/(.*)\/;/)[1]);
  for (const ok of ['deck-2026-12/img/p01-cover.jpg', 'deck-2026-12/vid/p01-open.mp4', 'req-7/img/p11-s1.jpg']) assert.ok(PATH.test(ok), ok);
  for (const bad of ['../x/img/a.jpg', 'deck/img/../../a.jpg', 'deck/img/a.png', 'deck/other/a.jpg', 'deck/img/a.jpg?x', '/deck/img/a.jpg', 'deck/img/A.jpg', 'deck/vid/a.jpg', 'a/b/img/c.jpg']) {
    assert.ok(!PATH.test(bad), bad);
  }
  assert.match(src, /const BUCKET = "instagram_post_plan";/);
  assert.equal((src.match(/\.from\(BUCKET\)/g) ?? []).length, 1, 'one storage call');
  assert.match(src, /\.from\(BUCKET\)\.upload\(path, body/);
  assert.doesNotMatch(src, /\.remove\(|\.list\(|createSignedUrl|getPublicUrl|\.delete\(/);
  assert.match(src, /\.gt\("expires_at", new Date\(\)\.toISOString\(\)\)/, 'only unexpired keys');
  assert.match(src, /if \(keyError \|\| !live\) return json\(401/);
  assert.ok(src.indexOf('no live key') < src.indexOf('arrayBuffer()'), 'the key is checked before the body is read');
});

// --- The page ------------------------------------------------------------------

test('page: in the admin menu, inside the admin shell, reads only through the helpers, never deletes', () => {
  const sidebar = read('../components/admin/Sidebar.tsx');
  assert.match(sidebar, /key: 'instagram-posts', label: 'Instagram Posts', href: '\/admin\/instagram-posts'/);
  const page = read('../app/admin/instagram-posts/page.tsx');
  assert.match(page, /<AdminShell active="instagram-posts" title="Instagram Posts">/);
  assert.match(page, /Request a post/);
  assert.match(page, /createRequest\(supabase, form, today\)/);
  // Everything the page shows is inside the shell, which renders its children only for a signed-in admin.
  assert.match(page, /export default function InstagramPostsPage\(\) \{\s*return \(\s*<AdminShell[^>]*>\s*<PostPlan \/>\s*<\/AdminShell>/);
  assert.doesNotMatch(page, /\.from\(|\.storage\b|getPublicUrl/, 'no direct table or storage calls');
  assert.doesNotMatch(read('../lib/admin/instagramPostPlan.js'), /\.delete\(|getPublicUrl|\.upload\(/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);
});

test('page: brand colours only (gradients, black and white; no violet, amber or flat red)', () => {
  const code = read('../app/admin/instagram-posts/page.tsx')
    .split('\n')
    .filter((l) => !/^\s*(\/\/|\*)/.test(l))
    .join('\n');
  const hue = /\b(?:text|bg|border|from|via|to|ring|accent|decoration|fill|stroke|shadow|outline|placeholder)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/;
  assert.doesNotMatch(code, hue);
  assert.doesNotMatch(code, /#F5AF19|#4E4376|#6B4FFF/i);
  assert.doesNotMatch(code, /(?:text|bg|border)-\[#F12711\]/i, 'flat red');
  const hexes = [...code.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toUpperCase());
  for (const h of hexes) assert.ok(['#F48D17', '#F12711', '#2B5876', '#000000', '#FFFFFF', '#11100E'].includes(h), h);
});

test('the posts and their pictures stay out of the repository', () => {
  const tracked = execSync('git ls-files', { encoding: 'utf8' });
  assert.doesNotMatch(tracked, /post-plan.*\.(sql|json)$|instagram\/deck|p0\d-(s\d|story|cover)\.jpg/m);
});
