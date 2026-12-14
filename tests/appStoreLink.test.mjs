// Tests for the App Store badge links (lib/appStoreLink.js): every badge and
// every App Store link written in a post goes through the /app smart link
// with its page's src, in a shape src/worker.js accepts, and the worker sends
// it on to the App Store on every device. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { srcTag, appStoreHref, tagAppStoreLinks } from '../lib/appStoreLink.js';
import worker from '../src/worker.js';

const SAFE_TOKEN = /^[A-Za-z0-9_-]{1,48}$/;
const APP_STORE = 'https://apps.apple.com/us/app/tatulogue/id6794140876';
const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
  desktop: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
};

test('srcTag joins parts with "_" and stays inside the worker\'s rule', () => {
  assert.equal(srcTag('blog', 'snake-tattoo-meaning'), 'blog_snake-tattoo-meaning');
  assert.equal(srcTag('bar', 'tattoo-styles_blackwork'), 'bar_tattoo-styles_blackwork');
  assert.equal(srcTag('style_blackwork'), 'style_blackwork');
  assert.equal(srcTag('bar', 'blog/what is?'), 'bar_blog-what-is');
  const long = srcTag('changelog', 'a'.repeat(60));
  assert.equal(long.length, 48);
  assert.match(long, SAFE_TOKEN);
  assert.equal(srcTag('', undefined), 'direct');
  assert.equal(srcTag('blog', 'x'.repeat(42) + '-tail'), `blog_${'x'.repeat(42)}`);
});

test('every blog and changelog post gets a src the worker accepts', () => {
  for (const section of ['blog', 'changelog']) {
    for (const file of readdirSync(new URL(`../content/${section}/`, import.meta.url))) {
      if (!/\.mdx?$/.test(file)) continue;
      const tag = srcTag(section, file.replace(/\.mdx?$/, ''));
      assert.match(tag, SAFE_TOKEN, `${section}/${file}`);
      assert.ok(tag.startsWith(`${section}_`));
    }
  }
});

test('appStoreHref is the /app smart link with src and store=ios', () => {
  assert.equal(appStoreHref('style_blackwork'), '/app?src=style_blackwork&store=ios');
  assert.equal(appStoreHref('blog_cuidados-de-un-tatuaje-nuevo', 'mx'), '/app?src=blog_cuidados-de-un-tatuaje-nuevo&store=ios&cc=mx');
  assert.equal(appStoreHref('home_modal', 'MX'), '/app?src=home_modal&store=ios&cc=mx');
  assert.equal(appStoreHref('home_modal', 'mex'), '/app?src=home_modal&store=ios');
});

test('tagAppStoreLinks rewrites this app\'s App Store links and nothing else', () => {
  const html = [
    '<a href="https://apps.apple.com/us/app/tatulogue/id6794140876">App Store</a>',
    '<a href="https://apps.apple.com/us/app/tatulogue/id6794140876?utm_source=tatulogue_blog&amp;utm_medium=blog" data-app-cta="post_inline">iPhone</a>',
    '<a href="https://apps.apple.com/mx/app/tatulogue/id6794140876?utm_source=x">App Store</a>',
    '<a href="https://apps.apple.com/app/id6794140876">x</a>',
    '<a href="https://apps.apple.com/us/app/id1490817384">other app</a>',
    '<a href="https://play.google.com/store/apps/details?id=com.tatulogue.app">Play</a>',
  ].join('\n');
  const out = tagAppStoreLinks(html, 'blog_snake-tattoo-meaning').split('\n');
  assert.equal(out[0], '<a href="/app?src=blog_snake-tattoo-meaning&amp;store=ios">App Store</a>');
  assert.equal(out[1], '<a href="/app?src=blog_snake-tattoo-meaning&amp;store=ios" data-app-cta="post_inline">iPhone</a>');
  assert.equal(out[2], '<a href="/app?src=blog_snake-tattoo-meaning&amp;store=ios&amp;cc=mx">App Store</a>');
  assert.equal(out[3], '<a href="/app?src=blog_snake-tattoo-meaning&amp;store=ios">x</a>');
  assert.equal(out[4], '<a href="https://apps.apple.com/us/app/id1490817384">other app</a>');
  assert.equal(out[5], '<a href="https://play.google.com/store/apps/details?id=com.tatulogue.app">Play</a>');
});

// The worker side: a badge's link, as a browser sends it.
const origFetch = globalThis.fetch;
async function visit(path, ua) {
  const rows = [];
  globalThis.fetch = async (_url, init) => {
    rows.push(JSON.parse(init.body));
    return new Response(null, { status: 201 });
  };
  try {
    const res = await worker.fetch(
      new Request(`https://tatulogue.com${path}`, { headers: { 'user-agent': ua } }),
      { ASSETS: { fetch: async () => new Response('asset') } },
    );
    return { res, rows };
  } finally {
    globalThis.fetch = origFetch;
  }
}

for (const [device, ua] of Object.entries(UA)) {
  test(`an App Store badge on ${device}: counted under its page, then straight to the App Store`, async () => {
    const { res, rows } = await visit(appStoreHref('style_blackwork'), ua);
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), APP_STORE);
    const platform = device === 'iphone' ? 'ios' : device;
    assert.deepEqual(rows, [
      // store: 'ios' tells a badge tap on a computer apart from a visit that ends on the QR page.
      { link: 'app', code: null, src: 'style_blackwork', platform, via: null, country: null, is_bot: false, store: 'ios' },
    ]);
  });
}

test('a post\'s own App Store country is kept', async () => {
  const href = tagAppStoreLinks(
    '<a href="https://apps.apple.com/mx/app/tatulogue/id6794140876?utm_source=tatulogue_blog">x</a>',
    'blog_cuidados-de-un-tatuaje-nuevo',
  ).match(/href="([^"]+)"/)[1].replace(/&amp;/g, '&');
  const { res, rows } = await visit(href, UA.desktop);
  assert.equal(res.headers.get('location'), 'https://apps.apple.com/mx/app/tatulogue/id6794140876');
  assert.equal(rows[0].src, 'blog_cuidados-de-un-tatuaje-nuevo');
});

test('a bad country falls back to the US page', async () => {
  const { res } = await visit('/app?src=x&store=ios&cc=../evil', UA.iphone);
  assert.equal(res.headers.get('location'), APP_STORE);
});

test('without store=ios the smart link is unchanged on Android and desktop', async () => {
  const android = await visit('/app?src=style_blackwork', UA.android);
  assert.ok(android.res.headers.get('location').startsWith('https://play.google.com/'));
  const desktop = await visit('/app?src=style_blackwork', UA.desktop);
  assert.equal(desktop.res.status, 200);
});

test('no page source hands a badge an untagged App Store link', () => {
  // AppCta, AppBar, the home modal and the store page build App Store links
  // only through appStoreUrl(src); the plain URL is for structured data only.
  const files = [
    'components/site/AppCta.tsx',
    'components/site/AppBar.tsx',
    'app/HomeClient.tsx',
    'app/store/StoreClient.tsx',
  ];
  for (const f of files) {
    const s = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /APP_STORE_URL/, f);
    assert.doesNotMatch(s, /appStoreUrl\(\s*\)/, f);
  }
});
