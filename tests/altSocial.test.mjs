// The "Alternative social media" page (/alternative-social-media): it is linked
// from the home page, footer, sitemap and llms.txt, its app links are counted
// under its own src, its links go somewhere, every app names its sources, and
// it is plain about what TATULOGUE is. City pages show profile pictures only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as copy from '../lib/altSocial.js';
import { linkParts } from '../lib/forArtists.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const exists = (p) => existsSync(new URL(`../${p}`, import.meta.url));
const page = read('app/alternative-social-media/page.tsx');
const text = JSON.stringify(copy);

test('the page is linked from the home page, footer, sitemap and llms.txt', () => {
  assert.equal(copy.PATH, '/alternative-social-media');
  const home = read('app/HomeClient.tsx');
  assert.equal((home.match(/href="\/alternative-social-media"/g) ?? []).length, 2, 'home text and footer');
  assert.match(read('components/site/SiteChrome.tsx'), /href="\/alternative-social-media"/);
  assert.match(read('app/sitemap.ts'), /path: '\/alternative-social-media'/);
  assert.match(read('app/llms.txt/route.ts'), /\/alternative-social-media`/);
  assert.match(page, /alternates: \{ canonical: URL \}/);
});

test('app links are counted under the page’s own src', () => {
  assert.match(copy.SRC, /^[A-Za-z0-9_-]{1,48}$/);
  assert.match(page, /smartLinkUrl\(SRC\)/);
  assert.doesNotMatch(page, /apps\.apple\.com|play\.google\.com/);
});

test('every app names its sources, and every site link exists', () => {
  const links = copy.READ.map((r) => r.href);
  for (const a of copy.APPS) {
    assert.ok(a.sources.length > 0, a.name);
    links.push(...a.sources.map((s) => s.href));
  }
  for (const p of [...copy.WHY, ...copy.OURS]) links.push(...linkParts(p).filter((x) => x.href).map((x) => x.href));
  for (const href of links) {
    if (href.startsWith('https://')) continue;
    const file = href.startsWith('/blog/') ? `content${href}.md` : `app${href}/page.tsx`;
    assert.ok(exists(file), href);
  }
});

test('the page is plain about TATULOGUE: an LLC with investors and ads', () => {
  const us = copy.APPS.find((a) => a.name === 'TATULOGUE');
  assert.match(us.owner, /LLC/);
  assert.match(us.owner, /investors/);
  assert.match(us.money, /shows some ads/);
  assert.doesNotMatch(text, /no investors|ad-free|no corporation|the first alternative/i);
  assert.doesNotMatch(text, /Tatulogue/);
  assert.ok(copy.DESCRIPTION.length <= 160, String(copy.DESCRIPTION.length));
});

test('city pages show profile pictures, never tattoo photos', () => {
  const city = read('app/tattoo-artists/[city]/page.tsx');
  assert.match(city, /avatar=\{a\.avatar\}/);
  assert.doesNotMatch(city, /\.work\b/);
});
