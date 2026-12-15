// Tests for the verified artists' pages (/artists and /artists/<handle>):
// the snapshot in content/artists/directory.json holds only public profile
// fields, leaves out test and demo accounts, keeps no work photo while
// SHOW_WORK_ON_WEB is off, gives each artist one URL-safe address that no
// hand-made page in lib/artists.ts already uses, and each page's app link
// reaches the /app smart link with its src intact. The city and style pages
// and the sitemap link the pages.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  CURATED_PAGES,
  EXCLUDED_USERNAMES,
  MAX_DESCRIPTION,
  SHOW_WORK_ON_WEB,
  artistDescription,
  artistPath,
  artistSchema,
  artistSrc,
  artistTitle,
  artistsInCity,
  artistsWithStyle,
  buildDirectory,
  byRegion,
  cityFor,
  displayName,
  indexableArtists,
  isIndexable,
  lineIsPrivate,
  normalizeArtist,
  pageArtists,
  publicBio,
  publicImage,
  slugForUsername,
  titleCaseCity,
} from '../lib/artistDirectory.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const directory = JSON.parse(read('content/artists/directory.json'));
const cities = JSON.parse(read('content/cities/cities.json')).cities;
const styles = JSON.parse(read('content/styles/styles.json')).styles;
const artistsTs = read('lib/artists.ts');
const curatedSlugs = new Set([...artistsTs.matchAll(/^\s{4}slug: '([^']+)'/gm)].map((m) => m[1]));

// Same rule as srcParam in src/worker.js: anything else is logged as "direct".
const SAFE_TOKEN = /^[A-Za-z0-9_-]{1,48}$/;

// Every key a record may hold. Anything else (an email, phone, address,
// booking link, rate, document) fails here before it can reach a page.
const ALLOWED_KEYS = new Set([
  'slug', 'username', 'name', 'bio', 'avatar', 'city', 'state', 'stateName', 'country', 'shop', 'styles',
  'walkIns', 'posts', 'work', 'curatedSlug',
]);

// The app's style tags (lib/models/tattoo_style.dart in the app, release 1.0.16).
const APP_STYLES = new Set([
  'Abstract', 'Anime', 'Bio-mechanical', 'Bio-organic', 'Black & Grey', 'Blackwork', 'Calligraphy',
  'Cover-ups', 'Cyber Sigilism', 'Dotwork', 'Fine Line', 'Geometric', 'Ignorant', 'Illustrative',
  'Irezumi (Japanese)', 'Lettering', 'Mandala', 'Minimalist', 'Micro-realism', 'Neo-traditional',
  'New School', 'Ornamental', 'Portrait', 'Realism', 'Sketch', 'Skin Tone Specialist', 'Surrealism',
  'Traditional (Old School)', 'Trash Polka', 'Tribal', 'Watercolor',
]);

test('counted_on is a real date, not in the future', () => {
  assert.match(directory.counted_on, /^\d{4}-\d{2}-\d{2}$/);
  const d = new Date(`${directory.counted_on}T00:00:00Z`);
  assert.ok(!Number.isNaN(d.getTime()));
  assert.ok(d.getTime() <= Date.now());
});

test('the snapshot lists verified artists, and no more than the city counts know of', () => {
  assert.ok(directory.artists.length >= 50, `only ${directory.artists.length} artists`);
  const verified = JSON.parse(read('content/cities/cities.json')).totals.verified_artists;
  assert.ok(directory.artists.length <= verified + 25, 'far more artists than the verified count');
});

test('every record holds public profile fields only', () => {
  for (const a of directory.artists) {
    for (const key of Object.keys(a)) assert.ok(ALLOWED_KEYS.has(key), `${a.username}: ${key}`);
    for (const line of a.bio.split('\n')) assert.ok(!lineIsPrivate(line), `${a.username}: bio line with contact details`);
    assert.doesNotMatch(JSON.stringify(a), /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, `${a.username}: an email address`);
    if (a.avatar !== null) assert.equal(publicImage(a.avatar), a.avatar, `${a.username}: avatar off the media host`);
  }
});

test('no work photo is kept while SHOW_WORK_ON_WEB is off', () => {
  assert.equal(SHOW_WORK_ON_WEB, false, 'posts are for signed-in users: turning this on is the owner’s call');
  for (const a of directory.artists) assert.deepEqual(a.work, [], a.username);
  // The build drops work photos it is given, too.
  const built = buildDirectory([{ username: 'someone', city: 'Ogden', state: 'Utah', work: ['https://media.tatulogue.com/uploads/x/1.jpg'] }], {
    countedOn: '2026-12-15',
    showWork: false,
  });
  assert.deepEqual(built.artists[0].work, []);
});

test('test and demo accounts are left out', () => {
  for (const a of directory.artists) {
    assert.ok(!EXCLUDED_USERNAMES.has(a.username), a.username);
    assert.doesNotMatch(a.username, /^test|test$|demo/, a.username);
  }
  assert.equal(normalizeArtist({ username: 'artist_test', city: 'Ogden', state: 'Utah' }), null);
  assert.equal(normalizeArtist({ username: 'nocity', city: '  ', state: 'Utah' }), null);
});

test('each artist has one URL-safe address, and none takes a hand-made page’s', () => {
  const slugs = directory.artists.map((a) => a.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const a of directory.artists) {
    assert.match(a.slug, /^[a-z0-9_]+(-[a-z0-9_]+)*$/, a.slug);
    assert.equal(a.slug, slugForUsername(a.username));
    if (a.curatedSlug) {
      assert.ok(curatedSlugs.has(a.curatedSlug), `${a.username} -> ${a.curatedSlug}`);
      assert.equal(artistPath(a), `/artists/${a.curatedSlug}`);
    } else {
      assert.ok(!curatedSlugs.has(a.slug), `${a.slug} is a hand-made page already`);
      assert.equal(artistPath(a), `/artists/${a.slug}`);
    }
  }
  for (const slug of Object.values(CURATED_PAGES)) assert.ok(curatedSlugs.has(slug), slug);
  assert.equal(pageArtists(directory).length, directory.artists.filter((a) => !a.curatedSlug).length);
});

test('styles are the app’s own tags; places carry a state code', () => {
  for (const a of directory.artists) {
    for (const s of a.styles) assert.ok(APP_STYLES.has(s), `${a.username}: ${s}`);
    assert.match(a.state, /^[A-Z]{2}$/, `${a.username}: ${a.state}`);
    assert.ok(['US', 'CA', 'MX'].includes(a.country), a.country);
    assert.equal(a.city, a.city.trim());
    assert.match(a.city, /^\p{Lu}/u, a.city);
  }
});

test('titles name the artist, handle and town; descriptions fit search results', () => {
  for (const a of directory.artists) {
    const title = artistTitle(a);
    assert.match(title, new RegExp(`@${a.username.replace(/\./g, '\\.')}`));
    assert.ok(title.includes(`${a.city}, ${a.state}`), title);
    assert.ok(title.endsWith('| Tatulogue'), title);
    const d = artistDescription(a);
    assert.ok(d.length <= MAX_DESCRIPTION, `${a.username}: ${d.length}`);
    assert.ok(d.includes(a.city), d);
    assert.ok(displayName(a).length > 0);
  }
});

test('structured data is an honest ProfilePage about a Person', () => {
  for (const a of directory.artists) {
    const s = artistSchema(a, artistDescription(a));
    assert.equal(s['@type'], 'ProfilePage');
    const p = s.mainEntity;
    assert.equal(p['@type'], 'Person');
    assert.equal(p.jobTitle, 'Tattoo artist');
    assert.deepEqual(p.knowsAbout, a.styles);
    assert.equal(p.workLocation.address.addressLocality, a.city);
    const text = JSON.stringify(s);
    for (const key of ['telephone', 'email', 'streetAddress', 'postalCode', 'geo']) assert.ok(!text.includes(`"${key}":`), key);
    if (a.shop) assert.equal(p.worksFor.name, a.shop);
    else assert.equal(p.worksFor, undefined);
  }
});

test('each page’s app links reach /app with the artist’s src', async () => {
  // The worker logs every /app visit to app_link_visits on the live database.
  // Record those writes here instead: without this, every test run added 20
  // Android "people" to the site's visit counts.
  const originalFetch = globalThis.fetch;
  const logged = [];
  globalThis.fetch = async (url, init = {}) => {
    logged.push({ url: String(url), body: init.body ? JSON.parse(init.body) : null });
    return new Response(null, { status: 201 });
  };
  const pending = [];
  try {
    const artists = directory.artists.slice(0, 20);
    for (const a of artists) {
      const src = artistSrc(a);
      assert.match(src, SAFE_TOKEN);
      assert.ok(src.startsWith('artist_'), src);
      const res = await worker.fetch(
        new Request(`https://tatulogue.com/app?src=${src}&store=android`, {
          headers: { 'user-agent': 'Mozilla/5.0 (Linux; Android 14)' },
        }),
        { ASSETS: { fetch: () => new Response('asset') } },
        { waitUntil(p) { pending.push(p); } },
      );
      assert.equal(res.status, 302);
      assert.ok(res.headers.get('location').includes(encodeURIComponent(`utm_campaign=${src}`)), src);
    }
    await Promise.all(pending);
    // One visit per link, under the artist's own src, and nothing else.
    assert.deepEqual(
      logged.map((l) => [new URL(l.url).pathname, l.body.src, l.body.platform, l.body.store]),
      artists.map((a) => ['/rest/v1/app_link_visits', artistSrc(a), 'android', 'android']),
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('every city page lists the artists in its area, and every style page those who tag it', () => {
  for (const c of cities) {
    const listed = artistsInCity(directory, c);
    assert.ok(listed.length > 0, c.slug);
    for (const a of listed) assert.equal(cityFor(a, cities)?.slug, c.slug);
  }
  for (const s of styles) assert.ok(artistsWithStyle(directory, s.name).length > 0, s.slug);
  const cityPage = read('app/tattoo-artists/[city]/page.tsx');
  assert.match(cityPage, /cityDirectoryArtists\(c\)/);
  assert.match(cityPage, /href=\{artistPath\(a\)\}/);
  const stylePage = read('app/tattoo-styles/[style]/page.tsx');
  assert.match(stylePage, /styleDirectoryArtists\(s\.name\)/);
  assert.match(stylePage, /href=\{artistPath\(a\)\}/);
});

test('the index groups every artist once, and the sitemap and artists page link the pages', () => {
  const grouped = byRegion(directory).flatMap((g) => g.artists.map((a) => a.slug));
  assert.equal(grouped.length, directory.artists.length);
  assert.equal(new Set(grouped).size, grouped.length);
  assert.ok(existsSync(new URL('../app/artists/page.tsx', import.meta.url)));
  const sitemap = read('app/sitemap.ts');
  assert.match(sitemap, /getIndexableDirectoryArtists\(\)/);
  assert.match(sitemap, /\$\{BASE_URL\}\/artists`/);
  const route = read('app/artists/[slug]/page.tsx');
  assert.match(route, /getDirectoryArtists\(\)\s*\.filter\(\(a\) => !isCurated\(a\.slug\)\)/);
  assert.match(read('lib/forArtists.js'), /href: '\/artists'/);
});

test('bios lose lines with contact details or links, and keep the rest', () => {
  const bio = 'Books open\nEmail me at someone@example.com\n555-123-4567 to book\nhttps://link.page/me\nlinktr.ee/me ok\nBlack and grey all day';
  assert.equal(publicBio(bio), 'Books open\nBlack and grey all day');
  assert.ok(publicBio('x '.repeat(500)).length <= 601);
});

test('contact details in other spellings are caught too', () => {
  const caught = [
    'Book at janedoe.com!', 'janedoe.tattoo', 'site: janedoe.ca', 'janedoe.co.uk', 'linktr.ee/jane',
    '801/555/1234', '801 • 555 • 1234', '801_555_1234', 'call 555-1234', '+1 (801) 555-1234',
    'jane at gmail dot com', 'jane@gmail', '𝐣𝐚𝐧𝐞@𝐠𝐦𝐚𝐢𝐥.𝐜𝐨𝐦',
    'Venmo @jane-ink', 'CashApp $janeink', 'Shop: 123 Main St', 'Find us @ 𝟟𝟠𝟘𝟜 ℕ𝕎 𝟠𝟡𝕋ℍ 𝕊𝕋', 'Suite 4',
  ];
  for (const line of caught) assert.ok(lineIsPrivate(line), line);
  const kept = [
    'Black and grey all day', 'IG: @penn.ink.ton', 'NEO TRAD / BLACKWORK / ORNAMENTAL', 'Jan/Feb books open',
    '30 years of tattoo experience', 'Specialist in b&g realism', 'Books open 2027',
  ];
  for (const line of kept) assert.ok(!lineIsPrivate(line), line);
  // Names and shop names go through the same check.
  const a = normalizeArtist({ username: 'someone', display_name: 'Jane 801-555-1234', shop_name: 'janedoe.com', city: 'Ogden', state: 'Utah' });
  assert.equal(a.name, 'someone');
  assert.equal(a.shop, null);
});

test('cities are capitalized the way people write them', () => {
  assert.equal(titleCaseCity('salt lake city'), 'Salt Lake City');
  assert.equal(titleCaseCity('Las vegas'), 'Las Vegas');
  assert.equal(titleCaseCity('mckinney'), 'McKinney');
  assert.equal(titleCaseCity("St. John's"), "St. John's");
  assert.equal(titleCaseCity('Santa María'), 'Santa María');
});

test('display names drop emoji and taglines but keep the name', () => {
  const base = { username: 'someone', city: 'Ogden', state: 'UT', styles: [] };
  assert.equal(displayName({ ...base, name: 'Joey Garcia | Tattoo Artist Utah' }), 'Joey Garcia');
  assert.equal(displayName({ ...base, name: '⚡️Ashlyn⚡️' }), 'Ashlyn');
  assert.equal(displayName({ ...base, name: '✶ 𝑨𝒏𝒕𝒉𝒐𝒏𝒚 ✶' }), 'Anthony');
  assert.equal(displayName({ ...base, name: 'someone' }), '@someone');
  assert.equal(displayName({ ...base, name: 'AC/DC Tattoo' }), 'AC/DC Tattoo');
  assert.equal(displayName({ ...base, name: 'Izzy Bump//Denver Tattoo Artist' }), 'Izzy Bump');
  // Names that are also object keys don't pass for hand-made pages.
  assert.equal(normalizeArtist({ username: 'constructor', city: 'Ogden', state: 'Utah' }).curatedSlug, undefined);
});

// Hand-made pages that are switched off (enabled: false in lib/artists.ts).
const disabledCurated = new Set(
  artistsTs
    .split(/\n(?=\s{2}'[^']+': \{)/)
    .filter((block) => /^\s{4}enabled: false/m.test(block))
    .map((block) => block.match(/^\s{4}slug: '([^']+)'/m)?.[1])
    .filter(Boolean),
);

test('an artist with a hand-made page gets no second page, and their handle sends visitors to it', () => {
  // dgtattoos is Daniel Greene of Black Bumble Tattoo, Clearfield (same shop and styles).
  assert.equal(CURATED_PAGES.dgtattoos, 'daniel-greene');
  const dg = directory.artists.find((a) => a.username === 'dgtattoos');
  assert.ok(dg, 'dgtattoos is in the snapshot');
  assert.equal(dg.curatedSlug, 'daniel-greene');
  assert.equal(artistPath(dg), '/artists/daniel-greene');
  assert.ok(!pageArtists(directory).some((a) => a.slug === 'dgtattoos'), 'no page of its own');
  assert.equal(normalizeArtist({ username: 'dgtattoos', city: 'Clearfield', state: 'Utah' }).curatedSlug, 'daniel-greene');

  // Every handle in CURATED_PAGES is in step with the snapshot, and points at a
  // hand-made page that is switched on (a switched-off one would be a 404).
  assert.ok(disabledCurated.has('dane-smith'), 'reads enabled: false from lib/artists.ts');
  for (const [handle, slug] of Object.entries(CURATED_PAGES)) {
    assert.ok(curatedSlugs.has(slug), slug);
    assert.ok(!disabledCurated.has(slug), `${handle} -> ${slug}, which is switched off`);
    const a = directory.artists.find((x) => x.username === handle);
    if (a) assert.equal(a.curatedSlug, slug, handle);
  }
  for (const a of directory.artists) {
    if (a.curatedSlug) assert.equal(CURATED_PAGES[a.username], a.curatedSlug, a.username);
  }

  // /artists/<handle> is a permanent redirect to the hand-made page.
  const redirects = read('public/_redirects')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.split(/\s+/));
  for (const [handle, slug] of Object.entries(CURATED_PAGES)) {
    const from = `/artists/${slugForUsername(handle)}`;
    const hit = redirects.filter(([src]) => src === from);
    assert.equal(hit.length, 1, `one redirect from ${from}`);
    assert.deepEqual(hit[0], [from, `/artists/${slug}`, '301']);
  }
  // No redirect hides a page that is built.
  const built = new Set([...pageArtists(directory).map((a) => `/artists/${a.slug}`), ...[...curatedSlugs].map((s) => `/artists/${s}`)]);
  for (const [src] of redirects) assert.ok(!built.has(src), `${src} is a page, not a redirect`);
});

test('pages with no bio and no posts stay live but out of search, by the snapshot alone', () => {
  const base = { username: 'someone', city: 'Ogden', state: 'UT', styles: [] };
  assert.equal(isIndexable({ ...base, bio: '', posts: 0 }), false);
  assert.equal(isIndexable({ ...base, bio: '   ', posts: 0 }), false);
  assert.equal(isIndexable({ ...base, bio: 'Black and grey all day', posts: 0 }), true);
  assert.equal(isIndexable({ ...base, bio: '', posts: 3 }), true);

  const pages = pageArtists(directory);
  const thin = pages.filter((a) => !a.bio && a.posts === 0);
  assert.ok(thin.length > 0);
  assert.deepEqual(
    indexableArtists(directory).map((a) => a.slug),
    pages.filter((a) => a.bio || a.posts > 0).map((a) => a.slug),
  );
  for (const a of thin) assert.equal(isIndexable(a), false, a.slug);

  // The route tells search engines to skip them (and still follow their links),
  // and the sitemap lists only the indexable ones; the pages themselves are
  // still built and linked from the index, city and style pages.
  const route = read('app/artists/[slug]/page.tsx');
  assert.match(route, /isIndexable\(a\) \? \{\} : \{ robots: \{ index: false, follow: true \} \}/);
  const sitemap = read('app/sitemap.ts');
  assert.doesNotMatch(sitemap, /getDirectoryArtists\(\)/);
  assert.match(sitemap, /getIndexableDirectoryArtists\(\)/);
});

test('artist pages use the owner\u2019s colours: blue to black, with black and white; no violet, light blue or amber', () => {
  for (const file of ['components/site/DirectoryArtistPage.tsx', 'app/artists/page.tsx']) {
    const code = read(file).replace(/^\s*\/\/.*$/gm, '');
    for (const banned of [/#4E4376/i, /78,\s*67,\s*118/, /#9db8d4/i, /157,\s*184,\s*212/, /#F5AF19/i, /#6B4FFF/i, /#8E2DE2/i]) {
      assert.doesNotMatch(code, banned, `${file}: ${banned}`);
    }
  }
  const page = read('components/site/DirectoryArtistPage.tsx');
  assert.match(page, /const ARTIST_BLUE = '#2B5876';/);
  assert.match(page, /const ARTIST_BLACK = '#000000';/);
  assert.match(page, /const ARTIST_GRADIENT = `linear-gradient\(135deg, \$\{ARTIST_BLUE\}, \$\{ARTIST_BLACK\}\)`;/);
  assert.match(page, /const HERO_GLOW = 'rgba\(43,88,118,0\.35\)';/);
});
