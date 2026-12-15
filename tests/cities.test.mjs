// Tests for the city pages' data (content/cities/cities.json, used by
// /tattoo-artists and /tattoo-artists/[city]): every page clears the rule the
// JSON states, its numbers add up, and its tagged app link reaches the /app
// smart link with its src intact, so app_link_visits counts it by city.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import worker from '../src/worker.js';

const data = JSON.parse(readFileSync(new URL('../content/cities/cities.json', import.meta.url), 'utf8'));
const citiesTs = readFileSync(new URL('../lib/cities.ts', import.meta.url), 'utf8');
const artistsTs = readFileSync(new URL('../lib/artists.ts', import.meta.url), 'utf8');
const conventions = JSON.parse(
  readFileSync(new URL('../content/conventions/conventions-2027.json', import.meta.url), 'utf8'),
);

// The app's style tags (lib/models/tattoo_style.dart in the app, release 1.0.16).
const APP_STYLES = new Set([
  'Abstract', 'Anime', 'Bio-mechanical', 'Bio-organic', 'Black & Grey', 'Blackwork', 'Calligraphy',
  'Cover-ups', 'Cyber Sigilism', 'Dotwork', 'Fine Line', 'Geometric', 'Ignorant', 'Illustrative',
  'Irezumi (Japanese)', 'Lettering', 'Mandala', 'Minimalist', 'Micro-realism', 'Neo-traditional',
  'New School', 'Ornamental', 'Portrait', 'Realism', 'Sketch', 'Skin Tone Specialist', 'Surrealism',
  'Traditional (Old School)', 'Trash Polka', 'Tribal', 'Watercolor',
]);

test('counted_on is a real date, not in the future', () => {
  assert.match(data.counted_on, /^\d{4}-\d{2}-\d{2}$/);
  const d = new Date(`${data.counted_on}T00:00:00Z`);
  assert.ok(!Number.isNaN(d.getTime()));
  assert.ok(d.getTime() <= Date.now());
});

test('slugs are unique and URL-safe', () => {
  const slugs = data.cities.map((c) => c.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

for (const c of data.cities) {
  test(`${c.city}: clears the page rule`, () => {
    assert.ok(c.artists >= data.threshold, `${c.artists} artists, threshold ${data.threshold}`);
    assert.ok(c.artistsWithWork >= 3, `${c.artistsWithWork} with work posted`);
    assert.ok(c.artistsWithWork <= c.artists);
    assert.ok(c.walkIns >= 0 && c.walkIns <= c.artists);
    assert.ok(c.posts >= c.artistsWithWork, 'each artist with work has at least one post');
  });

  test(`${c.city}: towns add up to the total, the city itself first`, () => {
    assert.equal(c.towns[0].name, c.city);
    assert.equal(c.towns.reduce((n, t) => n + t.artists, 0), c.artists);
  });

  test(`${c.city}: styles are app tags, sorted, each within the total`, () => {
    for (const s of c.styles) {
      assert.ok(APP_STYLES.has(s.name), `unknown style tag ${s.name}`);
      assert.ok(s.artists >= 1 && s.artists <= c.artists);
    }
    for (let i = 1; i < c.styles.length; i++) assert.ok(c.styles[i - 1].artists >= c.styles[i].artists);
    assert.equal(new Set(c.styles.map((s) => s.name)).size, c.styles.length);
  });

  test(`${c.city}: has its own words in lib/cities.ts`, () => {
    assert.ok(citiesTs.includes(`'${c.slug}': {`) || citiesTs.includes(`  ${c.slug}: {`), `no CITY_COPY for ${c.slug}`);
  });

  test(`${c.city}: linked artist pages and conventions exist`, () => {
    for (const slug of c.artistPages) {
      assert.ok(artistsTs.includes(`slug: '${slug}'`), `no artist page ${slug}`);
    }
    for (const name of c.conventions) {
      assert.ok(conventions.some((conv) => conv.name === name), `no convention named ${name}`);
    }
  });

  test(`${c.city}: its app link is counted under src=city_${c.slug}`, async () => {
    const src = `city_${c.slug}`;
    const logged = [];
    globalThis.fetch = async (url, init) => {
      logged.push({ url: String(url), body: JSON.parse(init.body) });
      return new Response(null, { status: 201 });
    };
    const res = await worker.fetch(
      new Request(`https://tatulogue.com/app?src=${src}`, {
        headers: {
          'user-agent':
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
        },
      }),
      { ASSETS: { fetch: async () => new Response('asset') }, IPHONE_WEB_FIRST: false /* store routing with the iPhone switch off; tests/worker.test.mjs checks it on */ },
    );
    assert.equal(res.status, 302);
    const visit = logged.find((l) => l.url.endsWith('/rest/v1/app_link_visits'));
    assert.ok(visit, 'visit logged');
    assert.equal(visit.body.src, src);
  });
}

test('the index page and city page files exist', () => {
  assert.ok(existsSync(new URL('../app/tattoo-artists/page.tsx', import.meta.url)));
  assert.ok(existsSync(new URL('../app/tattoo-artists/[city]/page.tsx', import.meta.url)));
});

// The home page has its own footer (app/HomeClient.tsx), apart from SiteFooter.
// Both must link the city index and the conventions page, so visitors and
// crawlers reach them from the busiest page.
test('home page footer links the city pages and the 2027 conventions page', () => {
  const home = readFileSync(new URL('../app/HomeClient.tsx', import.meta.url), 'utf8');
  const chrome = readFileSync(new URL('../components/site/SiteChrome.tsx', import.meta.url), 'utf8');
  const footer = home.slice(home.indexOf('<footer'), home.indexOf('</footer>'));
  assert.ok(footer.length > 0, 'HomeClient has a <footer>');
  const sharedFooter = chrome.slice(chrome.indexOf('<footer'), chrome.indexOf('</footer>'));
  for (const [href, label] of [['/tattoo-artists', 'Artists by city'], ['/tattoo-conventions-2027', 'Conventions 2027']]) {
    assert.ok(existsSync(new URL(`../app${href}/page.tsx`, import.meta.url)), `${href} page exists`);
    const link = new RegExp(`href="${href}"[^>]*>${label}<`);
    assert.match(footer, link, `home footer links ${href} as "${label}"`);
    assert.match(sharedFooter, link, `shared footer links ${href} as "${label}"`);
  }
});
