// The Spanish (Mexico) tattoo meanings: the index at /significado-de-los-tatuajes
// (lib/tattooMeaningsEs.js) and its guides. Every guide is an es-MX post that
// translates an English guide, sends app taps through /app under its own src
// with cc=mx, ends with a Spanish FAQ schema, and links back to the index;
// English and Spanish name each other with hreflang; the Spanish posts link
// the index. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import matter from 'gray-matter';
import worker from '../src/worker.js';
import { MEANINGS } from '../lib/tattooMeanings.js';
import {
  MEANINGS_ES,
  MEANINGS_ES_PATH,
  MEANINGS_ES_SRC,
  meaningEsAppHref,
  meaningEsPath,
  postLanguages,
} from '../lib/tattooMeaningsEs.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const post = (slug) => read(`../content/blog/${slug}.md`);
// Same rule as srcParam in src/worker.js: anything else is logged as "direct".
const SAFE_TOKEN = /^[A-Za-z0-9_-]{1,48}$/;

test('every Spanish guide has its es-MX post and translates a listed English guide', () => {
  assert.equal(MEANINGS_ES.length, 3);
  for (const m of MEANINGS_ES) {
    assert.ok(existsSync(new URL(`../content/blog/${m.slug}.md`, import.meta.url)), `missing post for ${m.slug}`);
    assert.equal(matter(post(m.slug)).data.lang, 'es-MX', m.slug);
    assert.ok(MEANINGS.some((e) => e.slug === m.en), `${m.slug}: ${m.en} is not an English guide`);
    assert.equal(meaningEsPath(m), `/blog/${m.slug}`);
    assert.ok(m.meanings.length > 0 && m.styles.length > 0);
  }
  assert.equal(new Set(MEANINGS_ES.map((m) => m.slug)).size, MEANINGS_ES.length);
  assert.equal(new Set(MEANINGS_ES.map((m) => m.en)).size, MEANINGS_ES.length);
});

test('each guide and the index have their own src, inside the worker token rule', () => {
  const srcs = [MEANINGS_ES_SRC, ...MEANINGS_ES.map((m) => m.src)];
  assert.equal(new Set(srcs).size, srcs.length);
  for (const s of srcs) assert.match(s, SAFE_TOKEN);
  // Not the English pages' srcs.
  for (const m of MEANINGS_ES) assert.ok(!srcs.includes(`blog_${m.en}`));
  assert.ok(!srcs.includes('meanings_index'));
});

test('each guide sends its one in-post app link through /app with its src and cc=mx', () => {
  for (const m of MEANINGS_ES) {
    const body = matter(post(m.slug)).content;
    const links = [...body.matchAll(/href="(\/app\?[^"]+)"([^>]*)>/g)];
    assert.equal(links.length, 1, `${m.slug}: one in-post app link`);
    const [, href, rest] = links[0];
    assert.equal(href.replaceAll('&amp;', '&'), meaningEsAppHref(m));
    const params = new URLSearchParams(href.slice('/app?'.length).replaceAll('&amp;', '&'));
    assert.equal(params.get('src'), m.src);
    assert.equal(params.get('cc'), 'mx', 'Mexican App Store');
    assert.match(rest, /data-app-cta="post_inline"/);
    // No store links that skip the count, and no other page's src.
    assert.doesNotMatch(body, /apps\.apple\.com|play\.google\.com|tatulogue\.com\/app/);
    for (const other of MEANINGS_ES) if (other !== m) assert.doesNotMatch(body, new RegExp(other.src));
  }
});

test('each guide links the Spanish index, the other Spanish pages, and ends with a Spanish FAQ schema', () => {
  for (const m of MEANINGS_ES) {
    const md = post(m.slug);
    assert.match(md, /\]\(\/significado-de-los-tatuajes\)/, `${m.slug} links the index`);
    assert.match(md, /\]\(\/blog\/cuanto-cuesta-un-tatuaje-en-mexico\)/);
    assert.match(md, /\]\(\/blog\/cuidados-de-un-tatuaje-nuevo\)/);
    const faq = md.match(/\n```json\s*\n([\s\S]*?)\n```\s*$/);
    assert.ok(faq, `${m.slug} ends with a FAQ schema`);
    const schema = JSON.parse(faq[1]);
    assert.equal(schema['@type'], 'FAQPage');
    assert.equal(schema.inLanguage, 'es-MX');
    const visible = md.slice(md.indexOf('## Preguntas frecuentes'), md.indexOf('```json'));
    assert.deepEqual(
      schema.mainEntity.map((q) => q.name),
      [...visible.matchAll(/^### (.+)$/gm)].map((x) => x[1]),
      `${m.slug}: FAQ data and visible questions match`,
    );
    for (const q of schema.mainEntity) assert.ok(q.acceptedAnswer.text.length > 40, q.name);
  }
});

test('each guide cites outside sources, Spanish ones among them, and marks English-only links', () => {
  for (const m of MEANINGS_ES) {
    const body = post(m.slug).split('\n```json')[0];
    const links = [...body.matchAll(/\]\((https?:\/\/[^)\s]+)\)( \(en inglés\))?/g)];
    const hosts = new Set(links.map((l) => new URL(l[1]).hostname));
    assert.ok(hosts.size >= 6, `${m.slug} cites only ${hosts.size} outside sites`);
    // At least three Spanish-language sources per guide.
    const spanish = links.filter((l) => !l[2]);
    assert.ok(new Set(spanish.map((l) => l[1])).size >= 3, `${m.slug}: Spanish sources`);
    assert.doesNotMatch(body, /smi\.engin\.umich\.edu|smc-aws-pub\.stanford\.edu|ftp\.dia\.ucla\.edu/);
  }
});

test('English and Spanish guides name each other with hreflang', () => {
  for (const m of MEANINGS_ES) {
    const en = `https://tatulogue.com/blog/${m.en}`;
    const es = `https://tatulogue.com/blog/${m.slug}`;
    const want = { 'en-US': en, 'es-MX': es, 'x-default': en };
    assert.deepEqual(postLanguages(m.slug), want);
    assert.deepEqual(postLanguages(m.en), want);
  }
  assert.equal(postLanguages('snake-tattoo-meaning'), undefined);
  assert.equal(postLanguages('cuidados-de-un-tatuaje-nuevo'), undefined);
  assert.match(read('../components/site/postMetadata.ts'), /postLanguages\(post\.slug\)/);
});

test('the Spanish index uses its own src, cc=mx, Spanish labels and an hreflang pair', () => {
  const page = read('../app/significado-de-los-tatuajes/page.tsx');
  assert.match(page, /const SRC = MEANINGS_ES_SRC;/);
  assert.match(page, /const APP_HREF = `\/app\?src=\$\{SRC\}&cc=mx`;/);
  assert.match(page, /<SiteHeader source=\{SRC\}/);
  assert.match(page, /src=\{SRC\}/);
  assert.match(page, /qrSrc=\{SRC\}/);
  assert.match(page, /appStoreCountry="mx"/);
  assert.match(page, /<article lang="es-MX">/);
  assert.match(page, /'es-MX': MEANINGS_ES_URL/);
  assert.doesNotMatch(page, /tatulogue\.com\/app|smartLinkUrl/);
  const en = read('../app/tattoo-meanings/page.tsx');
  assert.match(en, /'es-MX': MEANINGS_ES_URL/);
  assert.match(en, /href=\{MEANINGS_ES_PATH\}/);
});

test('the Spanish index src is counted by the worker and sent to the Mexican App Store', async () => {
  const logged = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  for (const src of [MEANINGS_ES_SRC, ...MEANINGS_ES.map((m) => m.src)]) {
    const res = await worker.fetch(
      new Request(`https://tatulogue.com/app?src=${src}&cc=mx`, {
        headers: {
          'user-agent':
            'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
        },
      }),
      { ASSETS: { fetch: async () => new Response('asset') }, IPHONE_WEB_FIRST: false /* store routing with the iPhone switch off; tests/worker.test.mjs checks it on */ },
    );
    assert.equal(res.status, 302);
    assert.match(res.headers.get('location') || '', /apps\.apple\.com\/mx\//, src);
    const visit = logged.filter((l) => l.url.endsWith('/rest/v1/app_link_visits')).pop();
    assert.ok(visit, 'visit logged');
    assert.equal(visit.body.src, src);
  }
});

test('the Spanish index is in the sitemap and llms.txt, and the Spanish posts link it', () => {
  assert.match(read('../app/sitemap.ts'), /path: '\/significado-de-los-tatuajes'/);
  assert.match(read('../app/llms.txt/route.ts'), /\/significado-de-los-tatuajes`/);
  for (const slug of ['cuanto-cuesta-un-tatuaje-en-mexico', 'cuidados-de-un-tatuaje-nuevo']) {
    assert.match(post(slug), new RegExp(`\\]\\(${MEANINGS_ES_PATH}\\)`), slug);
  }
});
