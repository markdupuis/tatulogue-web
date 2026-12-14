// Checks the blog banner (lib/blogBanner.js, shown by components/site/AppBar.tsx):
// where it shows, and that its taps are counted by the /app smart link under
// src=blog_banner. Run with `npm test` (Node 18+).
// Supabase is never called: global fetch is replaced by a recorder.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  BLOG_BANNER_SRC,
  PHONE_MAX_WIDTH,
  blogBannerHref,
  isBlogPostPath,
  showsBlogBanner,
} from '../lib/blogBanner.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
};

test('only a single blog post counts as a blog post page', () => {
  for (const path of ['/blog/snake-tattoo-meaning', '/blog/snake-tattoo-meaning/', '/blog/cuidados-de-un-tatuaje-nuevo']) {
    assert.equal(isBlogPostPath(path), true, path);
  }
  for (const path of ['/', '/blog', '/blog/', '/changelog/v2', '/tattoo-styles/blackwork', '/store', '/blog/a/b', '', null, undefined]) {
    assert.equal(isBlogPostPath(path), false, String(path));
  }
});

test('the banner shows on blog posts on phones only', () => {
  const post = '/blog/snake-tattoo-meaning';
  assert.equal(showsBlogBanner({ pathname: post, platform: 'ios', viewportWidth: 390 }), true);
  assert.equal(showsBlogBanner({ pathname: post, platform: 'android', viewportWidth: 412 }), true);
  assert.equal(showsBlogBanner({ pathname: post, platform: 'android', viewportWidth: 712 }), false); // Galaxy Tab S4, portrait
  assert.equal(showsBlogBanner({ pathname: post, platform: 'android', viewportWidth: PHONE_MAX_WIDTH }), true);
  // Tablets and desktops keep the usual app bar.
  assert.equal(showsBlogBanner({ pathname: post, platform: 'ios', viewportWidth: 820 }), false);
  assert.equal(showsBlogBanner({ pathname: post, platform: 'android', viewportWidth: PHONE_MAX_WIDTH + 1 }), false);
  assert.equal(showsBlogBanner({ pathname: post, platform: 'desktop', viewportWidth: 390 }), false);
  // Other pages keep the usual app bar.
  assert.equal(showsBlogBanner({ pathname: '/', platform: 'ios', viewportWidth: 390 }), false);
  assert.equal(showsBlogBanner({ pathname: '/blog', platform: 'android', viewportWidth: 390 }), false);
});

test('the banner links to the /app smart link tagged src=blog_banner', () => {
  assert.equal(BLOG_BANNER_SRC, 'blog_banner');
  assert.equal(blogBannerHref(), '/app?src=blog_banner');
  // The worker counts anything outside its SAFE_TOKEN as "direct".
  assert.match(BLOG_BANNER_SRC, /^[A-Za-z0-9_-]{1,48}$/);
});

let logged;
const env = { ASSETS: { fetch: async () => new Response('asset') } };
beforeEach(() => {
  logged = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
});
const visits = () => logged.filter((l) => l.url.endsWith('/rest/v1/app_link_visits')).map((l) => l.body);
const tap = (ua) =>
  worker.fetch(new Request(`https://tatulogue.com${blogBannerHref()}`, { headers: { 'user-agent': ua } }), env);

test('a banner tap is counted as blog_banner and sent to the right store', async () => {
  const ios = await tap(UA.iphone);
  assert.equal(ios.status, 302);
  assert.match(ios.headers.get('location'), /^https:\/\/apps\.apple\.com\//);
  const android = await tap(UA.android);
  assert.equal(android.status, 302);
  const loc = android.headers.get('location');
  assert.ok(loc.startsWith('https://play.google.com/store/apps/details?id=com.tatulogue.app&referrer='));
  assert.match(decodeURIComponent(new URL(loc).searchParams.get('referrer')), /utm_campaign=blog_banner/);
  assert.deepEqual(
    visits().map((v) => [v.link, v.src, v.platform]),
    [['app', 'blog_banner', 'ios'], ['app', 'blog_banner', 'android']],
  );
});

test('the app bar becomes the banner, and both yield to the post-end app block', () => {
  const bar = read('../components/site/AppBar.tsx');
  assert.match(bar, /showsBlogBanner\(\{ pathname, platform: p, viewportWidth: window\.innerWidth \}\)/);
  assert.match(bar, /href=\{blogBannerHref\(\)\}/);
  assert.match(bar, /data-app-cta=\{BLOG_BANNER_SRC\}/);
  // One dismissal key: dismissing the banner hides the bar too, and the reverse.
  assert.equal(bar.match(/localStorage\.setItem\(/g).length, 1);
  assert.match(bar, /const DISMISS_DAYS = \d+;/);
  const post = read('../components/site/PostPage.tsx');
  assert.match(post, /<section data-app-bar-yield [^>]*>\s*<div[^>]*>\s*<div[^>]*>[\s\S]*?<AppCta/);
});
