// Tests for the tattoo cost calculator (lib/costEstimator.js, shown at
// /tattoo-cost-calculator): every figure names a source with a link, the
// formula only combines the printed ranges, the FAQ on the page and in its
// JSON-LD come from one list, and its app links reach the /app smart link
// with src=tool_cost. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  READ_ON,
  SOURCES,
  SIZES,
  COLOUR,
  MINIMUMS,
  PLACEMENTS,
  SHOP_RATES,
  MEXICO,
  MX_READ_ON,
  STYLES,
  DETAILS,
  median,
  typicalRange,
  fullSpread,
  estimate,
  costFaq,
  regionFromQuery,
} from '../lib/costEstimator.js';

const page = readFileSync(new URL('../app/tattoo-cost-calculator/page.tsx', import.meta.url), 'utf8');
const client = readFileSync(new URL('../app/tattoo-cost-calculator/CostCalculator.tsx', import.meta.url), 'utf8');

test('READ_ON is a real date, not in the future', () => {
  assert.match(READ_ON, /^\d{4}-\d{2}-\d{2}$/);
  const d = new Date(`${READ_ON}T00:00:00Z`);
  assert.ok(!Number.isNaN(d.getTime()));
  assert.ok(d.getTime() <= Date.now());
});

test('every source has a name, a place, a kind, a date line and an https link', () => {
  for (const [id, s] of Object.entries(SOURCES)) {
    for (const k of ['name', 'where', 'kind', 'dated']) assert.ok(s[k], `${id}.${k}`);
    assert.match(s.href, /^https:\/\//, id);
  }
});

test('every figure points at a known source', () => {
  const ids = [
    ...SIZES.flatMap(s => [...s.quotes.map(q => q.source), ...s.time.map(t => t.source)]),
    ...COLOUR.quotes.map(q => q.source),
    ...MINIMUMS.quotes.map(q => q.source),
    ...SHOP_RATES.map(r => r.source),
  ];
  for (const id of ids) assert.ok(SOURCES[id], `unknown source ${id}`);
});

test('size quotes are sane: low below high, at least three sources a size, one quote per source', () => {
  for (const s of SIZES) {
    assert.ok(s.quotes.length >= 3, `${s.id} has ${s.quotes.length} sources`);
    const ids = s.quotes.map(q => q.source);
    assert.equal(new Set(ids).size, ids.length, `${s.id} repeats a source`);
    for (const q of s.quotes) {
      assert.ok(q.low > 0, `${s.id}/${q.source} low`);
      if (q.high !== null) assert.ok(q.high > q.low, `${s.id}/${q.source} high`);
    }
  }
});

test('median works on odd and even lists and skips nulls', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([5, null, 1]), 3);
  assert.equal(median([]), null);
});

test('the typical range sits inside what the sources print, and grows with size', () => {
  let prev = { low: 0, high: 0 };
  for (const s of SIZES) {
    const t = typicalRange(s);
    const sp = fullSpread(s);
    assert.ok(t.low >= sp.low && t.high <= sp.high, `${s.id} outside the printed spread`);
    assert.ok(t.low < t.high, s.id);
    assert.ok(t.low >= prev.low && t.high >= prev.high, `${s.id} is cheaper than the size before it`);
    prev = t;
  }
});

test('colour uses the smallest and largest printed premium, and raises both ends', () => {
  assert.equal(COLOUR.lowPct, Math.min(...COLOUR.quotes.map(q => q.low)));
  assert.equal(COLOUR.highPct, Math.max(...COLOUR.quotes.map(q => q.high)));
  for (const s of SIZES) {
    const bw = estimate({ size: s.id, placement: 'arm' });
    const c = estimate({ size: s.id, placement: 'arm', colour: true });
    assert.ok(c.low >= bw.low && c.high > bw.high, s.id);
  }
});

test('detail splits the range: simple is the lower half, detailed the upper half', () => {
  const s = SIZES.find(x => x.id === 'medium');
  const t = typicalRange(s);
  const mid = (t.low + t.high) / 2;
  const simple = estimate({ size: 'medium', placement: 'arm', detail: 'simple' });
  const detailed = estimate({ size: 'medium', placement: 'arm', detail: 'detailed' });
  assert.equal(simple.low, Math.round(t.low / 10) * 10);
  assert.equal(simple.high, Math.round(mid / 10) * 10);
  assert.equal(detailed.low, Math.round(mid / 10) * 10);
  assert.equal(detailed.high, Math.round(t.high / 10) * 10);
});

test('no result is under the shop minimum for its spot, and hard spots use the higher one', () => {
  for (const s of SIZES)
    for (const p of PLACEMENTS)
      for (const d of DETAILS)
        for (const colour of [false, true]) {
          const e = estimate({ size: s.id, placement: p.id, detail: d.id, colour });
          const floor = p.hard ? MINIMUMS.hard : MINIMUMS.standard;
          assert.ok(e.low >= floor && e.high >= e.low, `${s.id}/${p.id}/${d.id}/${colour}`);
        }
  const tinyHands = estimate({ size: 'tiny', placement: 'hands', detail: 'simple' });
  assert.equal(tinyHands.low, MINIMUMS.hard);
});

test('placement changes nothing above the minimum, as no source prints a percentage', () => {
  const arm = estimate({ size: 'large', placement: 'arm', colour: true });
  for (const p of PLACEMENTS) {
    const e = estimate({ size: 'large', placement: p.id, colour: true });
    assert.equal(e.low, arm.low);
    assert.equal(e.high, arm.high);
  }
});

// Mexico takes the middle of two national guides, Cronoshare and Finan.mx, as
// read on MX_READ_ON: halfway between their low ends and between their high ends.
const mid = (a, b) => (a + b) / 2;
const r50 = n => Math.round(n / 50) * 50;

test('Mexico uses the middle of Cronoshare and Finan.mx, as printed, in pesos, for every size', () => {
  for (const s of SIZES) {
    const mx = MEXICO.sizes[s.id];
    const fin = MEXICO.finan[s.id];
    assert.ok(mx, `no Cronoshare tier for ${s.id}`);
    assert.ok(fin, `no Finan.mx tier for ${s.id}`);
    const pair = mx.bw || mx.any;
    const e = estimate({ size: s.id, placement: 'arm', region: 'mx' });
    assert.equal(e.currency, 'MXN');
    assert.equal(e.sourceTier, mx.as);
    assert.deepEqual(e.quotes.map(q => q.source), ['cronoshare', 'finan']);
    assert.deepEqual([e.steps[0].range.low, e.steps[0].range.high], [mid(pair[0], fin.any[0]), mid(pair[1], fin.any[1])]);
    assert.equal(e.low, r50(Math.max(mid(pair[0], fin.any[0]), MEXICO.minimum)));
    assert.equal(e.high, r50(Math.max(mid(pair[1], fin.any[1]), MEXICO.minimum)));
    // Colour takes Cronoshare's own colour range; Finan.mx prints no colour split.
    const c = estimate({ size: s.id, placement: 'arm', region: 'mx', colour: true });
    assert.equal(c.colourMissing, !mx.colour);
    if (mx.colour) assert.deepEqual([c.quotes[0].low, c.quotes[0].high], mx.colour);
    assert.deepEqual([c.quotes[1].low, c.quotes[1].high], fin.any);
  }
  // Cronoshare's arm figures: "medio brazo" 4,000 to 6,000, "todo el brazo" 7,000 to 9,500, no colour split.
  assert.deepEqual(MEXICO.sizes['half-sleeve'].any, [4000, 6000]);
  assert.deepEqual(MEXICO.sizes['full-sleeve'].any, [7000, 9500]);
  // Finan.mx's table, as printed.
  assert.deepEqual(MEXICO.finan.tiny.any, [800, 1800]);
  assert.deepEqual(MEXICO.finan.medium.any, [2000, 5000]);
  assert.deepEqual(MEXICO.finan.large.any, [6000, 12000]);
  assert.deepEqual(MEXICO.finan['full-sleeve'].any, [15000, 35000]);
  assert.equal(MEXICO.finan['full-sleeve'].plus, true);
  // The numbers a reader sees for a black-and-grey piece of typical detail on the arm.
  const seen = id => {
    const e = estimate({ size: id, placement: 'arm', region: 'mx' });
    return [e.low, e.high];
  };
  assert.deepEqual(seen('tiny'), [750, 2400]);
  assert.deepEqual(seen('medium'), [1700, 5300]);
  assert.deepEqual(seen('full-sleeve'), [11000, 22250]);
  assert.equal(estimate({ size: 'full-sleeve', placement: 'arm', region: 'mx' }).openEnded, true);
  assert.ok(SOURCES.finan.href.startsWith('https://finan.mx/'));
  assert.equal(SOURCES.finan.readOn, MX_READ_ON);
  assert.equal(SOURCES.cronoshare.readOn, MX_READ_ON);
});

test('Mexico back pieces use Cronoshare back prices, not its arm price', () => {
  // "entre $2,000 MXN y $5,000 MXN por un tatuaje a color para toda la espalda"
  const full = estimate({ size: 'full-sleeve', placement: 'back', region: 'mx', colour: true });
  assert.equal(full.sourceTier, 'Toda la espalda');
  assert.deepEqual([full.quotes[0].low, full.quotes[0].high], [2000, 5000]);
  assert.equal(full.low, mid(2000, 15000));
  assert.equal(full.high, mid(5000, 35000));
  assert.equal(full.colourApplied, true);
  // It prints no black-and-grey whole-back figure: the colour one is used, and flagged.
  const fullBw = estimate({ size: 'full-sleeve', placement: 'back', region: 'mx' });
  assert.deepEqual([fullBw.quotes[0].low, fullBw.quotes[0].high], [2000, 5000]);
  assert.equal(fullBw.colourOnly, true);
  // "Si el tatuaje es de tamaño pequeño o mediano ... en torno a $800 MXN y $1,600 MXN"
  for (const size of ['tiny', 'small', 'medium']) {
    for (const colour of [false, true]) {
      const e = estimate({ size, placement: 'back', region: 'mx', colour });
      assert.deepEqual([e.quotes[0].low, e.quotes[0].high], [800, 1600], size);
      assert.equal(e.ink, 'any');
      const fin = MEXICO.finan[size].any;
      assert.equal(e.low, r50(mid(800, fin[0])), size);
      assert.equal(e.high, r50(mid(1600, fin[1])), size);
    }
  }
  // No back figure for a large piece: the table's "Tatuaje grande" stays.
  const large = estimate({ size: 'large', placement: 'back', region: 'mx' });
  assert.equal(large.sourceTier, 'Tatuaje grande');
  // The arm stays on "Todo el brazo".
  assert.equal(estimate({ size: 'full-sleeve', placement: 'arm', region: 'mx' }).sourceTier, 'Todo el brazo');
});

test('Mexico never shows less than Cronoshare prints for the spot', () => {
  assert.equal(MEXICO.floors.hands.min, 800);
  assert.equal(MEXICO.floors.feet.min, 1200);
  assert.equal(MEXICO.floors.head.min, 2500);
  for (const s of SIZES)
    for (const p of PLACEMENTS)
      for (const d of DETAILS)
        for (const colour of [false, true]) {
          const e = estimate({ size: s.id, placement: p.id, detail: d.id, colour, region: 'mx' });
          const floor = Math.max(MEXICO.minimum, MEXICO.floors[p.id]?.min ?? 0);
          assert.ok(e.low >= floor && e.high >= e.low, `${s.id}/${p.id}/${d.id}/${colour}`);
          assert.equal(e.floor, floor);
        }
  // A tiny, simple face piece starts at the face figure.
  const face = estimate({ size: 'tiny', placement: 'head', detail: 'simple', region: 'mx' });
  assert.equal(face.low, 2500);
  assert.equal(face.high, 2500);
  const hands = estimate({ size: 'tiny', placement: 'hands', detail: 'simple', region: 'mx' });
  assert.equal(hands.low, 800);
  const feet = estimate({ size: 'tiny', placement: 'feet', detail: 'simple', region: 'mx' });
  assert.equal(feet.low, 1200);
  // Elbows and knees have no figure of their own: the guides' middle, never under MX$700.
  const knee = estimate({ size: 'tiny', placement: 'joints', detail: 'simple', region: 'mx' });
  assert.equal(knee.low, r50(Math.max(mid(700, 800), MEXICO.minimum)));
});

test('the page no longer says Cronoshare has no back price', () => {
  assert.doesNotMatch(client, /none for back pieces/);
  assert.match(client, /floorSource/);
  for (const p of MEXICO.placements) assert.match(p.text, /\$[\d,]+ MXN/);
  assert.ok(MEXICO.placements.some(p => /espalda/i.test(p.as)));
});

test('style never changes the numbers', () => {
  // estimate() takes no style; the page only uses a style to suggest a detail level.
  for (const st of STYLES) assert.ok(DETAILS.some(d => d.id === st.detail), st.id);
  assert.doesNotMatch(readFileSync(new URL('../lib/costEstimator.js', import.meta.url), 'utf8'), /estimate\(\{[^}]*style/);
});

test('the FAQ is non-empty and has no unfilled numbers', () => {
  const faq = costFaq();
  assert.ok(faq.length >= 4);
  for (const { q, a } of faq) {
    assert.ok(q.endsWith('?'), q);
    assert.doesNotMatch(a, /undefined|NaN|null|\$\{/, q);
  }
});

test('the page shows the FAQ and its JSON-LD from the same list', () => {
  assert.match(page, /const faq = costFaq\(\);/);
  assert.match(page, /faqSchema\(faq\)/);
  assert.match(page, /faq\.map\(item =>/);
  assert.match(page, /\{item\.q\}/);
  assert.match(page, /\{item\.a\}/);
});

test('every app link on the page uses src=tool_cost', () => {
  assert.match(page, /const SRC = 'tool_cost';/);
  assert.match(page, /smartLinkUrl\(SRC\)/);
  assert.match(page, /src=\{SRC\}/);
  assert.match(page, /qrSrc=\{SRC\}/);
  assert.match(page, /<SiteHeader source=\{SRC\}/);
  assert.match(client, /href=\{appHref\}/);
});

test('the tool_cost link is counted by the worker and sent on to a store', async () => {
  const logged = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  const res = await worker.fetch(
    new Request('https://tatulogue.com/app?src=tool_cost', {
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
  assert.equal(visit.body.src, 'tool_cost');
  assert.equal(visit.body.is_bot, false);
});

test('both footers, the sitemap and the price posts link the calculator', () => {
  const home = readFileSync(new URL('../app/HomeClient.tsx', import.meta.url), 'utf8');
  const chrome = readFileSync(new URL('../components/site/SiteChrome.tsx', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../app/sitemap.ts', import.meta.url), 'utf8');
  const link = /href="\/tattoo-cost-calculator"[^>]*>Tattoo cost calculator</;
  assert.match(home.slice(home.indexOf('<footer'), home.indexOf('</footer>')), link);
  assert.match(chrome.slice(chrome.indexOf('<footer'), chrome.indexOf('</footer>')), link);
  assert.match(sitemap, /path: '\/tattoo-cost-calculator'/);
  for (const post of [
    'how-much-do-tattoos-cost',
    'how-tattoo-artists-price-tattoos',
    'charging-for-tattoo-draw-time',
    'laser-tattoo-removal-guide',
  ]) {
    const md = readFileSync(new URL(`../content/blog/${post}.md`, import.meta.url), 'utf8');
    assert.match(md, /\]\(\/tattoo-cost-calculator\)/, post);
  }
});

test('?region=mx opens the calculator on México, and nothing else changes the default', () => {
  assert.equal(regionFromQuery('?region=mx'), 'mx');
  assert.equal(regionFromQuery('?region=MX&utm_source=x'), 'mx');
  assert.equal(regionFromQuery('?region=us'), 'us');
  assert.equal(regionFromQuery('?region=mex'), null);
  assert.equal(regionFromQuery(''), null);
  assert.equal(regionFromQuery(undefined), null);
  assert.match(client, /regionFromQuery\(window\.location\.search\)/);
});

test('the Spanish Mexico price post is marked es-MX, quotes Cronoshare as the calculator does, and links the Spanish calculator and the app', () => {
  const md = readFileSync(new URL('../content/blog/cuanto-cuesta-un-tatuaje-en-mexico.md', import.meta.url), 'utf8');
  assert.match(md, /^lang: es-MX$/m);
  assert.match(md, /\]\(\/calculadora-de-precio-de-tatuajes\)/);
  assert.ok(md.includes(SOURCES.finan.href));
  // Its own /app src, which the worker accepts, and the Mexican App Store.
  const app = md.match(/\]\((\/app\?src=([^)&]+)&cc=mx)\)/);
  assert.ok(app, 'tracked app link');
  assert.match(app[2], /^[A-Za-z0-9_-]{1,48}$/);
  assert.ok(md.includes(SOURCES.cronoshare.href));
  const fmt = n => `$${n.toLocaleString('en-US')}`;
  const row = (label, a, b) => `| ${label} | ${fmt(a[0])} – ${fmt(a[1])} | ${b ? `${fmt(b[0])} – ${fmt(b[1])}` : '—'} |`;
  const { sizes } = MEXICO;
  for (const line of [
    row('Pequeño', sizes.small.bw, sizes.small.colour),
    row('Mediano', sizes.medium.bw, sizes.medium.colour),
    row('Grande', sizes.large.bw, sizes.large.colour),
    row('Medio brazo', sizes['half-sleeve'].any),
    row('Brazo completo', sizes['full-sleeve'].any),
  ]) {
    assert.ok(md.includes(line), line);
  }
});
