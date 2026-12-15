// The "For tattoo artists" pages: /for-tattoo-artists and the Spanish
// /app-para-tatuadores (lib/forArtists.js, components/site/ForArtists.tsx).
// They pair with hreflang, send app taps through /app under their own src
// (cc=mx on the Spanish page), are linked from the header, the footer, the
// home page and the posts, use only the site's own colours, and claim nothing
// the app does not do today.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { EN, ES, EN_PATH, ES_PATH, appHref, linkParts } from '../lib/forArtists.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const exists = (p) => existsSync(new URL(`../${p}`, import.meta.url));
const EN_PAGE = 'app/for-tattoo-artists/page.tsx';
const ES_PAGE = 'app/app-para-tatuadores/page.tsx';
const BODY = 'components/site/ForArtists.tsx';

// Same rule as srcParam in src/worker.js: anything else is logged as "direct".
const SAFE_TOKEN = /^[A-Za-z0-9_-]{1,48}$/;

test('each page lives at its path and names the other with hreflang', () => {
  assert.equal(EN_PATH, '/for-tattoo-artists');
  assert.equal(ES_PATH, '/app-para-tatuadores');
  const en = read(EN_PAGE);
  const es = read(ES_PAGE);
  assert.match(en, /canonical: URL/);
  assert.match(en, /languages: \{ 'en-US': URL, 'es-MX': ES_URL, 'x-default': URL \}/);
  assert.match(es, /canonical: URL/);
  assert.match(es, /languages: \{ 'en-US': EN_URL, 'es-MX': URL, 'x-default': EN_URL \}/);
  // Each also links the other in the text.
  assert.equal(EN.otherLang.href, ES_PATH);
  assert.equal(ES.otherLang.href, EN_PATH);
});

test('the Spanish page is served as Spanish for Mexico', () => {
  const es = read(ES_PAGE);
  assert.match(es, /locale: 'es_MX'/);
  assert.match(es, /<article lang="es-MX"/);
  assert.match(es, /<SiteHeader [^>]*appCc="mx" lang="es-MX"/);
  assert.match(es, /appStoreCountry="mx"/);
  assert.equal(ES.lang, 'es-MX');
  // The English page stays English: no lang or store country on its header.
  const en = read(EN_PAGE);
  assert.doesNotMatch(en, /locale: 'es_MX'/);
  assert.doesNotMatch(en, /<SiteHeader [^>]*(lang|appCc)=/);
});

test('app links go through /app under each page’s own src, cc=mx in Spanish', () => {
  assert.match(EN.src, SAFE_TOKEN);
  assert.match(ES.src, SAFE_TOKEN);
  assert.notEqual(EN.src, ES.src);
  assert.equal(appHref(EN), '/app?src=for_tattoo_artists');
  assert.equal(appHref(ES), '/app?src=es_para_tatuadores_mx&cc=mx');
  const body = read(BODY);
  // Hero buttons and the end block are all counted.
  assert.match(body, /href=\{app\} data-app-cta="for_artists_hero"/);
  assert.match(body, /href=\{web\} data-app-cta="for_artists_hero"/);
  assert.match(body, /placement="for_artists_end"/);
  assert.match(body, /src=\{copy\.src\}/);
  assert.match(body, /webAppUrl\(\{ medium: 'for_artists', campaign: copy\.src \}, copy\.src\)/);
  // No store link that skips the count.
  assert.doesNotMatch(body + read(EN_PAGE) + read(ES_PAGE), /apps\.apple\.com|play\.google\.com/);
});

test('both languages carry the same sections', () => {
  for (const key of ['get', 'steps', 'faq', 'read', 'lead']) {
    assert.equal(EN[key].length, ES[key].length, key);
  }
  assert.ok(EN.faq.length >= 5);
  assert.equal(EN.steps.length, 5);
});

const allText = (copy) =>
  JSON.stringify([
    copy.title, copy.description, copy.h1, copy.lead, copy.mexico ?? '', copy.get, copy.steps,
    copy.owned, copy.faq, copy.ctaHeading, copy.ctaBody,
  ]);

// What the owner's pitch says that the app does not do today (see
// lib/forArtists.js). If the app gains one, change the copy and this list.
const OVERCLAIMS = [
  [/in front of/i, 'the For You feed has no working location boost (posts carry no location)'],
  [/forums?\b|foros?\b/i, 'nobody can post in an artists-only topic today'],
  [/artists? only|solo (para )?artistas/i, 'the app editor leaves Artists Only topics out, so nobody can post in one'],
  [/travel mode[^.]*search|search[^.]*travel mode|modo viaje[^.]*b[uú]squeda/i, 'trips show on the profile only'],
  [/notif/i, 'trip notifications reach only past booking clients'],
  [/\bscan|detect|escane|detecta/i, 'the automatic AI check is not running live'],
  [/\bbook (a|your) (tattoo|appointment)|in-app booking|reserva en la app/i, 'booking is switched off'],
  [/internationally|worldwide|en todo el mundo/i, 'the app is in the US, Canada and Mexico only'],
];

test('the copy claims nothing the app does not do', () => {
  for (const copy of [EN, ES]) {
    // "Our goal ... everywhere" in the ownership paragraph is the owner's aim, not a feature.
    const text = allText({ ...copy, owned: [] });
    for (const [re, why] of OVERCLAIMS) assert.doesNotMatch(text, re, `${copy.lang}: ${why}`);
  }
});

test('both pages say what artist sign-up asks for', () => {
  assert.match(allText(EN), /bloodborne pathogen certificate/);
  assert.match(allText(EN), /government ID/);
  assert.match(allText(ES), /certificado de patógenos transmitidos por sangre/);
  assert.match(ES.mexico, /certificado de patógenos transmitidos por sangre/);
  assert.match(ES.mexico, /aficionado/);
});

test('every inline and reading link points at a page that exists', () => {
  const routeExists = (href) => {
    if (href.startsWith('/blog/')) return exists(`content/blog/${href.slice('/blog/'.length)}.md`);
    return exists(`app${href}/page.tsx`);
  };
  for (const copy of [EN, ES]) {
    for (const p of copy.owned) {
      for (const part of linkParts(p).filter((x) => x.href)) assert.ok(routeExists(part.href), part.href);
    }
    for (const r of copy.read) assert.ok(routeExists(r.href), r.href);
    assert.ok(routeExists(copy.otherLang.href));
  }
});

test('linkParts splits [text](/path) links out of a sentence', () => {
  assert.deepEqual(linkParts('see [this](/x) now'), [{ text: 'see ' }, { text: 'this', href: '/x' }, { text: ' now' }]);
  assert.deepEqual(linkParts('plain'), [{ text: 'plain' }]);
});

test('the pages are linked from the header, footer, home page, sitemap and posts', () => {
  const chrome = read('components/site/SiteChrome.tsx');
  assert.equal((chrome.match(/href="\/for-tattoo-artists"/g) ?? []).length, 2, 'header and footer');
  const home = read('app/HomeClient.tsx');
  assert.ok((home.match(/href="\/for-tattoo-artists"/g) ?? []).length >= 3, 'home header, card and footer');
  const sitemap = read('app/sitemap.ts');
  assert.match(sitemap, /path: '\/for-tattoo-artists'/);
  assert.match(sitemap, /path: '\/app-para-tatuadores'/);
  assert.match(read('app/llms.txt/route.ts'), /\/for-tattoo-artists/);
  for (const slug of ['artist-spotlight-series', 'instagram-failing-tattoo-artists', 'instagram-shadowban-tattoo-artists']) {
    assert.match(read(`content/blog/${slug}.md`), /\]\(\/for-tattoo-artists\)/, slug);
  }
  // Spanish readers are asked to pass the page on to their tattooer.
  for (const slug of ['cuidados-de-un-tatuaje-nuevo', 'significado-tatuaje-rosa', 'significado-tatuaje-dragon', 'significado-tatuaje-mariposa']) {
    assert.match(read(`content/blog/${slug}.md`), /pásale \[esta página para tatuadores\]\(\/app-para-tatuadores\)/, slug);
  }
  assert.match(read('app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx'), /href="\/app-para-tatuadores"/);
  assert.match(read('app/donde-duele-mas-tatuarse/page.tsx'), /href="\/app-para-tatuadores"/);
});

test('the page uses only colours the site already uses', () => {
  // Every hex colour in the page body must already appear in the site's own
  // header/footer, the artist pages or the Spanish healing page.
  const sources = [
    'components/site/SiteChrome.tsx',
    'app/artists/[slug]/page.tsx',
    'app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx',
    'components/site/AppCta.tsx',
  ]
    .map(read)
    .join('\n')
    .toLowerCase();
  const used = new Set((read(BODY).match(/#[0-9a-fA-F]{6}\b/g) ?? []).map((h) => h.toLowerCase()));
  assert.ok(used.size > 0);
  for (const hex of used) assert.ok(sources.includes(hex), `${hex} is not one of the site's colours`);
  // The hero picture is the home page's own "For artists" picture.
  assert.match(read(BODY), /src="\/images\/bg-artists\.jpg"/);
  assert.match(read('app/HomeClient.tsx'), /'\/images\/bg-artists\.jpg'/);
});
