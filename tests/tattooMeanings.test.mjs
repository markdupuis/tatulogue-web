// Tests for the tattoo meanings index (/tattoo-meanings, lib/tattooMeanings.js)
// and its symbol guides: every guide has its post, a sourced FAQ, a tracked
// app link with its own src, and links back to the index; the index is in the
// sitemap, llms.txt and both footers. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import { srcTag } from '../lib/appStoreLink.js';
import { MEANINGS, MEANINGS_PATH, MEANINGS_SRC, meaningPath, meaningSrc } from '../lib/tattooMeanings.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const post = (slug) => read(`../content/blog/${slug}.md`);
// The guides written for the index (snake came first, with store links that
// the post page already tags with its src).
const NEW_GUIDES = ['butterfly-tattoo-meaning', 'rose-tattoo-meaning', 'dragon-tattoo-meaning'];

test('every meaning entry has its blog post', () => {
  for (const m of MEANINGS) {
    assert.ok(existsSync(new URL(`../content/blog/${m.slug}.md`, import.meta.url)), `missing post for ${m.slug}`);
    assert.equal(meaningPath(m), `/blog/${m.slug}`);
    assert.ok(m.meanings.length > 0 && m.styles.length > 0, `${m.slug} needs meanings and styles`);
  }
  for (const slug of NEW_GUIDES) assert.ok(MEANINGS.some((m) => m.slug === slug), `${slug} not on the index`);
});

test('symbols and slugs are unique', () => {
  assert.equal(new Set(MEANINGS.map((m) => m.slug)).size, MEANINGS.length);
  assert.equal(new Set(MEANINGS.map((m) => m.symbol.toLowerCase())).size, MEANINGS.length);
});

test('each guide gets its own src, inside the worker token rule', () => {
  const srcs = MEANINGS.map(meaningSrc);
  assert.equal(new Set(srcs).size, srcs.length);
  for (const [i, m] of MEANINGS.entries()) {
    // The post page builds its src the same way (components/site/PostPage.tsx).
    assert.equal(srcs[i], srcTag('blog', m.slug));
    assert.match(srcs[i], /^[A-Za-z0-9_-]{1,48}$/);
  }
  assert.match(MEANINGS_SRC, /^[A-Za-z0-9_-]{1,48}$/);
  assert.ok(!srcs.includes(MEANINGS_SRC));
});

test('each new guide has a tracked in-post app link, an index link and a FAQ schema', () => {
  for (const slug of NEW_GUIDES) {
    const md = post(slug);
    const links = [...md.matchAll(/href="https:\/\/tatulogue\.com\/app\?src=([^"&]+)"/g)].map((m) => m[1]);
    assert.deepEqual(links, [`blog_${slug}`], `${slug}: one app link with its own src`);
    assert.match(md, /data-app-cta="post_inline"/);
    assert.match(md, /\]\(\/tattoo-meanings\)/, `${slug} links back to the index`);
    const faq = md.match(/\n```json\s*\n([\s\S]*?)\n```\s*$/);
    assert.ok(faq, `${slug} ends with a FAQ schema`);
    const schema = JSON.parse(faq[1]);
    assert.equal(schema['@type'], 'FAQPage');
    assert.equal(schema.mainEntity.length, 5);
    // The FAQ on the page and in the schema ask the same questions.
    for (const q of schema.mainEntity) assert.ok(md.includes(`### ${q.name}\n`), `${slug}: "${q.name}" not on the page`);
  }
});

test('each new guide cites outside sources and no hijacked-subdomain spam', () => {
  for (const slug of NEW_GUIDES) {
    const body = post(slug).split('\n```json')[0];
    const outside = new Set(
      [...body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => new URL(m[1]).hostname).filter((h) => !h.endsWith('tatulogue.com')),
    );
    assert.ok(outside.size >= 6, `${slug} cites only ${outside.size} outside sites`);
    assert.doesNotMatch(body, /smi\.engin\.umich\.edu|smc-aws-pub\.stanford\.edu|ftp\.dia\.ucla\.edu/);
  }
});

test('the index page uses its own src for every app link', () => {
  const page = read('../app/tattoo-meanings/page.tsx');
  assert.match(page, /const SRC = MEANINGS_SRC;/);
  assert.match(page, /smartLinkUrl\(SRC\)/);
  assert.match(page, /src=\{SRC\}/);
  assert.match(page, /qrSrc=\{SRC\}/);
  assert.match(page, /<SiteHeader source=\{SRC\}/);
  assert.doesNotMatch(page, /\/app\?src=|tatulogue\.com\/app/);
});

test('the meanings_index link is counted by the worker and sent on to a store', async () => {
  const logged = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  const res = await worker.fetch(
    new Request(`https://tatulogue.com/app?src=${MEANINGS_SRC}`, {
      headers: {
        'user-agent':
          'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
      },
    }),
    { ASSETS: { fetch: async () => new Response('asset') } },
  );
  assert.equal(res.status, 302);
  assert.match(res.headers.get('location') || '', /play\.google\.com/);
  const visit = logged.find((l) => l.url.endsWith('/rest/v1/app_link_visits'));
  assert.ok(visit, 'visit logged');
  assert.equal(visit.body.src, MEANINGS_SRC);
});

test('the index is in the sitemap, llms.txt, both footers and the blog index', () => {
  const home = read('../app/HomeClient.tsx');
  const chrome = read('../components/site/SiteChrome.tsx');
  const blog = read('../app/blog/page.tsx');
  const link = new RegExp(`href="${MEANINGS_PATH}"[^>]*>Tattoo meanings<`);
  assert.match(home.slice(home.indexOf('<footer'), home.indexOf('</footer>')), link);
  assert.match(chrome.slice(chrome.indexOf('<footer'), chrome.indexOf('</footer>')), link);
  assert.match(blog, /href="\/tattoo-meanings"/);
  assert.match(read('../app/sitemap.ts'), /path: '\/tattoo-meanings'/);
  assert.match(read('../app/llms.txt/route.ts'), /\/tattoo-meanings`/);
});

test('related posts link the new guides', () => {
  assert.match(post('japanese-tattoo-history-iconography'), /\(\/blog\/dragon-tattoo-meaning\)/);
  assert.match(post('american-traditional-tattoos'), /\(\/blog\/rose-tattoo-meaning\)/);
  assert.match(post('snake-tattoo-meaning'), /\(\/tattoo-meanings\)/);
});
