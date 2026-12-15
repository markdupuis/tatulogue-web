// Checks the blog banner (lib/blogBanner.js, shown by components/site/AppBar.tsx):
// where it shows, and that its taps are counted by the /app smart link under
// src=blog_banner. Run with `npm test` (Node 18+).
// Supabase is never called: global fetch is replaced by a recorder.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  BLOG_BANNER_SRC,
  BLOG_BANNER_SRC_ES,
  BLOG_BANNER_TEXT,
  PHONE_MAX_WIDTH,
  blogBannerHref,
  blogBannerLang,
  blogBannerSrc,
  blogBannerText,
  isBlogPostPath,
  isSpanishLang,
  showsBlogBanner,
  APP_CARD_GAP,
  APP_CARD_RIGHT,
  APP_CARD_TEXT,
  APP_CARD_WIDTH,
  appCardCampaign,
  appCardLayout,
  appCardQrLink,
  appCardSrc,
  appCardText,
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

test('a Spanish post gets the banner in Spanish, keyed off its lang, not its slug', () => {
  for (const lang of ['es', 'es-MX', 'ES-mx', ' es-419 ']) {
    assert.equal(isSpanishLang(lang), true, lang);
    assert.equal(blogBannerLang(lang), 'es', lang);
  }
  for (const lang of [undefined, null, '', 'en', 'en-US', 'est', 'pt-BR', 'eses']) {
    assert.equal(isSpanishLang(lang), false, String(lang));
    assert.equal(blogBannerLang(lang), 'en', String(lang));
  }
  // English posts (no lang) keep the banner exactly as it was.
  assert.deepEqual(blogBannerText(undefined), {
    label: 'Get the Tatulogue app',
    title: 'Find your artist',
    sub: 'free app',
    button: 'Get the app',
    dismiss: 'Dismiss',
  });
  assert.equal(blogBannerHref(), '/app?src=blog_banner');
  assert.equal(blogBannerHref(null), '/app?src=blog_banner');
  assert.equal(blogBannerSrc(), 'blog_banner');
  // Spanish posts: Spanish words, their own src, and the Mexican App Store.
  const es = blogBannerText('es-MX');
  assert.equal(es, BLOG_BANNER_TEXT.es);
  assert.equal(es.button, 'Descárgala');
  for (const key of Object.keys(BLOG_BANNER_TEXT.en)) {
    assert.ok(es[key] && es[key] !== BLOG_BANNER_TEXT.en[key], key);
  }
  assert.equal(BLOG_BANNER_SRC_ES, 'blog_banner_es');
  assert.match(BLOG_BANNER_SRC_ES, /^[A-Za-z0-9_-]{1,48}$/);
  assert.equal(blogBannerSrc('es-MX'), 'blog_banner_es');
  assert.equal(blogBannerHref('es-MX'), '/app?src=blog_banner_es&cc=mx');
});

test('every Spanish post in content/blog marks its article lang as Spanish', () => {
  const dir = new URL('../content/blog/', import.meta.url);
  const spanish = readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => readFileSync(new URL(f, dir), 'utf8').match(/^lang:\s*(.+)$/m)?.[1])
    .filter((lang) => lang && isSpanishLang(lang));
  assert.ok(spanish.length >= 2, 'the two Spanish posts carry lang: es-MX');
});

let logged;
const env = { ASSETS: { fetch: async () => new Response('asset') }, IPHONE_WEB_FIRST: false /* store routing with the iPhone switch off; tests/worker.test.mjs checks it on */ };
beforeEach(() => {
  logged = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
});
const visits = () => logged.filter((l) => l.url.endsWith('/rest/v1/app_link_visits')).map((l) => l.body);
const tap = (ua, lang) =>
  worker.fetch(new Request(`https://tatulogue.com${blogBannerHref(lang)}`, { headers: { 'user-agent': ua } }), env);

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

test('a Spanish banner tap is counted apart as blog_banner_es, and iPhones get the Mexican store', async () => {
  const ios = await tap(UA.iphone, 'es-MX');
  assert.equal(ios.status, 302);
  assert.match(ios.headers.get('location'), /^https:\/\/apps\.apple\.com\/mx\//);
  const android = await tap(UA.android, 'es-MX');
  assert.equal(android.status, 302);
  const loc = android.headers.get('location');
  assert.match(decodeURIComponent(new URL(loc).searchParams.get('referrer')), /utm_campaign=blog_banner_es/);
  assert.deepEqual(
    visits().map((v) => [v.link, v.src, v.platform]),
    [['app', 'blog_banner_es', 'ios'], ['app', 'blog_banner_es', 'android']],
  );
});

test('the app bar becomes the banner, and both yield to the post-end app block', () => {
  const bar = read('../components/site/AppBar.tsx');
  assert.match(bar, /showsBlogBanner\(\{ pathname, platform: p, viewportWidth: window\.innerWidth, lang \}\)/);
  // The banner's words, link and src follow the post's <article lang>.
  assert.match(bar, /document\.querySelector\('article\[lang\]'\)/);
  assert.match(bar, /href=\{blogBannerHref\(postLang\)\}/);
  assert.match(bar, /data-app-cta=\{bannerSrc\}/);
  assert.match(bar, /const bannerSrc = blogBannerSrc\(postLang\);/);
  assert.doesNotMatch(bar, />\s*Find your artist\s*</, 'banner words come from blogBannerText');
  // One dismissal key: dismissing the banner hides the bar too, and the reverse.
  assert.equal(bar.match(/localStorage\.setItem\(/g).length, 1);
  assert.match(bar, /const DISMISS_DAYS = \d+;/);
  const post = read('../components/site/PostPage.tsx');
  assert.match(post, /<article lang=\{post\.lang\} data-app-bar-avoid>/);
  assert.match(post, /<section data-app-bar-yield [^>]*>\s*<div[^>]*>\s*<div[^>]*>[\s\S]*?<AppCta/);
});

// The desktop QR card (the same app bar, on computers).

test('the desktop card reads in Spanish on a Spanish post, and stays as it was in English', () => {
  // English pages: the card's words, QR link, src and campaign are unchanged.
  assert.equal(appCardText(undefined), APP_CARD_TEXT.en);
  assert.equal(APP_CARD_TEXT.en.title, 'Get the app on your phone');
  assert.equal(APP_CARD_TEXT.en.sub, 'Point your camera at the code. Free on iPhone and Android.');
  assert.equal(APP_CARD_TEXT.en.web, 'Or join on the web');
  assert.equal(APP_CARD_TEXT.en.label, 'Get the Tatulogue app');
  assert.equal(APP_CARD_TEXT.en.qr, 'QR code: scan with your phone to get the Tatulogue app');
  assert.equal(appCardSrc(), 'app_bar');
  assert.equal(appCardCampaign('en'), 'sticky_app_bar');
  assert.equal(appCardQrLink('https://tatulogue.com/app'), 'https://tatulogue.com/app?src=app_bar');
  // Spanish posts: every word in Spanish, a src and campaign of their own.
  const es = appCardText('es-MX');
  assert.equal(es, APP_CARD_TEXT.es);
  for (const key of Object.keys(APP_CARD_TEXT.en)) {
    assert.ok(es[key] && es[key] !== APP_CARD_TEXT.en[key], key);
  }
  assert.equal(appCardSrc('es-MX'), 'app_bar_es');
  assert.match(appCardSrc('es'), /^[A-Za-z0-9_-]{1,48}$/);
  assert.equal(appCardCampaign('es-MX'), 'sticky_app_bar_es');
  assert.equal(appCardQrLink('https://tatulogue.com/app', 'es-MX'), 'https://tatulogue.com/app?src=app_bar_es&cc=mx');
});

test('a scan of the Spanish card is counted as app_bar_es, and iPhones get the Mexican store', async () => {
  const scan = (ua, lang) => worker.fetch(new Request(appCardQrLink('https://tatulogue.com/app', lang), { headers: { 'user-agent': ua } }), env);
  const ios = await scan(UA.iphone, 'es-MX');
  assert.match(ios.headers.get('location'), /^https:\/\/apps\.apple\.com\/mx\//);
  const android = await scan(UA.android, 'es-MX');
  assert.match(decodeURIComponent(new URL(android.headers.get('location')).searchParams.get('referrer')), /utm_campaign=app_bar_es/);
  const iosEn = await scan(UA.iphone);
  assert.match(iosEn.headers.get('location'), /^https:\/\/apps\.apple\.com\/us\//);
  assert.deepEqual(
    visits().map((v) => [v.src, v.platform]),
    [['app_bar_es', 'ios'], ['app_bar_es', 'android'], ['app_bar', 'ios']],
  );
});

test('the desktop card keeps clear of a post\'s text: full, narrow, or none', () => {
  const need = (w) => w + APP_CARD_RIGHT + APP_CARD_GAP;
  // Pages with no post keep the full card.
  assert.equal(appCardLayout({ viewportWidth: 1024, contentRight: null }), 'full');
  // A post's 720px text column, centred: (width + 720) / 2 is where it ends.
  const post = (w) => appCardLayout({ viewportWidth: w, contentRight: (w + 720) / 2 });
  assert.equal(post(1920), 'full');
  assert.equal(post(1280), 'compact');
  assert.equal(post(1440), 'compact');
  assert.equal(post(1024), 'none');
  // Exactly at the edges.
  assert.equal(appCardLayout({ viewportWidth: 1000, contentRight: 1000 - need(APP_CARD_WIDTH.full) }), 'full');
  assert.equal(appCardLayout({ viewportWidth: 1000, contentRight: 1000 - need(APP_CARD_WIDTH.full) + 1 }), 'compact');
  assert.equal(appCardLayout({ viewportWidth: 1000, contentRight: 1000 - need(APP_CARD_WIDTH.compact) }), 'compact');
  assert.equal(appCardLayout({ viewportWidth: 1000, contentRight: 1000 - need(APP_CARD_WIDTH.compact) + 1 }), 'none');
});

test('the desktop card takes its words, code and src from the post\'s lang', () => {
  const bar = read('../components/site/AppBar.tsx');
  assert.match(bar, /const words = appCardText\(postLang\);/);
  assert.match(bar, /const cardSrc = appCardSrc\(postLang\);/);
  assert.match(bar, /const qr = spanish \? qrSvgEs : qrSvg;/);
  assert.equal(bar.match(/data-app-cta=\{cardSrc\}/g).length, 2);
  assert.doesNotMatch(bar, />\s*Get the app on your phone\s*</, 'card words come from appCardText');
  assert.match(bar, /\[data-app-bar-avoid\] \.mx-auto/);
  // Its widths match the ones the layout is worked out with.
  assert.match(bar, new RegExp(`w-\\[${APP_CARD_WIDTH.full / 16}rem\\]`));
  assert.match(bar, new RegExp(`w-\\[${APP_CARD_WIDTH.compact / 16}rem\\]`));
  assert.match(bar, new RegExp(`bottom-5 right-5`));
  assert.equal(APP_CARD_RIGHT, 20);
  const layout = read('../app/layout.tsx');
  assert.match(layout, /<AppBar qrSvg=\{APP_BAR_QR\} qrSvgEs=\{APP_BAR_QR_ES\} \/>/);
});

test('the desktop card keeps clear of the text on the tool pages and the store, not only on posts', () => {
  const bar = read('../components/site/AppBar.tsx');
  assert.match(bar, /const AVOID_SELECTOR = '\[data-app-bar-avoid\] \.mx-auto, \.mx-auto\[data-app-bar-avoid\]';/);
  for (const page of ['tattoo-healing-timeline', 'tattoo-cost-calculator', 'tattoo-pain-chart']) {
    const src = read(`../app/${page}/page.tsx`);
    assert.match(src, /<section data-app-bar-avoid className="relative overflow-hidden/, page);
    assert.match(src, /<div data-app-bar-avoid className="max-w-5xl mx-auto/, page);
  }
  assert.match(read('../app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx'), /<article lang="es-MX" data-app-bar-avoid>/);
  assert.match(read('../app/donde-duele-mas-tatuarse/page.tsx'), /<article lang="es-MX" data-app-bar-avoid>/);
  assert.match(read('../app/store/StoreClient.tsx'), /<main data-app-bar-avoid className=/);
  // A tool page's columns (max-w-5xl, px-6) at common desktop widths.
  const right = (w) => (w + 1024) / 2 - 24;
  assert.equal(appCardLayout({ viewportWidth: 1280, contentRight: right(1280) }), 'none');
  assert.equal(appCardLayout({ viewportWidth: 1440, contentRight: right(1440) }), 'compact');
  assert.equal(appCardLayout({ viewportWidth: 1920, contentRight: right(1920) }), 'full');
});

test('the desktop card keeps clear of the text on the tattoo meanings index pages', () => {
  const en = read('../app/tattoo-meanings/page.tsx');
  assert.match(en, /<section data-app-bar-avoid className="relative overflow-hidden/);
  assert.match(en, /<div data-app-bar-avoid className="max-w-5xl mx-auto/);
  assert.match(read('../app/significado-de-los-tatuajes/page.tsx'), /<article lang="es-MX" data-app-bar-avoid>/);
});
