// Tests for the App Store badge links (lib/appStoreLink.js): every badge and
// every App Store link written in a post goes through the /app smart link
// with its page's src, in a shape src/worker.js accepts, and the worker sends
// it on to the App Store on every device. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { srcTag, appStoreHref, tagAppStoreLinks, playStoreHref, tagPlayStoreLinks } from '../lib/appStoreLink.js';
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
      { ASSETS: { fetch: async () => new Response('asset') }, IPHONE_WEB_FIRST: false /* store routing with the iPhone switch off; tests/worker.test.mjs checks it on */ },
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

// Google Play badges: the same /app smart link with store=android.
const PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.tatulogue.app';

test('playStoreHref is the /app smart link with src and store=android', () => {
  assert.equal(playStoreHref('style_blackwork'), '/app?src=style_blackwork&store=android');
  assert.equal(playStoreHref('bar_blog_what-is-tatulogue'), '/app?src=bar_blog_what-is-tatulogue&store=android');
  assert.equal(playStoreHref('blog/what is?'), '/app?src=blog-what-is&store=android');
  assert.equal(playStoreHref(''), '/app?src=direct&store=android');
});

for (const [device, ua] of Object.entries(UA)) {
  test(`a Google Play badge on ${device}: counted under its page, then to Google Play`, async () => {
    const { res, rows } = await visit(playStoreHref('store_app_block'), ua);
    assert.equal(res.status, 302);
    const loc = new URL(res.headers.get('location'));
    assert.equal(`${loc.origin}${loc.pathname}?id=${loc.searchParams.get('id')}`, PLAY_STORE);
    // Play Console still sees the page: the referrer's campaign is the src.
    const referrer = new URLSearchParams(loc.searchParams.get('referrer'));
    assert.equal(referrer.get('utm_source'), 'tatulogue.com');
    assert.equal(referrer.get('utm_campaign'), 'store_app_block');
    assert.equal(referrer.get('affiliate_code'), null);
    const platform = device === 'iphone' ? 'ios' : device;
    assert.deepEqual(rows, [
      { link: 'app', code: null, src: 'store_app_block', platform, via: null, country: null, is_bot: false, store: 'android' },
    ]);
  });
}

test('tagPlayStoreLinks rewrites this app\'s Google Play links and nothing else', () => {
  const html = [
    '<a href="https://play.google.com/store/apps/details?id=com.tatulogue.app">Google Play</a>',
    '<a href="https://play.google.com/store/apps/details?id=com.tatulogue.app&#x26;referrer=utm_source%3Dtatulogue_blog%26utm_medium%3Dblog">Google Play</a>',
    '<a href="https://play.google.com/store/apps/details?id=com.tatulogue.app&amp;referrer=utm_source%3Dtatulogue.com" data-app-cta="post_inline">Android</a>',
    '<a href="https://play.google.com/store/apps/details?hl=es&amp;id=com.tatulogue.app">x</a>',
    '<a href="https://play.google.com/store/apps/details?id=com.tatulogue.app.other">other app</a>',
    '<a href="https://play.google.com/store/apps/details?id=com.example">other app</a>',
    '<a href="https://apps.apple.com/us/app/tatulogue/id6794140876">App Store</a>',
  ].join('\n');
  const out = tagPlayStoreLinks(html, 'blog_snake-tattoo-meaning').split('\n');
  const tagged = 'href="/app?src=blog_snake-tattoo-meaning&amp;store=android"';
  assert.equal(out[0], `<a ${tagged}>Google Play</a>`);
  assert.equal(out[1], `<a ${tagged}>Google Play</a>`);
  assert.equal(out[2], `<a ${tagged} data-app-cta="post_inline">Android</a>`);
  assert.equal(out[3], `<a ${tagged}>x</a>`);
  assert.equal(out[4], '<a href="https://play.google.com/store/apps/details?id=com.tatulogue.app.other">other app</a>');
  assert.equal(out[5], '<a href="https://play.google.com/store/apps/details?id=com.example">other app</a>');
  assert.equal(out[6], '<a href="https://apps.apple.com/us/app/tatulogue/id6794140876">App Store</a>');
});

test('every Google Play link written in a post is tagged once rendered', async () => {
  const { remark } = await import('remark');
  const { default: html } = await import('remark-html');
  const { default: matter } = await import('gray-matter');
  const { default: remarkGfm } = await import('remark-gfm');
  let seen = 0;
  for (const section of ['blog', 'changelog']) {
    const dir = new URL(`../content/${section}/`, import.meta.url);
    for (const file of readdirSync(dir)) {
      if (!/\.mdx?$/.test(file)) continue;
      const { content } = matter(readFileSync(new URL(file, dir), 'utf8'));
      if (!content.includes('play.google.com')) continue;
      const rendered = String(await remark().use(remarkGfm).use(html, { sanitize: false }).process(content));
      const src = srcTag(section, file.replace(/\.mdx?$/, ''));
      const out = tagPlayStoreLinks(rendered, src);
      assert.doesNotMatch(out, /href="https?:\/\/play\.google\.com\/store\/apps\/details\?[^"]*id=com\.tatulogue\.app/, `${section}/${file}`);
      assert.ok(out.includes(`href="/app?src=${src}&amp;store=android"`), `${section}/${file}`);
      seen++;
    }
  }
  assert.ok(seen >= 5, `expected posts with Play links, saw ${seen}`);
});

test('no page source hands a badge an uncounted Google Play link', () => {
  // The badges build Play links only through playStoreUrl(src) with the same
  // src as the App Store badge beside them; the plain URL is for structured data only.
  const files = [
    'components/site/AppCta.tsx',
    'components/site/AppBar.tsx',
    'app/HomeClient.tsx',
    'app/store/StoreClient.tsx',
  ];
  for (const f of files) {
    const s = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /GOOGLE_PLAY_URL|play\.google\.com\/store/, f);
    for (const [, arg] of s.matchAll(/playStoreUrl\(([^)]*)\)/g)) {
      assert.doesNotMatch(arg.trim(), /^(tag|cardTag|MODAL_TAG)$|storeAppTag/, `${f}: playStoreUrl takes a src, not a CtaTag`);
    }
  }
  const post = readFileSync(new URL('../components/site/PostPage.tsx', import.meta.url), 'utf8');
  assert.match(post, /tagPlayStoreLinks\(/);
});
