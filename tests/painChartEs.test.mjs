// Tests for the Spanish (Mexico) tattoo pain chart (lib/painChartEs.js, shown
// at /donde-duele-mas-tatuarse): it shows the English chart's ratings and
// levels unchanged, only in Spanish; every rating still names its source and
// keeps the source's own words; the FAQ on the page and in its JSON-LD come
// from one list; the page is Spanish, canonical and paired with the English
// chart by hreflang; and its app links reach the /app smart link with their
// own src and the Mexican App Store. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import * as en from '../lib/painChart.js';
import {
  READ_ON,
  SOURCES,
  SPOTS,
  AREAS,
  LEVELS,
  REASONS,
  VOTE_WORDS,
  getSpot,
  levelOf,
  rankedSpots,
  ratingAs,
  listWords,
  readOnWords,
  painFaq,
} from '../lib/painChartEs.js';
import { showsBlogBanner, blogBannerHref, appCardSrc } from '../lib/blogBanner.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = read('app/donde-duele-mas-tatuarse/page.tsx');
const client = read('app/donde-duele-mas-tatuarse/MapaDelDolor.tsx');
const enClient = read('app/tattoo-pain-chart/PainChart.tsx');
const SRC = 'es_dolor_tatuaje_mx';

test('same day, same sources and same ratings as the English chart', () => {
  assert.equal(READ_ON, en.READ_ON);
  assert.deepEqual(Object.keys(SOURCES), Object.keys(en.SOURCES));
  for (const [id, s] of Object.entries(SOURCES)) {
    // Same page, same title (the page's own, in English), described in Spanish.
    assert.equal(s.href, en.SOURCES[id].href, id);
    assert.equal(s.name, en.SOURCES[id].name, id);
    assert.equal(s.title, en.SOURCES[id].title, id);
    assert.equal(s.lang, 'en', id);
    for (const k of ['kind', 'dated', 'scale']) {
      assert.ok(s[k], `${id}.${k}`);
      assert.notEqual(s[k], en.SOURCES[id][k], `${id}.${k} is still in English`);
    }
  }
  assert.equal(SPOTS.length, en.SPOTS.length);
  SPOTS.forEach((s, i) => {
    const e = en.SPOTS[i];
    assert.equal(s.id, e.id);
    assert.deepEqual(s.views, e.views, s.id);
    assert.deepEqual(s.reasons, e.reasons, s.id);
    assert.deepEqual(
      s.ratings.map(({ as, ...r }) => r),
      e.ratings.map(({ as, ...r }) => r),
      `${s.id}: ratings changed`,
    );
  });
});

test('every zone lands on the same level as in the English chart, and in the same order', () => {
  for (const s of SPOTS) {
    const l = levelOf(s);
    const e = en.levelOf(en.SPOTS.find(x => x.id === s.id));
    assert.equal(l.id, e.id, s.id);
    assert.equal(l.paint, e.paint, s.id);
    assert.equal(l.n, e.n, s.id);
  }
  assert.deepEqual(rankedSpots().map(s => s.id), en.rankedSpots().map(s => s.id));
  assert.deepEqual(LEVELS.map(l => l.label), ['Bajo', 'Bajo a moderado', 'Moderado', 'Moderado a alto', 'Alto']);
  assert.deepEqual(VOTE_WORDS, { 1: 'bajo', 2: 'medio', 3: 'alto' });
});

test('each rating shows the source\'s own words and number, with what it means in Spanish', () => {
  const by = (spot, src) => getSpot(spot).ratings.find(r => r.source === src).as;
  assert.equal(by('ribs', 'healthline'), 'en su grupo más doloroso (“high to severe”), donde dice “rib cage”');
  assert.equal(by('ribs', 'removery'), '10/10, en su sección “Ribcage”');
  assert.equal(by('armpit', 'zensa'), '9-10/10, en su sección “Armpit”');
  assert.equal(by('upper-arm', 'removery'), '6.5/10, en su sección “Outer Bicep”');
  assert.equal(by('chest', 'kingpin'), 'en su grupo intermedio (“Moderately Painful Areas”), donde dice “Chest”');
  assert.equal(by('outer-thigh', 'mnt'), 'en su grupo menos doloroso (“seem to hurt less”), donde dice “the outer and upper thighs”');
  for (const s of SPOTS) {
    for (const r of s.ratings) {
      const e = en.SPOTS.find(x => x.id === s.id).ratings.find(x => x.source === r.source);
      // The source's own words, quoted from the English chart, are all there.
      for (const q of e.as.matchAll(/"([^"]+)"/g)) assert.ok(r.as.includes(`“${q[1]}”`), `${s.id}/${r.source}: ${q[1]}`);
      if (r.score !== undefined) assert.ok(r.as.startsWith(`${[].concat(r.score).join('-')}/10, `), `${s.id}/${r.source}`);
      assert.doesNotMatch(r.as, / as "|Pain Level| group,/, `${s.id}/${r.source} still in English`);
    }
  }
  assert.throws(() => ratingAs({ source: 'zensa', score: 3, as: 'something else' }));
});

test('every zone has a Spanish name, article, area, reasons and a why that names the same sources', () => {
  assert.deepEqual(AREAS, ['Cabeza y cuello', 'Pecho y abdomen', 'Brazos y manos', 'Espalda', 'Cadera y piernas']);
  const labels = new Set();
  for (const s of SPOTS) {
    const e = en.SPOTS.find(x => x.id === s.id);
    assert.ok(AREAS.includes(s.area), s.id);
    assert.ok(s.label && s.label !== e.label, `${s.id} label`);
    labels.add(s.label);
    assert.match(s.the, /^(el|la|los|las) /, s.id);
    assert.match(s.en, /^(en|detrás de) /, s.id);
    for (const r of s.reasons) assert.ok(REASONS[r], `${s.id}/${r}`);
    // The Spanish why names exactly the sources the English why names.
    const named = why => en.RATING_SOURCES.filter(src => why.includes(en.SOURCES[src].name));
    assert.deepEqual(named(s.why), named(e.why), `${s.id} why names other sources`);
    assert.ok(named(s.why).length >= 1, `${s.id} why names no source`);
    // The numbers it quotes are the English why's.
    assert.deepEqual(s.why.match(/\d+/g) ?? [], e.why.match(/\d+/g) ?? [], `${s.id} numbers`);
  }
  assert.equal(labels.size, SPOTS.length, 'two zones share a name');
});

test('the map draws every zone with the English chart\'s shapes', () => {
  assert.match(client, /import \{ BACK, FRONT, OUTLINE, SKIN, ShapeEl, WarmDefs \} from '\.\.\/tattoo-pain-chart\/PainChart';/);
  for (const name of ['OUTLINE', 'FRONT', 'BACK']) assert.match(enClient, new RegExp(`export const ${name}: Shape\\[\\]`));
  assert.match(enClient, /export function ShapeEl\(/);
  for (const s of SPOTS) assert.match(enClient, new RegExp(`spot: '${s.id}'`), `${s.id} is not drawn`);
});

test('the FAQ is in Spanish, has no unfilled values, and says what the English FAQ says', () => {
  const faq = painFaq();
  assert.equal(faq.length, en.painFaq().length);
  for (const { q, a } of faq) {
    assert.match(q, /^¿.+\?$/, q);
    assert.doesNotMatch(a, /undefined|NaN|null|Infinity|\$\{|\[object/, q);
  }
  const scores = SPOTS.flatMap(s => s.ratings.flatMap(r => [].concat(r.score ?? [])));
  const scale = faq.find(f => /del 1 al 10/.test(f.q)).a;
  assert.match(scale, new RegExp(`van de ${Math.min(...scores)} de 10`));
  assert.match(scale, new RegExp(`a ${Math.max(...scores)} de 10`));
  assert.match(faq[0].a, /las mismas tres zonas en su grupo más doloroso: las costillas, las manos y los dedos, y los pies y los dedos de los pies\./);
  assert.match(faq[1].a, /^La parte externa del muslo es la única zona/);
  assert.match(faq[1].a, /: 2 de 10\./);
  assert.match(faq[3].a, /1,092 adultos tatuados/);
  assert.match(faq[6].a, new RegExp(readOnWords()));
  assert.equal(readOnWords(), '14 de diciembre de 2026');
  assert.equal(listWords(['a', 'b']), 'a y b');
  assert.equal(listWords(['a', 'b y c', 'd']), 'a, b y c, y d');
  assert.match(page, /const faq = painFaq\(\);/);
  assert.match(page, /faqSchema\(faq\)/);
  assert.match(page, /faq\.map\(item =>/);
});

test('the page is marked Spanish, canonical, and paired with the English chart by hreflang', () => {
  assert.match(page, /const PAIN_PATH = '\/donde-duele-mas-tatuarse';/);
  assert.match(page, /canonical: PAIN_URL/);
  assert.match(page, /languages: \{ 'en-US': EN_URL, 'es-MX': PAIN_URL, 'x-default': EN_URL \}/);
  assert.match(page, /const EN_URL = `\$\{SITE_URL\}\/tattoo-pain-chart`;/);
  assert.match(page, /locale: 'es_MX'/);
  assert.match(page, /inLanguage: 'es-MX'/);
  assert.match(page, /<article lang="es-MX" data-app-bar-avoid>/);
  assert.match(page, /<SiteHeader source=\{SRC\} webHref=\{web\} appCc="mx" lang="es-MX" \/>/);
  const enPage = read('app/tattoo-pain-chart/page.tsx');
  assert.match(enPage, /'es-MX': `\$\{SITE_URL\}\/donde-duele-mas-tatuarse`/);
  assert.match(enPage, /href="\/donde-duele-mas-tatuarse"[^>]*hrefLang="es"/);
  assert.match(page, /href="\/tattoo-pain-chart"[^>]*hrefLang="en"/);
});

test('the search phrases people in Mexico use are in the title, h1 and description', () => {
  assert.match(page, /const TITLE = '¿Dónde duele más tatuarse\? Mapa del dolor del tatuaje por zona \| Tatulogue';/);
  assert.match(page, /¿Dónde duele más tatuarse\? Mapa del dolor por zona\s*<\/h1>/);
  const desc = /const DESCRIPTION =\s*'([^']+)'/.exec(page)[1];
  assert.match(desc, /Mapa del dolor del tatuaje/);
  assert.match(desc, /zona del cuerpo/);
  assert.match(desc, /menos dolorosas/);
  assert.ok(desc.length <= 200, `${desc.length} characters`);
});

test('the page says pain varies, that it is not medical advice, and that the sources are in English', () => {
  assert.match(page, /El dolor cambia de persona a persona/);
  assert.match(page, /no un consejo médico/);
  assert.match(client, /El dolor cambia de persona a persona/);
  assert.match(page, /Fuentes, todas en inglés/);
  assert.match(client, /Qué dice cada fuente \(citas en inglés\)/);
});

test('every app link on the page uses its own src with the Mexican store', () => {
  assert.match(page, new RegExp(`const SRC = '${SRC}';`));
  assert.match(SRC, /^[A-Za-z0-9_-]{1,48}$/, 'the worker logs it, not "direct"');
  assert.match(page, /const APP_HREF = `\/app\?src=\$\{SRC\}&cc=mx`;/);
  assert.match(page, /<MapaDelDolor appHref=\{APP_HREF\} \/>/);
  assert.match(page, /href=\{APP_HREF\}/);
  assert.match(page, /src=\{SRC\}/);
  assert.match(page, /qrSrc=\{SRC\}/);
  assert.match(page, /appStoreCountry="mx"/);
  assert.match(client, /href=\{appHref\}/);
  // No other src written out by hand, and no English tool's src.
  assert.doesNotMatch(page + client, /tool_pain|tool_heal|tool_cost|es_cicatrizacion_tatuaje_mx/);
  assert.doesNotMatch(page + client, /tatulogue\.com\/app|apps\.apple\.com|play\.google\.com/);
  for (const m of (page + client).matchAll(/data-app-cta="([^"]+)"/g)) assert.match(m[1], /^es_dolor_/, m[1]);
});

test('its app link is counted by the worker under its own src and opens the Mexican App Store', async () => {
  const logged = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  const res = await worker.fetch(
    new Request(`https://tatulogue.com/app?src=${SRC}&cc=mx`, {
      headers: {
        'user-agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      },
    }),
    { ASSETS: { fetch: async () => new Response('asset') }, IPHONE_WEB_FIRST: false /* store routing with the iPhone switch off; tests/worker.test.mjs checks it on */ },
  );
  assert.equal(res.status, 302);
  assert.match(res.headers.get('location') || '', /apps\.apple\.com\/mx\//);
  const visit = logged.find(l => l.url.endsWith('/rest/v1/app_link_visits'));
  assert.ok(visit, 'visit logged');
  assert.equal(visit.body.src, SRC);
});

test('phones get the Spanish banner on this page, and computers the Spanish card', () => {
  const path = '/donde-duele-mas-tatuarse';
  assert.equal(showsBlogBanner({ pathname: path, platform: 'android', viewportWidth: 412, lang: 'es-MX' }), true);
  assert.equal(showsBlogBanner({ pathname: path, platform: 'ios', viewportWidth: 390, lang: 'es-MX' }), true);
  assert.equal(showsBlogBanner({ pathname: '/tattoo-pain-chart', platform: 'android', viewportWidth: 412, lang: null }), false);
  assert.equal(blogBannerHref('es-MX'), '/app?src=blog_banner_es&cc=mx');
  assert.equal(appCardSrc('es-MX'), 'app_bar_es');
  assert.match(page, /<section data-app-bar-yield=""/);
});

test('Spanish pages link the chart; the sitemap and llms.txt list it', () => {
  const link = /\]\(\/donde-duele-mas-tatuarse\)/;
  for (const post of ['cuanto-cuesta-un-tatuaje-en-mexico', 'significado-tatuaje-mariposa']) {
    assert.match(read(`content/blog/${post}.md`), link, post);
  }
  assert.match(read('app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx'), /href="\/donde-duele-mas-tatuarse"/);
  assert.match(read('app/sitemap.ts'), /path: '\/donde-duele-mas-tatuarse'/);
  assert.match(read('app/llms.txt/route.ts'), /\/donde-duele-mas-tatuarse`/);
  // And the chart sends Spanish readers on to the Spanish pages.
  for (const href of ['/proceso-de-cicatrizacion-de-un-tatuaje', '/blog/cuidados-de-un-tatuaje-nuevo', '/blog/cuanto-cuesta-un-tatuaje-en-mexico', '/calculadora-de-precio-de-tatuajes']) {
    assert.ok(page.includes(`href="${href}"`), href);
  }
});

test('the Spanish dragon guide names Níðhöggr where the English one does', () => {
  const es = read('content/blog/significado-tatuaje-dragon.md');
  const enPost = read('content/blog/dragon-tattoo-meaning.md');
  assert.match(enPost, /\[Wikipedia's entry on Níðhöggr\]\(https:\/\/en\.wikipedia\.org\/wiki\/Nidhogg\)/);
  assert.match(es, /\[entrada de Wikipedia sobre Níðhöggr\]\(https:\/\/en\.wikipedia\.org\/wiki\/Nidhogg\) \(en inglés\) lo describe/);
  const count = s => (s.match(/Níðhöggr/g) || []).length;
  assert.equal(count(es), count(enPost));
});

// Two source points, on both charts. Kingpin's own sentence is only "Some tattoo
// shops offer numbing creams that can be applied to the skin before tattooing";
// "ask your artist" is our advice, so it stands apart from Kingpin's name. And in
// Witkoś and Hartman-Petrycka (2020) bleeding came out at p = 0.052 (95% CI
// 0.00-0.72), so it is not listed beside the clear factors as if it were one.
test('the numbing cream tip keeps Kingpin apart from our own advice, in Spanish and English', () => {
  const esLib = read('lib/painChartEs.js');
  const enLib = read('lib/painChart.js');
  const enPage = read('app/tattoo-pain-chart/page.tsx');
  for (const [name, text] of [['es lib', esLib], ['es page', page]]) {
    assert.match(text, /Nuestro consejo: pregúntale a tu tatuador antes de usar cualquiera\./, name);
    assert.doesNotMatch(text, /Kingpin[^.]*: pregúntale a tu tatuador/, name);
    assert.doesNotMatch(text, /estudios de tatuaje/, `${name}: "estudio" is the research word here`);
  }
  for (const [name, text] of [['en lib', enLib], ['en page', enPage]]) {
    assert.match(text, /Our advice: ask your artist before you use any\./, name);
    assert.doesNotMatch(text, /Kingpin[^.]*: ask your artist/, name);
  }
});

test('bleeding is not listed among the study\'s clear pain factors, and its borderline result is said', () => {
  const texts = [
    ['es lib', read('lib/painChartEs.js'), /el sangrado, aunque ese resultado quedó en el límite \(p =\s+0\.052\)/],
    ['es page', page, /el sangrado, aunque ese resultado quedó en el límite \(p =\s+0\.052\)/],
    ['en lib', read('lib/painChart.js'), /bleeding too, though that result was borderline \(p = 0\.052\)/],
    ['en page', read('app/tattoo-pain-chart/page.tsx'), /bleeding too, though that result was borderline \(p = 0\.052\)/],
  ];
  for (const [name, text, borderline] of texts) {
    assert.match(text, borderline, name);
    assert.doesNotMatch(text, /tiempo, el sangrado|time, bleeding/, name);
    // Section 3.1 and Table 2 (p = 0.008): education is one of the clear factors too.
    assert.match(text, /a higher level of education, time,|un mayor nivel de estudios, el tiempo,/, name);
    assert.doesNotMatch(text, /cuentan también el sangrado/, name);
  }
});

test('the Spanish wording reads naturally for readers in Mexico', () => {
  const esLib = read('lib/painChartEs.js');
  assert.doesNotMatch(esLib, /de 10 puntos/, 'reads as "level 10"');
  assert.match(esLib, /scale: 'un número sobre 10'/);
  assert.doesNotMatch(esLib, /dated: 'actualizada/, 'needs its noun: página actualizada');
  assert.doesNotMatch(esLib, /ultradelgada|muchísimas|sorprendentemente\b|nombra igual|que lo preguntó/);
  assert.match(esLib, /label: 'Parte de atrás de la rodilla'/);
  assert.match(esLib, /label: 'Parte externa del brazo \(arriba del codo\)'/);
  assert.match(page, /Removery, Zensa y Kingpin dicen que no tomes alcohol/);
  assert.match(page, /&ldquo;Upper Arm&rdquo; \(parte de arriba del brazo\)/);
  assert.match(page, /mira qué tanto suele doler/);
});
