// Tests for the tattoo pain chart (lib/painChart.js, shown at
// /tattoo-pain-chart): every rating names a source with a link, the level is
// only the median of the sources' votes, every spot is drawn on the body map,
// the FAQ on the page and in its JSON-LD come from one list, and its app links
// reach the /app smart link with src=tool_pain. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  READ_ON,
  SOURCES,
  RATING_SOURCES,
  SPOTS,
  AREAS,
  LEVELS,
  REASONS,
  VOTE_RULE,
  vote,
  median,
  levelOf,
  scoreSpread,
  disagree,
  rankedSpots,
  unanimous,
  painFaq,
} from '../lib/painChart.js';

const page = readFileSync(new URL('../app/tattoo-pain-chart/page.tsx', import.meta.url), 'utf8');
const client = readFileSync(new URL('../app/tattoo-pain-chart/PainChart.tsx', import.meta.url), 'utf8');

test('READ_ON is a real date, not in the future', () => {
  assert.match(READ_ON, /^\d{4}-\d{2}-\d{2}$/);
  const d = new Date(`${READ_ON}T00:00:00Z`);
  assert.ok(!Number.isNaN(d.getTime()));
  assert.ok(d.getTime() <= Date.now());
});

test('every source has a name, title, kind, date, scale and an https link', () => {
  for (const [id, s] of Object.entries(SOURCES)) {
    for (const k of ['name', 'title', 'kind', 'dated', 'scale']) assert.ok(s[k], `${id}.${k}`);
    assert.match(s.href, /^https:\/\//, id);
  }
  for (const id of RATING_SOURCES) assert.ok(SOURCES[id], id);
});

test('every rating names a rating source, says how it is printed, and is either a group or a score out of 10', () => {
  for (const s of SPOTS) {
    assert.ok(s.ratings.length >= 1, s.id);
    const ids = s.ratings.map(r => r.source);
    assert.equal(new Set(ids).size, ids.length, `${s.id} repeats a source`);
    for (const r of s.ratings) {
      assert.ok(RATING_SOURCES.includes(r.source), `${s.id}: ${r.source}`);
      assert.ok(r.as, `${s.id}/${r.source} as`);
      assert.ok(Boolean(r.group) !== (r.score !== undefined), `${s.id}/${r.source}: group xor score`);
      if (r.group) assert.ok(['lower', 'middle', 'higher'].includes(r.group));
      for (const n of [].concat(r.score ?? [])) assert.ok(n >= 0 && n <= 10, `${s.id}/${r.source} ${n}`);
      // Numbers come only from the two sources that print them.
      if (r.score !== undefined) assert.ok(['removery', 'zensa'].includes(r.source), `${s.id}/${r.source}`);
      // A printed number shows in the text exactly as stored.
      if (r.score !== undefined)
        assert.match(r.as, new RegExp(`(^|[^\\d.])${[].concat(r.score).join('-').replace('.', '\\.')}(/10|$)`), `${s.id}/${r.source} ${r.as}`);
    }
  }
});

test('ratings read on the day are written down as printed', () => {
  const by = (spot, src) => SPOTS.find(s => s.id === spot).ratings.find(r => r.source === src);
  // Removery: "Pain Level" out of 10.
  assert.equal(by('outer-thigh', 'removery').score, 2);
  assert.equal(by('ribs', 'removery').score, 10);
  assert.equal(by('calf', 'removery').score, 10);
  assert.equal(by('forearm', 'removery').score, 7);
  assert.equal(by('upper-arm', 'removery').score, 6.5);
  assert.equal(by('sternum', 'removery').score, 8);
  // Zensa: "/10", often a range.
  assert.deepEqual(by('forearm', 'zensa').score, [2, 3]);
  assert.deepEqual(by('armpit', 'zensa').score, [9, 10]);
  assert.equal(by('spine', 'zensa').score, 9);
  // Healthline puts the stomach in its painful list and the chest in its less painful one.
  assert.equal(by('stomach', 'healthline').group, 'higher');
  assert.equal(by('chest', 'healthline').group, 'lower');
});

test('the vote rule: under 5 lower, 5 to 7 middle, 7.5 and up higher, ranges by their middle', () => {
  assert.equal(VOTE_RULE.middleFrom, 5);
  assert.equal(VOTE_RULE.higherFrom, 7.5);
  assert.equal(vote({ score: 2 }), 1);
  assert.equal(vote({ score: [4, 5] }), 1);
  assert.equal(vote({ score: 5 }), 2);
  assert.equal(vote({ score: 7 }), 2);
  assert.equal(vote({ score: [7, 8] }), 3);
  assert.equal(vote({ score: 6.5 }), 2);
  assert.equal(vote({ group: 'lower' }), 1);
  assert.equal(vote({ group: 'middle' }), 2);
  assert.equal(vote({ group: 'higher' }), 3);
});

test('median works on odd and even lists', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 3, 2, 1]), 1.5);
  assert.equal(median([]), null);
});

test('every spot lands on one of the five levels, and the level is the median of its votes', () => {
  assert.equal(LEVELS.length, 5);
  for (const s of SPOTS) {
    const l = levelOf(s);
    assert.ok(l, s.id);
    assert.equal(l.median, median(s.ratings.map(vote)), s.id);
  }
});

test('the levels the sources agree on come out where they should', () => {
  const id = x => SPOTS.find(s => s.id === x);
  assert.equal(levelOf(id('ribs')).id, 'high');
  assert.equal(levelOf(id('outer-thigh')).id, 'low');
  assert.equal(levelOf(id('calf')).id, 'low-moderate');
  assert.ok(unanimous(id('ribs'), 'higher'));
  assert.ok(unanimous(id('outer-thigh'), 'lower'));
  assert.ok(disagree(id('calf')));
  assert.ok(!disagree(id('ribs')));
  assert.deepEqual(scoreSpread(id('forearm')), { low: 2, high: 7 });
  assert.equal(scoreSpread(id('neck')), null);
});

test('ranked spots go from most to least painful', () => {
  const r = rankedSpots();
  assert.equal(r.length, SPOTS.length);
  for (let i = 1; i < r.length; i++) assert.ok(levelOf(r[i - 1]).median >= levelOf(r[i]).median, r[i].id);
});

test('every spot has an area, reasons and a why that names a source; every spot is on the body map', () => {
  for (const s of SPOTS) {
    assert.ok(AREAS.includes(s.area), s.id);
    assert.ok(s.reasons.length >= 1, s.id);
    for (const r of s.reasons) assert.ok(REASONS[r], `${s.id}/${r}`);
    assert.ok(RATING_SOURCES.some(src => s.why.includes(SOURCES[src].name)), `${s.id} why names no source`);
    assert.ok(s.views.length >= 1, s.id);
    assert.match(client, new RegExp(`spot: '${s.id}'`), `${s.id} is not drawn`);
    // The views a spot claims match where the map draws it.
    const front = client.slice(client.indexOf('const LIMBS'), client.indexOf('const BACK'));
    const back = client.slice(client.indexOf('const LIMBS'), client.indexOf('const FRONT')) + client.slice(client.indexOf('const BACK'), client.indexOf('function ShapeEl'));
    assert.equal(front.includes(`spot: '${s.id}'`), s.views.includes('front'), `${s.id} front`);
    assert.equal(back.includes(`spot: '${s.id}'`), s.views.includes('back'), `${s.id} back`);
  }
  // No shape on the map points at a spot that doesn't exist.
  for (const m of client.matchAll(/spot: '([a-z-]+)'/g)) assert.ok(SPOTS.some(s => s.id === m[1]), m[1]);
});

test('the FAQ is non-empty, has no unfilled values, and states the numbers the data holds', () => {
  const faq = painFaq();
  assert.ok(faq.length >= 5);
  for (const { q, a } of faq) {
    assert.ok(q.endsWith('?'), q);
    assert.doesNotMatch(a, /undefined|NaN|null|\$\{|\[object/, q);
  }
  const scores = SPOTS.flatMap(s => s.ratings.flatMap(r => [].concat(r.score ?? [])));
  const scale = faq.find(f => /1 to 10/.test(f.q)).a;
  assert.match(scale, new RegExp(`from ${Math.min(...scores)} out of 10`));
  assert.match(scale, new RegExp(`to ${Math.max(...scores)} out of 10`));
  assert.match(faq[0].a, /the ribs/);
  assert.match(faq[1].a, /^The outer thigh/);
});

test('the page shows the FAQ and its JSON-LD from the same list', () => {
  assert.match(page, /const faq = painFaq\(\);/);
  assert.match(page, /faqSchema\(faq\)/);
  assert.match(page, /faq\.map\(item =>/);
  assert.match(page, /\{item\.q\}/);
  assert.match(page, /\{item\.a\}/);
});

test('the page says pain varies and is not medical advice', () => {
  assert.match(page, /Pain varies from\s+person to person/);
  assert.match(page, /not medical advice/);
  assert.match(client, /Pain varies from person to person/);
});

test('every app link on the page uses src=tool_pain', () => {
  assert.match(page, /const SRC = 'tool_pain';/);
  assert.match(page, /smartLinkUrl\(SRC\)/);
  assert.match(page, /src=\{SRC\}/);
  assert.match(page, /qrSrc=\{SRC\}/);
  assert.match(page, /<SiteHeader source=\{SRC\}/);
  assert.match(client, /href=\{appHref\}/);
  assert.doesNotMatch(page + client, /tool_cost/);
  // No app link is written out by hand with another src.
  assert.doesNotMatch(page + client, /\/app\?src=|tatulogue\.com\/app/);
  assert.doesNotMatch(page + client, /data-app-cta="(?!tool_pain)/);
});

test('the tool_pain link is counted by the worker and sent on to a store', async () => {
  const logged = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  const res = await worker.fetch(
    new Request('https://tatulogue.com/app?src=tool_pain', {
      headers: {
        'user-agent':
          'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
      },
    }),
    { ASSETS: { fetch: async () => new Response('asset') } },
  );
  assert.equal(res.status, 302);
  assert.match(res.headers.get('location') || '', /play\.google\.com/);
  const visit = logged.find(l => l.url.endsWith('/rest/v1/app_link_visits'));
  assert.ok(visit, 'visit logged');
  assert.equal(visit.body.src, 'tool_pain');
});

test('both footers, the sitemap, llms.txt, the cost calculator and the pain posts link the chart', () => {
  const home = readFileSync(new URL('../app/HomeClient.tsx', import.meta.url), 'utf8');
  const chrome = readFileSync(new URL('../components/site/SiteChrome.tsx', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../app/sitemap.ts', import.meta.url), 'utf8');
  const llms = readFileSync(new URL('../app/llms.txt/route.ts', import.meta.url), 'utf8');
  const cost = readFileSync(new URL('../app/tattoo-cost-calculator/page.tsx', import.meta.url), 'utf8');
  const link = /href="\/tattoo-pain-chart"[^>]*>Tattoo pain chart</;
  assert.match(home.slice(home.indexOf('<footer'), home.indexOf('</footer>')), link);
  assert.match(chrome.slice(chrome.indexOf('<footer'), chrome.indexOf('</footer>')), link);
  assert.match(sitemap, /path: '\/tattoo-pain-chart'/);
  assert.match(llms, /\/tattoo-pain-chart`/);
  assert.match(cost, /href="\/tattoo-pain-chart"/);
  assert.match(page, /href="\/tattoo-cost-calculator"/);
  assert.match(page, /href="\/blog\/tattoo-pain-chart"/);
  for (const post of ['tattoo-pain-chart', 'tattoo-placement-guide', 'first-tattoo-guide']) {
    const md = readFileSync(new URL(`../content/blog/${post}.md`, import.meta.url), 'utf8');
    assert.match(md, /\]\(\/tattoo-pain-chart\)/, post);
  }
});
