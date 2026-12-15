// Tests for the Spanish (Mexico) tattoo cost calculator (lib/costEstimatorEs.js,
// shown at /calculadora-de-precio-de-tatuajes): its peso ranges are exactly the
// English calculator's México mode; every Spanish label covers every choice and
// the styles use the app's own Spanish names; every studio, rate and deposit
// figure names a linked source; the FAQ on the page and in its JSON-LD come
// from one list; the page is Spanish, canonical and paired with the English
// calculator by hreflang; the Spanish pages link it; and its app links reach
// the /app smart link with their own src and the Mexican App Store.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { DETAILS, MEXICO, PLACEMENTS, SIZES, SOURCES, STYLES, estimate } from '../lib/costEstimator.js';
import {
  ANTICIPOS,
  APP_HREF_ES,
  COST_EN_URL,
  COST_ES_PATH,
  COST_ES_SRC,
  COST_ES_URL,
  DETAILS_ES,
  ESTUDIOS,
  FLOOR_ES,
  FUENTES,
  MX_READ_ON,
  PLACEMENTS_ES,
  PRENSA,
  SIZES_ES,
  STYLES_ES,
  TARIFAS,
  costFaqEs,
  estimar,
  pesos,
  rango,
  readOnWords,
} from '../lib/costEstimatorEs.js';
import { showsBlogBanner } from '../lib/blogBanner.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = read('app/calculadora-de-precio-de-tatuajes/page.tsx');
const client = read('app/calculadora-de-precio-de-tatuajes/CalculadoraDePrecio.tsx');

test('the same peso range as the English calculator in México mode, for every choice', () => {
  for (const s of SIZES)
    for (const p of PLACEMENTS)
      for (const d of DETAILS)
        for (const colour of [false, true]) {
          const es = estimar({ size: s.id, placement: p.id, detail: d.id, colour });
          const en = estimate({ size: s.id, placement: p.id, detail: d.id, colour, region: 'mx' });
          assert.deepEqual([es.low, es.high, es.currency], [en.low, en.high, 'MXN']);
        }
  // The page computes with estimar() alone, never a figure of its own.
  assert.match(client, /estimar\(\{ size, placement, detail, colour \}\)/);
  assert.doesNotMatch(client, /region: 'us'/);
});

test('every choice has Spanish words, and styles use the app\'s own Spanish names', () => {
  assert.deepEqual(SIZES_ES.map(s => s.id), SIZES.map(s => s.id));
  for (const s of SIZES_ES) for (const k of ['label', 'cm', 'examples']) assert.ok(s[k], `${s.id}.${k}`);
  assert.deepEqual(PLACEMENTS_ES.map(p => p.id), PLACEMENTS.map(p => p.id));
  for (const p of PLACEMENTS_ES) assert.ok(p.label, p.id);
  assert.deepEqual(DETAILS_ES.map(d => d.id), DETAILS.map(d => d.id));
  assert.deepEqual(STYLES_ES.map(s => [s.id, s.detail]), STYLES.map(s => [s.id, s.detail]));
  // Tat-logue lib/l10n/app_es.arb, tattooStyle* (read 2026-12-15).
  const app = {
    'fine-line': 'Línea fina',
    traditional: 'Tradicional (Old School)',
    'neo-traditional': 'Neotradicional',
    blackwork: 'Blackwork',
    'black-grey': 'Negro y gris',
    realism: 'Realismo',
    'micro-realism': 'Microrrealismo',
    lettering: 'Lettering',
    minimalist: 'Minimalista',
    japanese: 'Irezumi (japonés)',
    watercolor: 'Acuarela',
    geometric: 'Geométrico',
  };
  for (const [id, label] of Object.entries(app)) assert.equal(STYLES_ES.find(s => s.id === id).label, label, id);
  // Each spot with a Cronoshare floor has its Spanish name.
  for (const id of Object.keys(MEXICO.floors)) assert.ok(FLOOR_ES[id], id);
});

test('every source is linked, dated, and used; the guides share the English page\'s links', () => {
  for (const [id, s] of Object.entries(FUENTES)) {
    for (const k of ['name', 'where', 'kind', 'dated']) assert.ok(s[k], `${id}.${k}`);
    assert.match(s.href, /^https:\/\//, id);
  }
  for (const id of ['cronoshare', 'finan', 'poramoralarte']) assert.equal(FUENTES[id].href, SOURCES[id].href, id);
  const used = new Set(['cronoshare', 'finan', ...ESTUDIOS, ...PRENSA, ...TARIFAS, ...ANTICIPOS].map(x => (typeof x === 'string' ? x : x.source)));
  for (const id of used) assert.ok(FUENTES[id], `unknown source ${id}`);
  for (const id of Object.keys(FUENTES)) assert.ok(used.has(id), `${id} is listed but never used`);
  // Every printed price is in pesos as Mexico writes it, never converted from dollars.
  for (const e of [...ESTUDIOS, ...PRENSA]) {
    assert.ok(e.prices.length > 0, e.source);
    for (const p of e.prices) {
      assert.match(p, /\$\d{1,3}(,\d{3})*/, p);
      assert.doesNotMatch(p, /USD|MXN/, p);
    }
  }
  for (const a of ANTICIPOS) assert.match(a.monto, /^\$\d/);
  assert.match(MX_READ_ON, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(readOnWords('2026-12-15'), '15 de diciembre de 2026');
  assert.equal(pesos(22250), '$22,250');
  assert.equal(rango(750, 2400), '$750 – $2,400');
});

test('the studio prices are the ones each page prints, and stay out of the range', () => {
  const prices = Object.fromEntries([...ESTUDIOS, ...PRENSA].map(e => [e.source, e.prices.join(' | ')]));
  assert.match(prices.inksociety, /Minimalista \(2\.5 a 5 cm\) desde \$1,800/);
  assert.match(prices.inksociety, /Mediano \(8 a 15 cm\) \$4,000 – \$9,500/);
  assert.match(prices.moonsglare, /De 6 a 10 cm en blanco y negro \$2,200/);
  assert.match(prices.moonsglare, /De 6 a 10 cm a color \$2,800/);
  assert.match(prices.poramoralarte, /Tatuaje Mini desde \$1,000/);
  assert.match(prices.goldline, /Costo mínimo \$1,500/);
  assert.match(prices.comet, /Mini \(hasta 6 cm\) \$1,400/);
  assert.match(prices.comet, /una sesión, \$3,500 – \$8,000/);
  assert.match(prices.moonink, /\$2,000 – \$3,600 en negro; \$2,600 – \$4,100 a color/);
  assert.match(prices.gar, /Mínimo del estudio \$3,000/);
  assert.match(prices.sss, /\$1,500 a \$2,500/);
  assert.match(prices.meganoticias, /Mediano \$2,500 – \$6,000/);
  // Only the two guides make the range.
  const e = estimar({ size: 'medium', placement: 'arm' });
  assert.deepEqual(e.quotes.map(q => q.source), ['cronoshare', 'finan']);
  assert.match(page, /no entran en el rango de la calculadora/);
});

test('the FAQ on the page and in its JSON-LD come from one list, with the calculator\'s numbers', () => {
  const faq = costFaqEs();
  assert.ok(faq.length >= 5);
  for (const item of faq) {
    assert.match(item.q, /^¿.+\?$/);
    assert.ok(item.a.length > 60);
  }
  assert.match(page, /const faq = costFaqEs\(\)/);
  assert.match(page, /faqSchema\(faq\)/);
  assert.match(page, /\{faq\.map\(item =>/);
  const mini = estimar({ size: 'tiny', placement: 'arm' });
  assert.ok(faq[0].a.includes(`entre ${pesos(mini.low)} y ${pesos(mini.high)} pesos`));
  assert.ok(faq[0].a.includes(rango(...MEXICO.finan.small.any)), 'names the Finan.mx row the small size uses');
  const full = estimar({ size: 'full-sleeve', placement: 'arm' });
  assert.ok(faq[1].a.includes(rango(full.low, full.high)));
  assert.ok(faq.some(f => f.a.includes('Sin IA')));
});

test('the page is Spanish, canonical, and paired with the English calculator both ways', () => {
  assert.equal(COST_ES_PATH, '/calculadora-de-precio-de-tatuajes');
  assert.equal(COST_ES_URL, 'https://tatulogue.com/calculadora-de-precio-de-tatuajes');
  assert.match(page, /canonical: COST_ES_URL/);
  assert.match(page, /languages: \{ 'en-US': COST_EN_URL, 'es-MX': COST_ES_URL, 'x-default': COST_EN_URL \}/);
  assert.match(page, /locale: 'es_MX'/);
  assert.match(page, /inLanguage: 'es-MX'/);
  assert.match(page, /<article lang="es-MX"/);
  assert.match(page, /<SiteHeader [^>]*appCc="mx" lang="es-MX"/);
  assert.match(page, /href=\{COST_EN_PATH\} className=\{ACCENT\} hrefLang="en"/);
  const en = read('app/tattoo-cost-calculator/page.tsx');
  assert.match(en, /'es-MX': COST_ES_URL/);
  assert.match(en, /const COST_ES_PATH = '\/calculadora-de-precio-de-tatuajes'/);
  assert.match(en, /href=\{COST_ES_PATH\} className=\{ACCENT\} hrefLang="es"/);
  assert.equal(COST_EN_URL, 'https://tatulogue.com/tattoo-cost-calculator');
  // Phones get the Spanish banner, by the page's language.
  assert.equal(showsBlogBanner({ pathname: COST_ES_PATH, platform: 'android', viewportWidth: 412, lang: 'es-MX' }), true);
  assert.match(page, /<section data-app-bar-yield=""/);
});

test('app links are counted under the page\'s own src and send iPhones to the Mexican App Store', async () => {
  assert.equal(COST_ES_SRC, 'es_calculadora_precio_mx');
  assert.match(COST_ES_SRC, /^[A-Za-z0-9_-]{1,48}$/);
  assert.equal(APP_HREF_ES, '/app?src=es_calculadora_precio_mx&cc=mx');
  assert.match(page, /<CalculadoraDePrecio appHref=\{APP_HREF_ES\} \/>/);
  assert.match(page, /appStoreCountry="mx"/);
  assert.match(client, /href=\{appHref\}/);
  const logged = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  try {
    const res = await worker.fetch(
      new Request(`https://tatulogue.com${APP_HREF_ES}`, {
        headers: {
          'user-agent':
            'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        },
      }),
      { ASSETS: { fetch: async () => new Response('asset') }, IPHONE_WEB_FIRST: false },
    );
    assert.equal(res.status, 302);
    assert.match(res.headers.get('location') || '', /apps\.apple\.com\/mx\//);
    const visit = logged.find(l => l.url.endsWith('/rest/v1/app_link_visits'));
    assert.ok(visit, 'visit logged');
    assert.equal(visit.body.src, COST_ES_SRC);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('the Spanish pages link the calculator; the sitemap and llms.txt list it', () => {
  for (const p of [
    'app/donde-duele-mas-tatuarse/page.tsx',
    'app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx',
    'app/que-estilo-de-tatuaje-va-contigo/page.tsx',
    'app/significado-de-los-tatuajes/page.tsx',
  ]) {
    const src = read(p);
    assert.match(src, /href="\/calculadora-de-precio-de-tatuajes"/, p);
    assert.doesNotMatch(src, /region=mx|por ahora en inglés, con precios en pesos/, p);
  }
  const post = read('content/blog/cuanto-cuesta-un-tatuaje-en-mexico.md');
  assert.match(post, /\]\(\/calculadora-de-precio-de-tatuajes\)/);
  assert.doesNotMatch(post, /Por ahora la calculadora está en inglés/);
  assert.match(read('app/sitemap.ts'), /path: '\/calculadora-de-precio-de-tatuajes'/);
  assert.match(read('app/llms.txt/route.ts'), /\/calculadora-de-precio-de-tatuajes`/);
  // And the calculator sends readers on to the other Spanish pages.
  for (const href of [
    '/blog/cuanto-cuesta-un-tatuaje-en-mexico',
    '/donde-duele-mas-tatuarse',
    '/que-estilo-de-tatuaje-va-contigo',
    '/proceso-de-cicatrizacion-de-un-tatuaje',
  ]) {
    assert.ok(page.includes(`href="${href}"`), href);
  }
});

test('review fixes stay: the CTA keeps the app\'s style names, and Spanish words stay out of the English calculator', () => {
  assert.doesNotMatch(client, /styleLabel\.toLowerCase\(\)/);
  assert.match(client, /Busca un tatuador de estilo \$\{styleLabel\}/);
  assert.doesNotMatch(read('app/tattoo-cost-calculator/CostCalculator.tsx'), /', a color'/);
  assert.equal(FUENTES.goldline.name, 'Anthrax 8:32, en Gold Line Tattoo Studio');
  assert.equal(FUENTES.meganoticias.dated, '3 de julio de 2025');
  assert.equal(FUENTES.comet.pages.length, 3);
});

test('the English quiz names the Spanish one without a comma after its question mark', () => {
  const quiz = read('app/tattoo-style-quiz/page.tsx');
  assert.doesNotMatch(quiz, /va contigo\?\s*<\/Link>\s*,/);
  assert.match(quiz, /The same quiz for Mexico, en español:/);
});
