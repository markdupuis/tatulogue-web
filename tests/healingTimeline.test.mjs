// Tests for the tattoo healing timeline (lib/healingTimeline.js, shown at
// /tattoo-healing-timeline): every line names a source with a link, the
// stages cover every day with no gap or overlap, the day maths holds across
// months and leap years, the warning signs the brief asked for are there, the
// FAQ on the page and in its JSON-LD come from one list, its app links reach
// the /app smart link with src=tool_heal, and the aftercare posts link it.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  READ_ON,
  SOURCES,
  STAGES,
  WARNINGS,
  warningLines,
  daysSince,
  localToday,
  dateDaysBefore,
  stageFor,
  dayLabel,
  citedSources,
  healingFaq,
} from '../lib/healingTimeline.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const page = read('app/tattoo-healing-timeline/page.tsx');
const client = read('app/tattoo-healing-timeline/HealingTimeline.tsx');
const list = read('app/tattoo-healing-timeline/SourcedList.tsx');
const allLines = () => [
  ...STAGES.flatMap(s => [...s.normal, ...s.todo, ...s.avoid]),
  ...warningLines(),
];

test('READ_ON is a real date, not in the future', () => {
  assert.match(READ_ON, /^\d{4}-\d{2}-\d{2}$/);
  const d = new Date(`${READ_ON}T00:00:00Z`);
  assert.ok(!Number.isNaN(d.getTime()));
  assert.ok(d.getTime() <= Date.now());
});

test('every source has a short name, name, title, kind, date and an https link to a health body', () => {
  const hosts = [
    'clevelandclinic.org',
    'aad.org',
    'fda.gov',
    'mayoclinic.org',
    'nemours.org',
    'nhs.uk',
  ];
  for (const [id, s] of Object.entries(SOURCES)) {
    for (const k of ['short', 'name', 'title', 'kind', 'dated']) assert.ok(s[k], `${id}.${k}`);
    assert.match(s.href, /^https:\/\//, id);
    const host = new URL(s.href).hostname;
    assert.ok(hosts.some(h => host === h || host.endsWith(`.${h}`)), `${id}: ${host}`);
  }
  // Short names tell the two AAD and two Cleveland Clinic pages apart.
  const shorts = Object.values(SOURCES).map(s => s.short);
  assert.equal(new Set(shorts).size, shorts.length);
});

test('every line on the page cites at least one known source, and every source is cited', () => {
  for (const l of allLines()) {
    assert.ok(l.text && l.text.trim().length > 3, JSON.stringify(l));
    assert.ok(Array.isArray(l.src) && l.src.length >= 1, l.text);
    for (const id of l.src) assert.ok(SOURCES[id], `${l.text}: ${id}`);
    assert.equal(new Set(l.src).size, l.src.length, `${l.text} repeats a source`);
    assert.doesNotMatch(l.text, /undefined|NaN|\$\{/, l.text);
  }
  assert.deepEqual(citedSources().sort(), Object.keys(SOURCES).sort());
});

test('a line that names a source cites it', () => {
  const named = { 'Cleveland Clinic': ['cleveland', 'clevelandInfection'], 'Mayo Clinic': ['mayo'], KidsHealth: ['kidshealth'], FDA: ['fda'], AAD: ['aadCare', 'aadReactions'], NHS: ['nhs'] };
  for (const l of allLines()) {
    for (const [word, ids] of Object.entries(named)) {
      if (l.text.includes(word)) assert.ok(l.src.some(id => ids.includes(id)), `"${l.text}" names ${word} but doesn't cite it`);
    }
  }
});

test('the stages start at day 0, run in order with no gap or overlap, and the last has no end', () => {
  assert.equal(STAGES[0].from, 0);
  for (let i = 1; i < STAGES.length; i++) assert.equal(STAGES[i].from, STAGES[i - 1].to + 1, STAGES[i].id);
  assert.equal(STAGES.at(-1).to, null);
  for (const s of STAGES) {
    assert.ok(s.normal.length && s.todo.length && s.avoid.length, s.id);
    assert.ok(s.label && s.name && s.summary, s.id);
  }
  assert.equal(new Set(STAGES.map(s => s.id)).size, STAGES.length);
});

test('stageFor puts every day in exactly one stage, and none before day 0', () => {
  for (const s of STAGES) if (s.to !== null) assert.ok(s.from <= s.to, s.id);
  for (let d = 0; d <= 400; d++) {
    const s = stageFor(d);
    assert.ok(s, `day ${d}`);
    assert.ok(d >= s.from && (s.to === null || d <= s.to), `day ${d} in ${s.id}`);
    const holding = STAGES.filter(x => d >= x.from && (x.to === null || d <= x.to));
    assert.equal(holding.length, 1, `day ${d} is in ${holding.length} stages`);
  }
  assert.equal(stageFor(-1), null);
  assert.equal(stageFor(null), null);
  assert.equal(stageFor(Number.NaN), null);
  assert.equal(stageFor(0).id, 'first-day');
  assert.equal(stageFor(3).id, 'first-week');
  assert.equal(stageFor(10).id, 'week-two');
  assert.equal(stageFor(21).id, 'weeks-three-four');
  assert.equal(stageFor(45).id, 'month-two');
  assert.equal(stageFor(60).id, 'healed-surface');
  assert.equal(stageFor(5000).id, 'healed-surface');
});

test('the stage days follow the sources: about two weeks, about three weeks, the two-month mark', () => {
  const at = d => stageFor(d);
  assert.match(at(10).normal.map(l => l.text).join(' '), /about two weeks/);
  assert.match(at(21).normal.map(l => l.text).join(' '), /about three weeks/);
  assert.match(at(45).normal.map(l => l.text).join(' '), /two-month mark/);
  assert.match(at(90).normal.map(l => l.text).join(' '), /several more months/);
});

test('daysSince counts calendar days, across months, years and leap days', () => {
  assert.equal(daysSince('2026-12-14', '2026-12-14'), 0);
  assert.equal(daysSince('2026-12-13', '2026-12-14'), 1);
  assert.equal(daysSince('2026-11-30', '2026-12-01'), 1);
  assert.equal(daysSince('2026-12-31', '2027-01-01'), 1);
  assert.equal(daysSince('2028-02-28', '2028-03-01'), 2);
  assert.equal(daysSince('2027-02-28', '2027-03-01'), 1);
  assert.equal(daysSince('2026-12-15', '2026-12-14'), -1);
  assert.equal(daysSince('2026-02-31', '2026-03-05'), null);
  assert.equal(daysSince('', '2026-12-14'), null);
  assert.equal(daysSince('14/12/2026', '2026-12-14'), null);
});

test('dateDaysBefore is the inverse of daysSince', () => {
  for (const n of [0, 1, 6, 7, 14, 29, 60, 365, 1000]) {
    const d = dateDaysBefore('2026-03-01', n);
    assert.equal(daysSince(d, '2026-03-01'), n, `${n} -> ${d}`);
  }
  assert.equal(dateDaysBefore('2026-03-01', 1), '2026-02-28');
  assert.equal(dateDaysBefore('bad', 1), null);
});

test('localToday reads the local calendar date, not the UTC one', () => {
  const tz = process.env.TZ;
  try {
    // 03:30 UTC on Jan 6 is still Jan 5 in Los Angeles, and already Jan 6 in Auckland.
    const instant = new Date(Date.UTC(2026, 0, 6, 3, 30));
    process.env.TZ = 'America/Los_Angeles';
    assert.equal(localToday(instant), '2026-01-05');
    // 20:00 UTC on Jan 5 is already Jan 6 in Auckland.
    process.env.TZ = 'Pacific/Auckland';
    assert.equal(localToday(new Date(Date.UTC(2026, 0, 5, 20, 0))), '2026-01-06');
  } finally {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  }
});

test('dayLabel reads well for each stretch', () => {
  assert.equal(dayLabel(0), 'Day 0: tattooed today');
  assert.equal(dayLabel(5), 'Day 5');
  assert.equal(dayLabel(7), 'Week 2, day 7');
  assert.equal(dayLabel(16), 'Week 3, day 16');
  assert.match(dayLabel(200), /^Day 200, about 6 months in$/);
});

test('the warning signs the page must show are there, with emergency care first', () => {
  assert.deepEqual(WARNINGS.map(w => w.level), ['now', 'doctor', 'check']);
  const doctor = WARNINGS.find(w => w.level === 'doctor');
  const text = doctor.items.map(i => i.text).join(' ').toLowerCase();
  for (const sign of ['spreads', 'red streaks', 'fever', 'pus', 'hot to the touch', 'worse']) assert.ok(text.includes(sign), sign);
  assert.match(WARNINGS[0].lead, /immediate medical care/);
  assert.match(WARNINGS[0].items[0].text, /trouble breathing/i);
  assert.match(doctor.lead, /right away/);
  for (const w of WARNINGS) {
    for (const id of w.leadSrc) assert.ok(SOURCES[id], `${w.level}: ${id}`);
    for (const g of w.more || []) for (const id of g.leadSrc) assert.ok(SOURCES[id], `${w.level} group: ${id}`);
  }
  // The NHS's call-999 / A&E signs for cellulitis sit under emergency care, all of them.
  const nhsNow = (WARNINGS[0].more || []).find(g => g.leadSrc.includes('nhs'));
  assert.ok(nhsNow, 'NHS emergency group');
  assert.match(nhsNow.lead, /call 999 or go to A&E/);
  assert.match(nhsNow.lead, /life threatening/);
  assert.match(nhsNow.lead, /911/);
  const nhsText = nhsNow.items.map(i => i.text).join(' ').toLowerCase();
  for (const sign of [
    'very high temperature',
    'hot, cold or shivery',
    'fast heartbeat or fast breathing',
    'purple patches',
    'dizzy or faint',
    'confusion or disorientation',
    'cold, clammy or pale skin',
    'loss of consciousness',
  ]) assert.ok(nhsText.includes(sign), sign);
  for (const i of nhsNow.items) assert.deepEqual(i.src, ['nhs'], i.text);
  // KidsHealth's call-your-doctor line is quoted whole.
  const check = WARNINGS.find(w => w.level === 'check');
  assert.ok(
    check.items.some(i => i.text.includes('call your doctor if you have bleeding, increased pain, or any signs of infection')),
    'KidsHealth line whole',
  );
  // The result card shows the emergency and infection signs, with their sources.
  assert.match(client, /level === 'now'/);
  assert.match(client, /level === 'doctor'/);
  assert.match(client, /lines=\{urgent\.items\}/);
  assert.match(client, /emergency\.more\?\.map/);
  assert.match(page, /w\.more\?\.map/);
});

test('nothing worrying is filed under "normal"', () => {
  for (const s of STAGES) {
    for (const l of s.normal) {
      assert.doesNotMatch(l.text, /allerg|infect|pus\b|streak|fever|bleeding/i, `${s.id}: ${l.text}`);
    }
  }
});

test('no line promises a healing date or diagnoses, and the page says it is not medical advice', () => {
  for (const l of allLines()) {
    assert.doesNotMatch(l.text, /\b(guarantee|will be healed|is healed by|you have an infection|it is infected|cure)\b/i, l.text);
  }
  assert.match(page, /not medical\s+advice/);
  assert.match(client, /not medical\s+advice/);
  assert.match(page, /doesn&apos;t diagnose/);
});

test('the FAQ is non-empty, has no unfilled values, and the page shows it and its JSON-LD from one list', () => {
  const faq = healingFaq();
  assert.ok(faq.length >= 5);
  for (const { q, a } of faq) {
    assert.ok(q.endsWith('?'), q);
    assert.doesNotMatch(a, /undefined|NaN|null|\$\{|\[object/, q);
  }
  assert.match(page, /const faq = healingFaq\(\);/);
  assert.match(page, /faqSchema\(faq\)/);
  assert.match(page, /faq\.map\(item =>/);
  assert.match(page, /\{item\.q\}/);
  assert.match(page, /\{item\.a\}/);
});

test('the FAQ credits red streaks to Cleveland Clinic, not the AAD (the AAD page does not list them)', () => {
  const ooze = healingFaq().find(item => item.q === 'Is it normal for a new tattoo to ooze, itch and peel?');
  assert.ok(ooze);
  const aadSentences = ooze.a.split(/(?<=\.)\s+/).filter(s => /\bAAD\b/.test(s));
  for (const s of aadSentences) assert.doesNotMatch(s, /streak/i, s);
  assert.match(ooze.a, /Cleveland Clinic also lists red streaks/);
  // The advice itself is unchanged: all four signs are still named.
  for (const sign of ['Redness that spreads', 'red streaks', 'pus', 'fever']) assert.ok(ooze.a.includes(sign), sign);
  // The warning list cites red streaks to Cleveland Clinic alone.
  const streaks = warningLines().find(l => /red streaks/i.test(l.text));
  assert.deepEqual(streaks.src, ['cleveland']);
});

test('the page has its title, description, canonical, breadcrumb and WebApplication schema with citations', () => {
  assert.match(page, /const TITLE = 'Tattoo Healing Timeline:/);
  assert.match(page, /const DESCRIPTION =/);
  assert.match(page, /canonical: HEAL_URL/);
  assert.match(page, /const HEAL_PATH = '\/tattoo-healing-timeline';/);
  assert.match(page, /'@type': 'BreadcrumbList'/);
  assert.match(page, /'@type': 'WebApplication'/);
  assert.match(page, /citation: citedSources\(\)/);
  assert.match(page, /id="warnings"/);
  assert.match(client, /href="#warnings"/);
  // Every line on screen shows its sources as links.
  assert.match(list, /href=\{SOURCES\[id\]\.href\}/);
});

test('every app link on the page uses src=tool_heal', () => {
  assert.match(page, /const SRC = 'tool_heal';/);
  assert.match(page, /smartLinkUrl\(SRC\)/);
  assert.match(page, /src=\{SRC\}/);
  assert.match(page, /qrSrc=\{SRC\}/);
  assert.match(page, /<SiteHeader source=\{SRC\}/);
  assert.match(client, /href=\{appHref\}/);
  assert.doesNotMatch(page + client + list, /tool_cost|tool_pain\b/);
  // No app link is written out by hand with another src.
  assert.doesNotMatch(page + client + list, /\/app\?src=|tatulogue\.com\/app/);
  assert.doesNotMatch(page + client + list, /data-app-cta="(?!tool_heal)/);
});

test('the tool_heal link is counted by the worker and sent on to a store', async () => {
  const logged = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  const res = await worker.fetch(
    new Request('https://tatulogue.com/app?src=tool_heal', {
      headers: {
        'user-agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      },
    }),
    { ASSETS: { fetch: async () => new Response('asset') }, IPHONE_WEB_FIRST: false /* store routing with the iPhone switch off; tests/worker.test.mjs checks it on */ },
  );
  assert.equal(res.status, 302);
  assert.match(res.headers.get('location') || '', /apps\.apple\.com/);
  const visit = logged.find(l => l.url.endsWith('/rest/v1/app_link_visits'));
  assert.ok(visit, 'visit logged');
  assert.equal(visit.body.src, 'tool_heal');
});

test('the footers, home page, blog index, sitemap and llms.txt link the timeline', () => {
  const home = read('app/HomeClient.tsx');
  const chrome = read('components/site/SiteChrome.tsx');
  const blog = read('app/blog/page.tsx');
  const link = /href="\/tattoo-healing-timeline"[^>]*>Tattoo healing timeline</;
  assert.match(home.slice(home.indexOf('<footer'), home.indexOf('</footer>')), link);
  assert.match(chrome.slice(chrome.indexOf('<footer'), chrome.indexOf('</footer>')), link);
  assert.match(blog.slice(blog.indexOf('<footer'), blog.indexOf('</footer>')), link);
  assert.match(home, /href="\/tattoo-healing-timeline"[^>]*>\s*tattoo healing timeline\s*</);
  assert.match(read('app/sitemap.ts'), /path: '\/tattoo-healing-timeline'/);
  assert.match(read('app/llms.txt/route.ts'), /\/tattoo-healing-timeline`/);
  assert.match(page, /href="\/tattoo-cost-calculator"/);
  assert.match(page, /href="\/tattoo-pain-chart"/);
});

test('the English aftercare posts link the timeline (the Spanish guide links the Spanish one)', () => {
  for (const post of [
    'tattoo-aftercare-guide',
    'tattoo-healing-stages',
    'swimming-with-new-tattoo',
    'how-to-apply-secondskin',
    'first-tattoo-guide',
  ]) {
    assert.match(read(`content/blog/${post}.md`), /\]\(\/tattoo-healing-timeline\)/, post);
  }
  for (const post of ['tattoo-aftercare-guide', 'tattoo-healing-stages', 'swimming-with-new-tattoo', 'cuidados-de-un-tatuaje-nuevo']) {
    assert.match(page, new RegExp(`href="/blog/${post}"`), post);
  }
});
