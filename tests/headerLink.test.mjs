// Tests for the site header's "Get the app" link (lib/headerLink.js, used by
// SiteHeader in components/site/SiteChrome.tsx): Spanish pages send iPhones to
// the Mexican App Store (cc=mx), English pages keep the link as it was.
// Run with `npm test` (Node 18+).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import worker from '../src/worker.js';
import { headerAppHref, headerButtonText, headerStoreCountry } from '../lib/headerLink.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';

test('a Spanish page gets the Mexican store setting, an English one none', () => {
  for (const lang of ['es', 'es-MX', 'ES-mx', ' es-MX ']) assert.equal(headerStoreCountry(lang), 'mx', lang);
  for (const lang of ['en', 'en-US', 'est', '', null, undefined]) assert.equal(headerStoreCountry(lang), undefined, String(lang));
});

test('the header link carries cc=mx on Spanish pages and is unchanged on English ones', () => {
  assert.equal(headerAppHref('header', headerStoreCountry('es-MX')), '/app?src=header&cc=mx');
  assert.equal(headerAppHref('es_significado_tatuajes_mx', headerStoreCountry('es-MX')), '/app?src=es_significado_tatuajes_mx&cc=mx');
  // English: exactly the link the header had before.
  assert.equal(headerAppHref('header', headerStoreCountry('en')), '/app?src=header');
  assert.equal(headerAppHref(undefined, headerStoreCountry(undefined)), '/app?src=header');
  assert.equal(headerAppHref('tattoo_meanings'), '/app?src=tattoo_meanings');
});

test('SiteHeader picks the country from the page lang, and an explicit appCc wins', () => {
  const chrome = read('components/site/SiteChrome.tsx');
  assert.match(chrome, /const cc = appCc \?\? headerStoreCountry\(lang\);/);
  assert.match(chrome, /<HeaderJoinButton source=\{source\} webHref=\{webHref\} appCc=\{cc\} lang=\{lang\} \/>/);
  assert.match(chrome, /const appHref = headerAppHref\(source, appCc\);/);
});

test('the Spanish pages give their header a Spanish lang or the Mexican store', () => {
  assert.match(read('components/site/PostPage.tsx'), /<SiteHeader [^>]*lang=\{post\.lang\}/);
  assert.match(read('app/significado-de-los-tatuajes/page.tsx'), /<SiteHeader [^>]*lang="es-MX"/);
  assert.match(read('app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx'), /<SiteHeader [^>]*appCc="mx"/);
  assert.match(read('app/donde-duele-mas-tatuarse/page.tsx'), /<SiteHeader [^>]*appCc="mx" lang="es-MX"/);
  assert.match(read('app/calculadora-de-precio-de-tatuajes/page.tsx'), /<SiteHeader [^>]*appCc="mx" lang="es-MX"/);
});

test('no English page passes a lang or store country to its header', () => {
  const spanish = new Set([
    'app/significado-de-los-tatuajes/page.tsx',
    'app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx',
    'app/donde-duele-mas-tatuarse/page.tsx',
    'app/app-para-tatuadores/page.tsx',
    'app/que-estilo-de-tatuaje-va-contigo/page.tsx',
    'app/que-estilo-de-tatuaje-va-contigo/[estilo]/page.tsx',
    'app/calculadora-de-precio-de-tatuajes/page.tsx',
  ]);
  const walk = (dir) =>
    readdirSync(new URL(`../${dir}`, import.meta.url)).flatMap((f) => {
      const p = `${dir}/${f}`;
      return statSync(new URL(`../${p}`, import.meta.url)).isDirectory() ? walk(p) : p.endsWith('.tsx') ? [p] : [];
    });
  const pages = walk('app').filter((p) => !spanish.has(p));
  assert.ok(pages.length > 10);
  for (const p of pages) {
    for (const tag of read(p).match(/<(SiteHeader|HeaderJoinButton)\b[^>]*>/g) ?? []) {
      assert.doesNotMatch(tag, /\b(lang|appCc)=/, `${p}: ${tag}`);
    }
  }
});

test('the header button reads in Spanish on Spanish pages, phones and computers alike', () => {
  for (const lang of ['es', 'es-MX', 'ES-mx', ' es-MX ']) {
    assert.deepEqual(headerButtonText(lang), { app: 'Descarga la app', web: 'Únete gratis' }, lang);
  }
  // English pages keep exactly the words they had.
  for (const lang of ['en', 'en-US', 'est', '', null, undefined]) {
    assert.deepEqual(headerButtonText(lang), { app: 'Get the app', web: 'Join free' }, String(lang));
  }
});

test('SiteHeader hands its lang to the button, and the button prints the words for it', () => {
  const chrome = read('components/site/SiteChrome.tsx');
  assert.match(chrome, /<HeaderJoinButton source=\{source\} webHref=\{webHref\} appCc=\{cc\} lang=\{lang\} \/>/);
  assert.match(chrome, /const words = headerButtonText\(lang\);/);
  // Both the phone and the computer button take their words from that, none is typed in.
  const button = chrome.slice(chrome.indexOf('export function HeaderJoinButton'), chrome.indexOf('export function SiteFooter'));
  assert.match(button, /\{words\.app\}/);
  assert.match(button, /\{words\.web\}/);
  assert.doesNotMatch(button, />\s*(Get the app|Join free)\s*</);
});

test('every Spanish page gives its header a Spanish lang, so its button reads in Spanish', () => {
  for (const p of [
    'app/significado-de-los-tatuajes/page.tsx',
    'app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx',
    'app/donde-duele-mas-tatuarse/page.tsx',
    'app/app-para-tatuadores/page.tsx',
    'app/que-estilo-de-tatuaje-va-contigo/page.tsx',
    'app/que-estilo-de-tatuaje-va-contigo/[estilo]/page.tsx',
  ]) {
    assert.match(read(p), /<SiteHeader [^>]*lang="es-MX"/, p);
  }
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

test('an iPhone tapping the Spanish header lands on the Mexican App Store, the English one on the US page', async () => {
  const tap = (lang) =>
    worker.fetch(new Request(`https://tatulogue.com${headerAppHref('header', headerStoreCountry(lang))}`, { headers: { 'user-agent': IPHONE } }), env);
  const es = await tap('es-MX');
  assert.equal(es.status, 302);
  assert.match(es.headers.get('location'), /^https:\/\/apps\.apple\.com\/mx\//);
  const en = await tap('en');
  assert.equal(en.status, 302);
  assert.match(en.headers.get('location'), /^https:\/\/apps\.apple\.com\/us\//);
});
