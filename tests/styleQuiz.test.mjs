// Tests for the tattoo style quiz (lib/styleQuiz.js, shown at
// /tattoo-style-quiz, each result at /tattoo-style-quiz/<slug>): every
// possible set of answers lands on a style that has its own style page, every
// such style can be reached, each result's address has its own share title and
// card, and the app links reach the /app smart link with the quiz's src.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  QUESTIONS,
  QUIZ_PATH,
  QUIZ_SHARE_IMAGE,
  QUIZ_SRC,
  RESULTS,
  RESULT_SLUGS,
  SHARE_CARD,
  TIE_ORDER,
  resultFor,
  resultMeta,
  resultPath,
  resultSrc,
  scoreAnswers,
  shareImagePath,
} from '../lib/styleQuiz.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const styles = JSON.parse(read('../content/styles/styles.json'));
const pageSlugs = new Set(styles.styles.map(s => s.slug));
const page = read('../app/tattoo-style-quiz/page.tsx');
const client = read('../app/tattoo-style-quiz/StyleQuiz.tsx');
const resultPage = read('../app/tattoo-style-quiz/[style]/page.tsx');
const share = read('../app/tattoo-style-quiz/ShareResult.tsx');

/** Every possible list of answers, one option per question. */
function* allPaths(i = 0, acc = []) {
  if (i === QUESTIONS.length) {
    yield acc;
    return;
  }
  for (const o of QUESTIONS[i].options) yield* allPaths(i + 1, [...acc, o.id]);
}

test('the quiz has 6 to 8 quick questions, each with a few distinct answers', () => {
  assert.ok(QUESTIONS.length >= 6 && QUESTIONS.length <= 8, `${QUESTIONS.length} questions`);
  assert.equal(new Set(QUESTIONS.map(q => q.id)).size, QUESTIONS.length);
  for (const q of QUESTIONS) {
    assert.ok(q.options.length >= 3 && q.options.length <= 6, `${q.id} has ${q.options.length} answers`);
    assert.equal(new Set(q.options.map(o => o.id)).size, q.options.length, `${q.id} answer ids are unique`);
    for (const o of q.options) {
      assert.ok(o.label.length <= 48, `"${o.label}" is short enough for a phone button`);
      const targets = Object.keys(o.points);
      assert.ok(targets.length > 0, `${q.id}/${o.id} gives points`);
      for (const t of targets) {
        assert.ok(RESULTS[t], `${q.id}/${o.id} gives points to ${t}, a result`);
        assert.ok(Number.isInteger(o.points[t]) && o.points[t] > 0);
      }
    }
  }
});

test('every result is a style with its own style page, named as the app names it', () => {
  for (const slug of RESULT_SLUGS) {
    assert.ok(pageSlugs.has(slug), `${slug} has a page under /tattoo-styles`);
    const s = styles.styles.find(x => x.slug === slug);
    assert.equal(RESULTS[slug].name, s.name, `${slug} uses the app's tag`);
  }
  assert.deepEqual([...TIE_ORDER].sort(), [...RESULT_SLUGS].sort(), 'the tie order lists every result once');
});

test('every possible set of answers lands on a style with a page, and every style can be reached', () => {
  const reached = new Map();
  let paths = 0;
  for (const answers of allPaths()) {
    const slug = resultFor(answers);
    assert.ok(pageSlugs.has(slug), `${answers.join(',')} -> ${slug}`);
    assert.ok(RESULTS[slug]);
    reached.set(slug, (reached.get(slug) ?? 0) + 1);
    paths++;
  }
  const expected = QUESTIONS.reduce((n, q) => n * q.options.length, 1);
  assert.equal(paths, expected, 'walked every path');
  for (const slug of pageSlugs) assert.ok(reached.get(slug) > 0, `${slug} can be a result`);
  // No style takes most of the quiz on its own.
  for (const [slug, n] of reached) assert.ok(n / paths < 0.3, `${slug} wins ${Math.round((100 * n) / paths)}% of paths`);
});

test('answers that all point one way get that style', () => {
  const cases = {
    traditional: ['flash', 'bright', 'thick', 'classic', 'palm', 'timeless', 'quick'],
    'neo-traditional': ['flash', 'blends', 'mix', 'nature', 'palm', 'lush', 'afternoon'],
    'black-and-grey': ['photo', 'grey', 'none', 'nature', 'big', 'moody', 'sessions'],
    realism: ['photo', 'blends', 'none', 'nature', 'big', 'moody', 'sessions'],
    portrait: ['photo', 'grey', 'none', 'face', 'big', 'moody', 'sessions'],
    illustrative: ['etching', 'black', 'mix', 'myth', 'palm', 'storybook', 'afternoon'],
    blackwork: ['print', 'black', 'thick', 'pattern', 'cover', 'dark', 'afternoon'],
    'fine-line': ['sketch', 'black', 'thin', 'small', 'tiny', 'subtle', 'quick'],
  };
  for (const [slug, answers] of Object.entries(cases)) assert.equal(resultFor(answers), slug, answers.join(','));
});

test('a tie goes to the first style in the tie order, and unknown answers count for nothing', () => {
  const empty = scoreAnswers([]);
  assert.ok(Object.values(empty).every(v => v === 0));
  assert.equal(resultFor([]), TIE_ORDER[0]);
  assert.deepEqual(scoreAnswers(['nope', 'nope']), empty);
});

test('each result has its own address, share title, description and card', () => {
  const seen = { title: new Set(), ogTitle: new Set(), url: new Set(), image: new Set(), description: new Set() };
  for (const slug of RESULT_SLUGS) {
    const m = resultMeta(slug);
    assert.equal(m.url, `https://tatulogue.com${QUIZ_PATH}/${slug}`);
    assert.equal(resultPath(slug), `${QUIZ_PATH}/${slug}`);
    assert.equal(m.image, `https://tatulogue.com${shareImagePath(slug)}`);
    assert.ok(m.ogTitle.includes(RESULTS[slug].short), `${slug} share title names the style`);
    assert.ok(m.title.includes(RESULTS[slug].short));
    assert.ok(m.description.length > 60 && m.description.length < 300, `${slug} description length ${m.description.length}`);
    for (const k of Object.keys(seen)) {
      assert.ok(!seen[k].has(m[k]), `${slug} ${k} is its own`);
      seen[k].add(m[k]);
    }
  }
  assert.equal(resultMeta('not-a-style'), null);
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

test('every share card exists in public/ at 1200x630 and is small enough to load fast', () => {
  for (const path of [QUIZ_SHARE_IMAGE, ...RESULT_SLUGS.map(shareImagePath)]) {
    const file = new URL(`../public${path}`, import.meta.url);
    assert.ok(existsSync(file), `${path} exists`);
    const buf = readFileSync(file);
    assert.deepEqual(jpegSize(buf), SHARE_CARD, `${path} is ${SHARE_CARD.width}x${SHARE_CARD.height}`);
    assert.ok(buf.length < 200_000, `${path} is ${buf.length} bytes`);
  }
});

test('the result page builds its share tags from resultMeta, for styles with a page only', () => {
  assert.match(resultPage, /export function generateStaticParams\(\) \{\s*return RESULT_SLUGS\.filter\(slug => getStyle\(slug\)\)/);
  assert.match(resultPage, /const meta = resultMeta\(params\.style\);/);
  assert.match(resultPage, /title: meta\.title/);
  assert.match(resultPage, /canonical: meta\.url, languages: \{ 'en-US': meta\.url, 'es-MX': es, 'x-default': meta\.url \}/);
  assert.match(resultPage, /: \{ canonical: meta\.url \}/, 'a result with no Spanish twin keeps its plain canonical');
  assert.match(resultPage, /openGraph: \{\s*title: meta\.ogTitle,\s*description: meta\.description,\s*url: meta\.url,/);
  assert.match(resultPage, /images: \[\{ url: meta\.image, \.\.\.SHARE_CARD, alt: meta\.imageAlt \}\]/);
  assert.match(resultPage, /card: 'summary_large_image'/);
  assert.match(resultPage, /robots: \{ index: false, follow: true \}/);
  assert.match(resultPage, /href=\{stylePath\(s\)\}/, 'links the style page');
  assert.match(resultPage, /<ShareResult url=\{meta\.url\}/, 'shares its own address');
  assert.match(share, /navigator/);
  // The quiz page has its own card too.
  assert.match(page, /images: \[\{ url: `\$\{SITE_URL\}\$\{QUIZ_SHARE_IMAGE\}`, \.\.\.SHARE_CARD/);
});

test('the quiz opens the result page on the last answer', () => {
  assert.match(client, /router\.push\(resultPath\(resultFor\(next\)\)\)/);
  assert.match(client, /next\.length === QUESTIONS\.length/);
});

test('every app link on the quiz uses src=tool_quiz, and each result page its own tool_quiz_ src', () => {
  assert.equal(QUIZ_SRC, 'tool_quiz');
  assert.match(page, /const SRC = QUIZ_SRC;/);
  assert.match(page, /smartLinkUrl\(SRC\)/);
  assert.match(page, /src=\{SRC\}/);
  assert.match(page, /qrSrc=\{SRC\}/);
  assert.match(page, /<SiteHeader source=\{SRC\}/);
  assert.match(resultPage, /const src = resultSrc\(params\.style\);/);
  assert.match(resultPage, /smartLinkUrl\(src\)/);
  assert.match(resultPage, /src=\{src\}/);
  assert.match(resultPage, /qrSrc=\{src\}/);
  assert.match(resultPage, /<SiteHeader source=\{src\}/);
  for (const text of [page, client, resultPage]) {
    assert.doesNotMatch(text, /data-app-cta="(?!tool_quiz)/);
    assert.doesNotMatch(text, /tool_cost|tool_pain|tool_heal/);
  }
  for (const slug of RESULT_SLUGS) {
    assert.match(resultSrc(slug), /^tool_quiz_[a-z_]+$/);
    assert.ok(resultSrc(slug).length <= 48);
  }
  assert.equal(new Set(RESULT_SLUGS.map(resultSrc)).size, RESULT_SLUGS.length);
});

for (const src of ['tool_quiz', resultSrc('black-and-grey')]) {
  test(`the ${src} link is counted by the worker and sent on to a store`, async () => {
    const logged = [];
    globalThis.fetch = async (url, init) => {
      logged.push({ url: String(url), body: JSON.parse(init.body) });
      return new Response(null, { status: 201 });
    };
    const res = await worker.fetch(
      new Request(`https://tatulogue.com/app?src=${src}`, {
        headers: {
          'user-agent':
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
        },
      }),
      { ASSETS: { fetch: async () => new Response('asset') }, IPHONE_WEB_FIRST: false /* store routing with the iPhone switch off; tests/worker.test.mjs checks it on */ },
    );
    assert.equal(res.status, 302);
    const visit = logged.find(l => l.url.endsWith('/rest/v1/app_link_visits'));
    assert.ok(visit, 'visit logged');
    assert.equal(visit.body.src, src);
    assert.equal(visit.body.is_bot, false);
  });
}

test('the footers, the home page tools line, the blog, the style pages, the sitemap and llms.txt link the quiz', () => {
  const home = read('../app/HomeClient.tsx');
  const chrome = read('../components/site/SiteChrome.tsx');
  const blog = read('../app/blog/page.tsx');
  const link = /href="\/tattoo-style-quiz"[^>]*>Tattoo style quiz</;
  for (const text of [home, chrome, blog]) assert.match(text.slice(text.indexOf('<footer'), text.indexOf('</footer>')), link);
  const tools = home.slice(home.indexOf('Free tools:'), home.indexOf('</p>', home.indexOf('Free tools:')));
  assert.match(tools, /href="\/tattoo-style-quiz"/);
  assert.match(blog, /href="\/tattoo-style-quiz"[\s\S]{0,400}Which tattoo style suits you\?/);
  const n = `${QUESTIONS.length}-question`;
  for (const p of ['../app/tattoo-styles/page.tsx', '../app/tattoo-styles/[style]/page.tsx']) {
    const text = read(p);
    assert.match(text, /href="\/tattoo-style-quiz"/, `${p} links the quiz`);
    assert.ok(text.includes(n), `${p} says ${n}`);
  }
  assert.match(read('../app/sitemap.ts'), /path: '\/tattoo-style-quiz'/);
  assert.doesNotMatch(read('../app/sitemap.ts'), /path: [`']\/tattoo-style-quiz\//, 'result pages stay out of the sitemap');
  assert.match(read('../app/llms.txt/route.ts'), /\/tattoo-style-quiz`/);
});
