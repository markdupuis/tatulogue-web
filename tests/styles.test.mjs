// Tests for the style pages' data (content/styles/styles.json, used by
// /tattoo-styles and /tattoo-styles/[style]): every page clears the rule the
// JSON states, its numbers agree with the full list, and its tagged app link
// reaches the /app smart link with its src intact, so app_link_visits counts
// it by style. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import worker from '../src/worker.js';

const data = JSON.parse(readFileSync(new URL('../content/styles/styles.json', import.meta.url), 'utf8'));
const cities = JSON.parse(readFileSync(new URL('../content/cities/cities.json', import.meta.url), 'utf8'));
const stylesTs = readFileSync(new URL('../lib/styles.ts', import.meta.url), 'utf8');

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

test('the tag count matches the app', () => {
  assert.equal(data.totals.style_tags_in_app, APP_STYLES.size);
});

test('same verified total as the city pages when counted on the same day', () => {
  if (cities.counted_on === data.counted_on) {
    assert.equal(data.totals.verified_artists, cities.totals.verified_artists);
  }
});

test('all_styles: app tags, unique, sorted, within the total', () => {
  const names = data.all_styles.map((s) => s.name);
  assert.equal(new Set(names).size, names.length);
  for (const s of data.all_styles) {
    assert.ok(APP_STYLES.has(s.name), `unknown style tag ${s.name}`);
    assert.ok(s.artists >= 1 && s.artists <= data.totals.verified_artists);
  }
  for (let i = 1; i < data.all_styles.length; i++) {
    assert.ok(data.all_styles[i - 1].artists >= data.all_styles[i].artists);
  }
});

test('every style that clears the rule has a page, and no other does', () => {
  const clear = data.all_styles.filter((s) => s.artists >= data.threshold).map((s) => s.name).sort();
  const pages = data.styles.map((s) => s.name).sort();
  assert.deepEqual(pages, clear);
  assert.ok(data.rule.includes(`at least ${data.threshold} `), 'rule text states the threshold');
});

test('slugs are unique and URL-safe', () => {
  const slugs = data.styles.map((s) => s.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

for (const s of data.styles) {
  test(`${s.name}: numbers agree with the full list and add up`, () => {
    const listed = data.all_styles.find((a) => a.name === s.name);
    assert.ok(listed, 'in all_styles');
    assert.equal(listed.artists, s.artists);
    assert.ok(s.artistsWithWork >= 3 && s.artistsWithWork <= s.artists);
    assert.ok(s.posts >= s.artistsWithWork);
    assert.ok(s.walkIns >= 0 && s.walkIns <= s.artists);
    assert.ok(s.regions >= 1 && s.regions <= s.artists);
    assert.ok(s.topRegions.reduce((n, r) => n + r.artists, 0) <= s.artists);
    for (const r of s.topRegions) assert.ok(r.artists >= 3);
    for (const t of s.alsoTag) {
      assert.ok(APP_STYLES.has(t.name) && t.name !== s.name);
      assert.ok(t.artists <= s.artists);
    }
  });

  test(`${s.name}: has its own words in lib/styles.ts, and its lead's count is current`, () => {
    const start = stylesTs.indexOf(`'${s.slug}': {`) >= 0 ? stylesTs.indexOf(`'${s.slug}': {`) : stylesTs.indexOf(`  ${s.slug}: {`);
    assert.ok(start >= 0, `no STYLE_COPY for ${s.slug}`);
    const lead = stylesTs.slice(start).match(/lead:\s*\n?\s*'([^']*)'/)?.[1] ?? '';
    assert.ok(lead.includes(String(s.artists)), `lead for ${s.slug} doesn't say ${s.artists}`);
    assert.ok(lead.includes(String(data.totals.verified_artists)), `lead for ${s.slug} doesn't say ${data.totals.verified_artists}`);
  });

  test(`${s.name}: its app link is counted under src=style_${s.slug}`, async () => {
    const src = `style_${s.slug}`;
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

test('the index page and style page files exist', () => {
  assert.ok(existsSync(new URL('../app/tattoo-styles/page.tsx', import.meta.url)));
  assert.ok(existsSync(new URL('../app/tattoo-styles/[style]/page.tsx', import.meta.url)));
});

test('both footers and the city index link the style pages', () => {
  const home = readFileSync(new URL('../app/HomeClient.tsx', import.meta.url), 'utf8');
  const chrome = readFileSync(new URL('../components/site/SiteChrome.tsx', import.meta.url), 'utf8');
  const cityIndex = readFileSync(new URL('../app/tattoo-artists/page.tsx', import.meta.url), 'utf8');
  const link = /href="\/tattoo-styles"[^>]*>Artists by style</;
  assert.match(home.slice(home.indexOf('<footer'), home.indexOf('</footer>')), link);
  assert.match(chrome.slice(chrome.indexOf('<footer'), chrome.indexOf('</footer>')), link);
  assert.match(cityIndex, /href="\/tattoo-styles"/);
});
