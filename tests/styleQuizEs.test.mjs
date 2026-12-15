// Tests for the Spanish (Mexico) tattoo style quiz (lib/styleQuizEs.js, shown
// at /que-estilo-de-tatuaje-va-contigo, each result at
// /que-estilo-de-tatuaje-va-contigo/<slug>): it asks the English quiz's
// questions with the same points, so every set of answers lands on the same
// style in both languages; each result has its own Spanish address, share
// title and card; the English quiz and each pair of results name each other
// with hreflang; the app links are counted under the Spanish quiz's own srcs
// and open the Mexican App Store; and the Spanish pages link the quiz.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  QUESTIONS,
  RESULTS,
  RESULT_SLUGS,
  SHARE_CARD,
  resultFor,
  resultPath,
} from '../lib/styleQuiz.js';
import {
  EN_SLUG,
  ES_SLUG,
  QUESTIONS_ES,
  QUIZ_ES_PATH,
  QUIZ_ES_SHARE_IMAGE,
  QUIZ_ES_SRC,
  RESULTS_ES,
  RESULT_SLUGS_ES,
  appHrefEs,
  enResultPathFor,
  enResultUrlFor,
  esResultPathFor,
  esResultUrlFor,
  resultForEs,
  resultMetaEs,
  resultPathEs,
  resultSrcEs,
  scoreAnswersEs,
  shareImagePathEs,
} from '../lib/styleQuizEs.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const styles = JSON.parse(read('content/styles/styles.json'));
const page = read('app/que-estilo-de-tatuaje-va-contigo/page.tsx');
const client = read('app/que-estilo-de-tatuaje-va-contigo/TestDeEstilo.tsx');
const resultPage = read('app/que-estilo-de-tatuaje-va-contigo/[estilo]/page.tsx');
const enPage = read('app/tattoo-style-quiz/page.tsx');
const enResultPage = read('app/tattoo-style-quiz/[style]/page.tsx');

// Same rule as srcParam in src/worker.js: anything else is logged as "direct".
const SAFE_TOKEN = /^[A-Za-z0-9_-]{1,48}$/;

// The app's own Spanish labels for these style tags (Tat-logue
// lib/l10n/app_es.arb, tattooStyle*, read 2026-12-15), so the result names the
// filter the reader will tap in the app.
const APP_ES_LABELS = {
  'Traditional (Old School)': 'Tradicional (Old School)',
  'Neo-traditional': 'Neotradicional',
  'Black & Grey': 'Negro y gris',
  Realism: 'Realismo',
  Portrait: 'Retrato',
  Illustrative: 'Ilustrativo',
  Blackwork: 'Blackwork',
  'Fine Line': 'Línea fina',
};

/** Every possible list of answers, one option per question. */
function* allPaths(i = 0, acc = []) {
  if (i === QUESTIONS.length) {
    yield acc;
    return;
  }
  for (const o of QUESTIONS[i].options) yield* allPaths(i + 1, [...acc, o.id]);
}

test('the Spanish quiz asks the English questions, with the same answers and points, in Spanish', () => {
  assert.equal(QUESTIONS_ES.length, QUESTIONS.length);
  QUESTIONS.forEach((q, i) => {
    const es = QUESTIONS_ES[i];
    assert.equal(es.id, q.id);
    assert.notEqual(es.q, q.q, `${q.id} is in Spanish`);
    assert.deepEqual(es.options.map(o => o.id), q.options.map(o => o.id), `${q.id} has the same answers in the same order`);
    es.options.forEach((o, j) => {
      assert.deepEqual(o.points, q.options[j].points, `${q.id}/${o.id} gives the same points`);
      assert.notEqual(o.label, q.options[j].label, `${q.id}/${o.id} is in Spanish`);
      assert.ok(o.label.length <= 48, `"${o.label}" is short enough for a phone button`);
    });
    assert.equal(new Set(es.options.map(o => o.label)).size, es.options.length, `${q.id} answers read differently`);
  });
});

test('the Spanish results are the English ones, one each, named with the app’s Spanish labels', () => {
  assert.deepEqual(Object.keys(ES_SLUG).sort(), [...RESULT_SLUGS].sort());
  assert.equal(new Set(Object.values(ES_SLUG)).size, RESULT_SLUGS.length);
  assert.deepEqual([...RESULT_SLUGS_ES].sort(), Object.values(ES_SLUG).sort());
  for (const slug of RESULT_SLUGS_ES) {
    const r = RESULTS_ES[slug];
    assert.match(slug, /^[a-z]+(-[a-z]+)*$/, `${slug} is a plain address`);
    assert.equal(r.en, EN_SLUG[slug]);
    assert.equal(ES_SLUG[r.en], slug);
    const style = styles.styles.find(s => s.slug === r.en);
    assert.ok(style, `${slug} pairs with a style that has a page`);
    assert.equal(r.name, APP_ES_LABELS[style.name], `${slug} uses the app's Spanish label for "${style.name}"`);
    assert.equal(r.ask.length, 4, `${slug} has four questions for the artist`);
    for (const k of ['short', 'inSentence', 'tagline', 'blurb', 'suits']) assert.ok(r[k] && r[k].length > 3, `${slug}.${k}`);
    assert.notEqual(r.blurb, RESULTS[r.en].blurb, `${slug} blurb is in Spanish`);
  }
});

test('every set of answers lands on the same style in Spanish as in English, and every style can be reached', () => {
  const reached = new Set();
  let paths = 0;
  for (const answers of allPaths()) {
    const es = resultForEs(answers);
    assert.equal(es, ES_SLUG[resultFor(answers)], answers.join(','));
    reached.add(es);
    paths++;
  }
  assert.equal(paths, QUESTIONS.reduce((n, q) => n * q.options.length, 1));
  for (const slug of RESULT_SLUGS_ES) assert.ok(reached.has(slug), `${slug} can be a result`);
  // Scores carry over under the Spanish names.
  const scores = scoreAnswersEs(['photo', 'grey', 'none', 'face', 'big', 'moody', 'sessions']);
  assert.equal(Math.max(...Object.values(scores)), scores.retrato);
});

test('each Spanish result has its own address, share title, description and card', () => {
  const seen = { title: new Set(), ogTitle: new Set(), url: new Set(), image: new Set(), description: new Set() };
  for (const slug of RESULT_SLUGS_ES) {
    const m = resultMetaEs(slug);
    assert.equal(m.url, `https://tatulogue.com${QUIZ_ES_PATH}/${slug}`);
    assert.equal(resultPathEs(slug), `${QUIZ_ES_PATH}/${slug}`);
    assert.equal(m.image, `https://tatulogue.com${shareImagePathEs(slug)}`);
    assert.ok(m.ogTitle.includes(RESULTS_ES[slug].short), `${slug} share title names the style`);
    assert.match(m.ogTitle, /^Mi estilo de tatuaje es /);
    assert.ok(m.description.length > 60 && m.description.length < 300, `${slug} description length ${m.description.length}`);
    for (const k of Object.keys(seen)) {
      assert.ok(!seen[k].has(m[k]), `${slug} ${k} is its own`);
      seen[k].add(m[k]);
    }
  }
  assert.equal(resultMetaEs('not-a-style'), null);
  assert.equal(resultMetaEs('traditional'), null, 'English slugs are not Spanish addresses');
});

/** Width and height of a JPEG, from its start-of-frame marker. */
function jpegSize(buf) {
  assert.equal(buf.readUInt16BE(0), 0xffd8, 'is a JPEG');
  let i = 2;
  while (i < buf.length) {
    const marker = buf.readUInt16BE(i);
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xffc0 && marker <= 0xffc3) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  throw new Error('no frame marker');
}

test('every Spanish share card exists in public/ at 1200x630 and is small enough to load fast', () => {
  for (const path of [QUIZ_ES_SHARE_IMAGE, ...RESULT_SLUGS_ES.map(shareImagePathEs)]) {
    const file = new URL(`../public${path}`, import.meta.url);
    assert.ok(existsSync(file), `${path} exists`);
    const buf = readFileSync(file);
    assert.deepEqual(jpegSize(buf), SHARE_CARD, `${path} is ${SHARE_CARD.width}x${SHARE_CARD.height}`);
    assert.ok(buf.length < 200_000, `${path} is ${buf.length} bytes`);
  }
  // The script that makes them knows both languages.
  const script = read('scripts/quiz-share-cards.mjs');
  assert.match(script, /RESULT_SLUGS_ES\.map\(slug => \[outDirEs, slug, resultCard\(RESULTS_ES\[slug\], 'es'\)\]\)/);
  assert.match(script, /\[outDirEs, 'test', quizCard\('es'\)\]/);
});

test('the Spanish pages read as Spanish (Mexico): locale, article lang and header', () => {
  for (const [name, src] of [['quiz', page], ['result', resultPage]]) {
    assert.match(src, /locale: 'es_MX'/, name);
    assert.match(src, /<article lang="es-MX" data-app-bar-avoid>/, name);
    assert.match(src, /<SiteHeader source=\{(SRC|src)\} webHref=\{web\} appCc="mx" lang="es-MX" \/>/, name);
    assert.match(src, /labels=\{CTA_LABELS\}/, name);
    assert.match(src, /appStoreCountry=\{APP_CC\}/, name);
  }
  assert.match(resultPage, /labels=\{SHARE_LABELS\}/, 'the share buttons read in Spanish');
  assert.match(client, /Pregunta \{/);
  assert.match(client, /router\.push\(resultPathEs\(resultForEs\(next\)\)\)/, 'the last answer opens the Spanish result');
  assert.match(client, /next\.length === QUESTIONS_ES\.length/);
});

test('the result page builds its share tags from resultMetaEs and stays out of search', () => {
  assert.match(resultPage, /export function generateStaticParams\(\) \{\s*return RESULT_SLUGS_ES\.filter\(slug => getStyle\(RESULTS_ES\[slug\]\.en\)\)/);
  assert.match(resultPage, /const meta = resultMetaEs\(params\.estilo\);/);
  assert.match(resultPage, /title: meta\.title/);
  assert.match(resultPage, /openGraph: \{\s*title: meta\.ogTitle,\s*description: meta\.description,\s*url: meta\.url,/);
  assert.match(resultPage, /images: \[\{ url: meta\.image, \.\.\.SHARE_CARD, alt: meta\.imageAlt \}\]/);
  assert.match(resultPage, /card: 'summary_large_image'/);
  assert.match(resultPage, /robots: \{ index: false, follow: true \}/);
  assert.match(resultPage, /<ShareResult url=\{meta\.url\}/, 'shares its own address');
  assert.match(page, /images: \[\{ url: `\$\{SITE_URL\}\$\{QUIZ_ES_SHARE_IMAGE\}`, \.\.\.SHARE_CARD/);
  assert.doesNotMatch(read('app/sitemap.ts'), /path: [`']\/que-estilo-de-tatuaje-va-contigo\//, 'result pages stay out of the sitemap');
});

test('the English and Spanish quizzes, and each pair of results, name each other both ways', () => {
  // Quiz pages: hreflang and a visible link each way.
  assert.match(page, /languages: \{ 'en-US': QUIZ_EN_URL, 'es-MX': QUIZ_ES_URL, 'x-default': QUIZ_EN_URL \}/);
  assert.match(enPage, /languages: \{ 'en-US': QUIZ_URL, 'es-MX': QUIZ_ES_URL, 'x-default': QUIZ_URL \}/);
  assert.match(page, /href=\{QUIZ_EN_PATH\} className=\{ACCENT\} hrefLang="en"/);
  assert.match(enPage, /href=\{QUIZ_ES_PATH\} className=\{ACCENT\} hrefLang="es"/);
  // Result pages.
  assert.match(resultPage, /const en = enResultUrlFor\(params\.estilo\)!;/);
  assert.match(resultPage, /languages: \{ 'en-US': en, 'es-MX': meta\.url, 'x-default': en \}/);
  assert.match(resultPage, /href=\{enResultPathFor\(params\.estilo\)!\}[^>]*hrefLang="en"/);
  assert.match(enResultPage, /const es = esResultUrlFor\(params\.style\);/);
  assert.match(enResultPage, /href=\{esResultPathFor\(params\.style\)!\}[^>]*hrefLang="es"/);
  // And the helpers pair every result with its twin, both ways.
  for (const es of RESULT_SLUGS_ES) {
    const en = EN_SLUG[es];
    assert.equal(enResultPathFor(es), resultPath(en));
    assert.equal(enResultUrlFor(es), `https://tatulogue.com${resultPath(en)}`);
    assert.equal(esResultPathFor(en), resultPathEs(es));
    assert.equal(esResultUrlFor(en), resultMetaEs(es).url);
  }
});

test('every app link on the Spanish quiz is counted under its own es_test_estilo src and opens the Mexican store', () => {
  assert.equal(QUIZ_ES_SRC, 'es_test_estilo_mx');
  assert.match(QUIZ_ES_SRC, SAFE_TOKEN);
  assert.equal(appHrefEs(QUIZ_ES_SRC), '/app?src=es_test_estilo_mx&cc=mx');
  assert.match(page, /const SRC = QUIZ_ES_SRC;/);
  assert.match(page, /const APP_HREF = appHrefEs\(SRC\);/);
  assert.match(resultPage, /const src = resultSrcEs\(params\.estilo\);/);
  assert.match(resultPage, /const appHref = appHrefEs\(src\);/);
  for (const [name, src] of [['quiz', page], ['result', resultPage], ['client', client]]) {
    assert.doesNotMatch(src, /smartLinkUrl/, `${name}: no /app link without the Mexican store`);
    assert.doesNotMatch(src, /apps\.apple\.com|play\.google\.com/, `${name}: no store link that skips the count`);
    for (const m of src.matchAll(/data-app-cta="([^"]+)"/g)) assert.match(m[1], /^es_test_estilo_/, `${name}: ${m[1]}`);
    assert.doesNotMatch(src, /tool_quiz/, `${name} does not count under the English quiz`);
  }
  const srcs = RESULT_SLUGS_ES.map(resultSrcEs);
  for (const s of srcs) {
    assert.match(s, /^es_test_estilo_[a-z_]+_mx$/);
    assert.match(s, SAFE_TOKEN);
  }
  assert.equal(new Set(srcs).size, srcs.length);
});

for (const src of ['es_test_estilo_mx', resultSrcEs('negro-y-gris')]) {
  test(`the ${src} link is counted by the worker and opens the Mexican App Store`, async () => {
    const logged = [];
    globalThis.fetch = async (url, init) => {
      logged.push({ url: String(url), body: JSON.parse(init.body) });
      return new Response(null, { status: 201 });
    };
    const res = await worker.fetch(
      new Request(`https://tatulogue.com${appHrefEs(src)}`, {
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
    assert.equal(visit.body.src, src);
    assert.equal(visit.body.is_bot, false);
  });
}

test('the Spanish pages, the sitemap and llms.txt link the Spanish quiz', () => {
  const link = /href="\/que-estilo-de-tatuaje-va-contigo"/;
  for (const p of [
    'app/significado-de-los-tatuajes/page.tsx',
    'app/donde-duele-mas-tatuarse/page.tsx',
    'app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx',
  ]) {
    assert.match(read(p), link, p);
  }
  for (const post of ['significado-tatuaje-dragon', 'significado-tatuaje-mariposa']) {
    assert.match(read(`content/blog/${post}.md`), /\]\(\/que-estilo-de-tatuaje-va-contigo\)/, post);
  }
  assert.match(read('app/sitemap.ts'), /path: '\/que-estilo-de-tatuaje-va-contigo'/);
  assert.match(read('app/llms.txt/route.ts'), /\/que-estilo-de-tatuaje-va-contigo`/);
});

test('the Spanish words promise only what the app does', () => {
  const all = [page, resultPage, JSON.stringify(RESULTS_ES)].join('\n');
  // The app's Spanish names for the steps the result page walks through
  // (app_es.arb: mainNavSearch, searchAdvancedFilters, searchTattooStyle,
  // userProfileTabPortfolio, userProfileMessage).
  for (const word of ['Buscar', 'Filtros avanzados', 'Estilo de tatuaje', 'Portafolio', 'Mensaje']) {
    assert.ok(resultPage.includes(word), `the result page names "${word}" as the app does`);
  }
  // No booking, pricing or local-count claims the app can't back.
  assert.doesNotMatch(all, /reserva(r|s)? en la app|precios? en la app|tatuadores verificados en México/i);
});
