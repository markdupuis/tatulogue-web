// <html lang> on the Spanish pages: lib/htmlLang.mjs and scripts/set-html-lang.mjs.
//
// The last tests read the built site in out/. They need a fresh `npm run build`
// (which runs the script) and are skipped when out/ is the old committed copy,
// which has no Spanish pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { setHtmlLang, pageLang, htmlLangOf, localeToLang } from '../lib/htmlLang.mjs';
import { RESULT_SLUGS_ES } from '../lib/styleQuizEs.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'out');

const page = (lang, head = '') =>
  `<!DOCTYPE html><html lang="${lang}"><head><meta charSet="utf-8"/>${head}</head><body><p lang="en">x</p></body></html>`;

test('localeToLang turns an Open Graph locale into a language tag', () => {
  assert.equal(localeToLang('es_MX'), 'es-MX');
  assert.equal(localeToLang('es-mx'), 'es-MX');
  assert.equal(localeToLang('es'), 'es');
  assert.equal(localeToLang(''), undefined);
  assert.equal(localeToLang('es_MX"><script>'), undefined);
  assert.equal(localeToLang(undefined), undefined);
});

test('a page whose og:locale is es_MX gets <html lang="es-MX">', () => {
  const html = page('en', '<meta property="og:locale" content="es_MX"/>');
  const out = setHtmlLang(html);
  assert.equal(htmlLangOf(out), 'es-MX');
  // Only the <html> tag changes.
  assert.equal(out, html.replace('<html lang="en">', '<html lang="es-MX">'));
  // Running it again changes nothing.
  assert.equal(setHtmlLang(out), out);
});

test('the attribute order of the og:locale tag does not matter', () => {
  assert.equal(pageLang('<meta content="es_MX" property="og:locale"/>'), 'es-MX');
});

test('English pages keep lang="en"', () => {
  const none = page('en', '<meta property="og:type" content="article"/>');
  assert.equal(setHtmlLang(none), none);
  const enUs = page('en', '<meta property="og:locale" content="en_US"/>');
  assert.equal(setHtmlLang(enUs), enUs);
});

// Every page written in Spanish names its language for Open Graph, which is
// what the build reads, and tells the header, which keeps <html lang> during
// in-site navigation (components/site/HtmlLang.tsx).
test('each Spanish page in app/ sets openGraph.locale es_MX and the header lang', () => {
  const pages = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'page.tsx') pages.push(p);
    }
  };
  walk(join(ROOT, 'app'));
  const spanish = pages.filter((p) => /<article lang="es-MX"/.test(readFileSync(p, 'utf8')));
  assert.ok(spanish.length >= 3, 'the Spanish meanings index, healing timeline and pain chart');
  for (const p of spanish) {
    const src = readFileSync(p, 'utf8');
    assert.match(src, /locale:\s*'es_MX'/, p);
    assert.match(src, /<SiteHeader[^>]*lang="es-MX"/, p);
  }
});

// ---- The built site ------------------------------------------------------

function spanishPosts() {
  const dir = join(ROOT, 'content/blog');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .filter((f) => /^es\b/i.test(String(matter(readFileSync(join(dir, f), 'utf8')).data.lang ?? '')))
    .map((f) => `blog/${f.slice(0, -3)}`);
}

const SPANISH_PAGES = [
  'significado-de-los-tatuajes',
  'proceso-de-cicatrizacion-de-un-tatuaje',
  'donde-duele-mas-tatuarse',
  'app-para-tatuadores',
  'que-estilo-de-tatuaje-va-contigo',
  'calculadora-de-precio-de-tatuajes',
  ...RESULT_SLUGS_ES.map((slug) => `que-estilo-de-tatuaje-va-contigo/${slug}`),
  ...spanishPosts(),
];
const ENGLISH_PAGES = ['index', 'blog', 'store', 'tattoo-meanings', 'tattoo-healing-timeline', 'tattoo-pain-chart', 'for-tattoo-artists', 'blog/tattoo-aftercare-guide', 'blog/rose-tattoo-meaning'];

const built = existsSync(join(OUT, 'significado-de-los-tatuajes.html'));
const skip = built ? false : 'out/ has no fresh build: run npm run build first';
const read = (path) => readFileSync(join(OUT, `${path}.html`), 'utf8');

function allBuiltPages() {
  const files = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.html')) files.push(p);
    }
  };
  walk(OUT);
  return files;
}

test('built: every Spanish page declares lang="es-MX"', { skip }, () => {
  assert.ok(SPANISH_PAGES.length >= 7, SPANISH_PAGES.join(', '));
  for (const path of SPANISH_PAGES) {
    assert.equal(htmlLangOf(read(path)), 'es-MX', path);
  }
});

test('built: English pages still declare lang="en"', { skip }, () => {
  for (const path of ENGLISH_PAGES) {
    assert.equal(htmlLangOf(read(path)), 'en', path);
  }
});

test('built: no page outside the Spanish ones changed language', { skip }, () => {
  const spanish = new Set(SPANISH_PAGES.map((p) => join(OUT, `${p}.html`)));
  for (const file of allBuiltPages()) {
    const lang = htmlLangOf(readFileSync(file, 'utf8'));
    if (lang === undefined) continue; // not a page of the site's own layout
    assert.equal(lang, spanish.has(file) ? 'es-MX' : 'en', file);
  }
});

// hreflang: each English/Spanish pair names each other, both ways, and each
// alternate's language matches the language the page it points to declares.
test('built: hreflang pairs point both ways and match the pages’ languages', { skip }, () => {
  const alternatesOf = (html) =>
    Object.fromEntries(
      [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"\/>/g)].map((m) => [m[1], m[2]]),
    );
  const pathOf = (url) => {
    const p = new URL(url).pathname.replace(/^\/|\/$/g, '');
    return p === '' ? 'index' : p;
  };
  let pairs = 0;
  for (const file of allBuiltPages()) {
    const alts = alternatesOf(readFileSync(file, 'utf8'));
    if (!alts['es-MX']) continue;
    pairs++;
    for (const [hreflang, url] of Object.entries(alts)) {
      const target = read(pathOf(url));
      assert.deepEqual(alternatesOf(target), alts, `${file}: ${url} names the same alternates back`);
      if (hreflang === 'x-default') continue;
      assert.equal(htmlLangOf(target).split('-')[0], hreflang.split('-')[0], `${url} declares ${hreflang}`);
    }
  }
  // Meanings index, healing timeline, pain chart, three symbol guides: both sides each.
  assert.ok(pairs >= 12, `${pairs} pages with hreflang`);
});
