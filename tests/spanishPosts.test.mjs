// The Spanish posts for Mexico: the price page and the aftercare guide.
// They link each other, carry lang es-MX, send app taps through the /app
// smart link under their own src, and the aftercare guide links only to the
// health, government and law pages its claims rest on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import matter from 'gray-matter';

const read = (slug) => readFileSync(new URL(`../content/blog/${slug}.md`, import.meta.url), 'utf8');
const PRICE = 'cuanto-cuesta-un-tatuaje-en-mexico';
const CARE = 'cuidados-de-un-tatuaje-nuevo';

// Same rule as srcParam in src/worker.js: anything else is logged as "direct".
const SAFE_TOKEN = /^[A-Za-z0-9_-]{1,48}$/;

test('both Spanish posts are marked es-MX', () => {
  for (const slug of [PRICE, CARE]) {
    assert.equal(matter(read(slug)).data.lang, 'es-MX', slug);
  }
});

test('the price page and the aftercare guide link each other', () => {
  assert.match(read(PRICE), new RegExp(`\\]\\(/blog/${CARE}\\)`));
  assert.match(read(CARE), new RegExp(`\\]\\(/blog/${PRICE}\\)`));
});

test('the aftercare guide sends app taps through /app under its own src', () => {
  const body = matter(read(CARE)).content;
  const links = [...body.matchAll(/href="(\/app\?[^"]+)"([^>]*)>/g)];
  assert.equal(links.length, 1, 'one in-post app link');
  const [, href, rest] = links[0];
  const params = new URLSearchParams(href.slice('/app?'.length).replaceAll('&amp;', '&'));
  assert.equal(params.get('src'), 'es_cuidados_tatuaje_mx');
  assert.match(params.get('src'), SAFE_TOKEN);
  assert.equal(params.get('cc'), 'mx', 'Mexican App Store');
  assert.match(rest, /data-app-cta="post_inline"/);
  // Its src is its own, not the price page's.
  assert.doesNotMatch(body, /src=es_precio_tatuaje_mx/);
  // No store links that skip the count.
  assert.doesNotMatch(body, /apps\.apple\.com|play\.google\.com/);
});

test('the aftercare guide links only to the sources its claims rest on', () => {
  const body = matter(read(CARE)).content;
  const allowed = new Set([
    'health.clevelandclinic.org',
    'www.mayoclinic.org',
    'www.aad.org',
    'www.fda.gov',
    'www.nemours.org',
    'cevece.edomex.gob.mx',
    'www.imss.gob.mx',
    'www.gob.mx',
    'mexico.justia.com',
  ]);
  const hosts = [...body.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)].map((m) => new URL(m[1]).host);
  assert.ok(hosts.length > 10);
  for (const host of hosts) assert.ok(allowed.has(host), host);
});

test('the aftercare guide no longer hedges on petroleum jelly', () => {
  const body = read(CARE);
  assert.doesNotMatch(body, /opiniones divididas/);
  assert.match(body, /### ¿Vaselina en un tatuaje nuevo\?\n\nNo\./);
});

test('the aftercare FAQ data matches the visible questions', () => {
  const body = read(CARE);
  const json = JSON.parse(body.match(/```json\n([\s\S]+?)\n```/)[1]);
  assert.equal(json['@type'], 'FAQPage');
  assert.equal(json.inLanguage, 'es-MX');
  const faq = body.slice(body.indexOf('## Preguntas frecuentes'));
  const visible = [...faq.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
  assert.deepEqual(json.mainEntity.map((q) => q.name), visible);
  for (const q of json.mainEntity) assert.ok(q.acceptedAnswer.text.length > 40, q.name);
});
