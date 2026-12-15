// Tests for the Spanish (Mexico) healing timeline (lib/healingTimelineEs.js,
// shown at /proceso-de-cicatrizacion-de-un-tatuaje): it keeps the English
// tool's stages, every line cites a known source, Spanish pages are used where
// they exist, Mexico's 911 replaces the UK's 999 with a source of its own,
// its app links are its own counted src with cc=mx, the phone banner and the
// desktop card read in Spanish there, and the Spanish pages link it.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/worker.js';
import * as en from '../lib/healingTimeline.js';
import {
  READ_ON,
  SOURCES,
  STAGES,
  WARNINGS,
  EMERGENCY_NUMBER,
  warningLines,
  stageFor,
  dayLabel,
  citedSources,
  healingFaq,
  storedCopySources,
  storedCopyPhrase,
} from '../lib/healingTimelineEs.js';
import { showsBlogBanner, blogBannerHref, appCardSrc } from '../lib/blogBanner.js';

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const DIR = 'app/proceso-de-cicatrizacion-de-un-tatuaje';
const page = read(`${DIR}/page.tsx`);
const client = read(`${DIR}/LineaDeTiempo.tsx`);
const list = read(`${DIR}/ListaConFuentes.tsx`);
const SRC = 'es_cicatrizacion_tatuaje_mx';
const allLines = () => [...STAGES.flatMap(s => [...s.normal, ...s.todo, ...s.avoid]), ...warningLines()];

test('READ_ON is a real date, not in the future', () => {
  assert.match(READ_ON, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(new Date(`${READ_ON}T00:00:00Z`).getTime() <= Date.now());
});

test('the stages match the English tool day for day', () => {
  assert.deepEqual(
    STAGES.map(s => [s.from, s.to]),
    en.STAGES.map(s => [s.from, s.to]),
  );
  for (let d = 0; d <= 400; d++) {
    assert.equal(STAGES.indexOf(stageFor(d)), en.STAGES.indexOf(en.stageFor(d)), `day ${d}`);
  }
  assert.equal(stageFor(-1), null);
  for (const s of STAGES) assert.ok(s.normal.length && s.todo.length && s.avoid.length && s.label && s.name && s.summary, s.id);
});

test('every source has its fields, an https link to a health or government body, and a language', () => {
  const hosts = ['clevelandclinic.org', 'aad.org', 'fda.gov', 'mayoclinic.org', 'nemours.org', 'nhs.uk', 'edomex.gob.mx', 'gob.mx'];
  for (const [id, s] of Object.entries(SOURCES)) {
    for (const k of ['short', 'name', 'title', 'kind', 'dated']) assert.ok(s[k], `${id}.${k}`);
    assert.match(s.href, /^https:\/\//, id);
    const host = new URL(s.href).hostname;
    assert.ok(hosts.some(h => host === h || host.endsWith(`.${h}`)), `${id}: ${host}`);
    assert.ok(s.lang === 'es' || s.lang === 'en', id);
  }
  const shorts = Object.values(SOURCES).map(s => s.short);
  assert.equal(new Set(shorts).size, shorts.length);
});

test('the Spanish pages of Mayo Clinic, the FDA and KidsHealth are used; English-only ones are marked', () => {
  assert.match(SOURCES.mayo.href, /mayoclinic\.org\/es\//);
  assert.match(SOURCES.fda.href, /articulos-para-el-consumidor-en-espanol/);
  assert.match(SOURCES.kidshealth.href, /nemours\.org\/es\/kidshealth\//);
  for (const id of ['mayo', 'fda', 'kidshealth', 'cevece', 'gob911']) assert.equal(SOURCES[id].lang, 'es', id);
  for (const id of ['cleveland', 'clevelandInfection', 'aadCare', 'aadReactions', 'nhs']) assert.equal(SOURCES[id].lang, 'en', id);
  // The marker and the note in the source list.
  assert.match(list, /SOURCES\[id\]\.lang === 'en'/);
  assert.match(page, /s\.lang === 'en' && ' · en inglés'/);
});

test('every line cites at least one known source, and every source is cited', () => {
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
  const named = {
    'Cleveland Clinic': ['cleveland', 'clevelandInfection'],
    'Mayo Clinic': ['mayo'],
    KidsHealth: ['kidshealth'],
    FDA: ['fda'],
    AAD: ['aadCare', 'aadReactions'],
    NHS: ['nhs'],
    'Estado de México': ['cevece'],
    '911': ['gob911'],
  };
  for (const l of allLines()) {
    for (const [word, ids] of Object.entries(named)) {
      if (l.text.includes(word)) assert.ok(l.src.some(id => ids.includes(id)), `"${l.text}" names ${word} but doesn't cite it`);
    }
  }
});

test('the same number of lines as the English tool in each stage, plus the Mexican lines', () => {
  STAGES.forEach((s, i) => {
    for (const k of ['normal', 'todo', 'avoid']) assert.equal(s[k].length, en.STAGES[i][k].length, `${s.id}.${k}`);
  });
  // The English warnings, plus one Mayo Clinic / Estado de México line to call your doctor.
  assert.equal(warningLines().length, en.warningLines().length + 2);
});

test('the emergency advice gives Mexico\'s 911 with its own federal source, and no UK number as the one to call', () => {
  assert.equal(EMERGENCY_NUMBER, '911');
  const now = WARNINGS.find(w => w.level === 'now');
  const nhsGroup = now.more.find(g => g.leadSrc.includes('nhs'));
  assert.ok(nhsGroup.local, 'a local line under the NHS signs');
  assert.deepEqual(nhsGroup.local.src, ['gob911']);
  assert.match(nhsGroup.local.text, /En México, el 911 es el número único de emergencias nacional/);
  // The NHS's signs keep their own credit; 911 is not put in the NHS's mouth.
  assert.deepEqual(nhsGroup.leadSrc, ['nhs']);
  assert.doesNotMatch(nhsGroup.lead, /911/);
  for (const l of nhsGroup.items) assert.deepEqual(l.src, ['nhs'], l.text);
  assert.equal(nhsGroup.items.length, 8, 'the seven NHS signs and its do-not-drive line');
  // 999 and A&E appear only as what the NHS says in the UK, never as an instruction.
  for (const l of allLines()) assert.doesNotMatch(l.text, /llam[ae] al 999|A&E/, l.text);
  assert.match(nhsGroup.lead, /llames a emergencias \(allá, al 999\)/);
  assert.match(SOURCES.gob911.href, /^https:\/\/www\.gob\.mx\//);
  // The interactive card says to call 911 and shows the 911 line with its source.
  assert.match(client, /Llama al \{EMERGENCY_NUMBER\} o ve a urgencias/);
  assert.match(client, /g\.local && \(/);
  assert.match(page, /g\.local && \(/);
  // The FAQ on infection tells readers in Mexico to call 911.
  assert.match(healingFaq().find(f => /infectado/.test(f.q)).a, /en México, llama al 911/);
});

test('red streaks are credited to Cleveland Clinic alone, as in the English fix', () => {
  const streaks = warningLines().find(l => /Líneas rojas/.test(l.text));
  assert.deepEqual(streaks.src, ['cleveland']);
  const ooze = healingFaq().find(f => /supure/.test(f.q));
  const aadSentences = ooze.a.split(/(?<=\.)\s+/).filter(s => /\bAAD\b/.test(s));
  for (const s of aadSentences) assert.doesNotMatch(s, /líneas rojas/i, s);
  assert.match(ooze.a, /Cleveland Clinic también menciona las líneas rojas/);
});

test('the FAQ has Spanish questions, no unfilled values, and the page shows it and its JSON-LD from one list', () => {
  const faq = healingFaq();
  assert.equal(faq.length, en.healingFaq().length);
  for (const { q, a } of faq) {
    assert.match(q, /^¿.+\?$/, q);
    assert.doesNotMatch(a, /undefined|NaN|null|\$\{|\[object/, q);
  }
  assert.match(page, /const faq = healingFaq\(\);/);
  assert.match(page, /faqSchema\(faq\)/);
  assert.match(page, /faq\.map\(item =>/);
});

test('day labels read in Spanish', () => {
  assert.equal(dayLabel(0), 'Día 0: te tatuaste hoy');
  assert.equal(dayLabel(3), 'Día 3');
  assert.equal(dayLabel(16), 'Semana 3, día 16');
  assert.equal(dayLabel(200), 'Día 200, unos 6 meses después');
});

test('the page is marked Spanish, canonical, and paired with the English tool by hreflang', () => {
  assert.match(page, /const HEAL_PATH = '\/proceso-de-cicatrizacion-de-un-tatuaje';/);
  assert.match(page, /canonical: HEAL_URL/);
  assert.match(page, /languages: \{ 'en-US': EN_URL, 'es-MX': HEAL_URL, 'x-default': EN_URL \}/);
  assert.match(page, /locale: 'es_MX'/);
  assert.match(page, /inLanguage: 'es-MX'/);
  assert.match(page, /<article lang="es-MX">/);
  assert.match(page, /'@type': 'WebApplication'/);
  assert.match(page, /citation: citedSources\(\)/);
  assert.match(page, /id="senales"/);
  assert.match(client, /href="#senales"/);
  const enPage = read('app/tattoo-healing-timeline/page.tsx');
  assert.match(enPage, /'es-MX': `\$\{SITE_URL\}\/proceso-de-cicatrizacion-de-un-tatuaje`/);
  assert.match(enPage, /href="\/proceso-de-cicatrizacion-de-un-tatuaje"[^>]*hrefLang="es"/);
  assert.match(page, /href="\/tattoo-healing-timeline"[^>]*hrefLang="en"/);
});

test('every app link on the page uses its own src with the Mexican store', () => {
  assert.match(page, new RegExp(`const SRC = '${SRC}';`));
  assert.match(SRC, /^[A-Za-z0-9_-]{1,48}$/, 'the worker logs it, not "direct"');
  assert.match(page, /const APP_HREF = `\/app\?src=\$\{SRC\}&cc=mx`;/);
  assert.match(page, /<LineaDeTiempo appHref=\{APP_HREF\} \/>/);
  assert.match(page, /href=\{APP_HREF\}/);
  assert.match(page, /src=\{SRC\}/);
  assert.match(page, /qrSrc=\{SRC\}/);
  assert.match(page, /appStoreCountry="mx"/);
  assert.match(page, /<SiteHeader source=\{SRC\}/);
  assert.match(client, /href=\{appHref\}/);
  // No other src written out by hand, and no English tool's src.
  assert.doesNotMatch(page + client + list, /tool_heal|tool_cost|tool_pain\b|es_cuidados_tatuaje_mx|es_precio_tatuaje_mx/);
  assert.doesNotMatch(page + client + list, /tatulogue\.com\/app|apps\.apple\.com|play\.google\.com/);
  for (const m of (page + client).matchAll(/data-app-cta="([^"]+)"/g)) assert.match(m[1], /^es_cicatrizacion_/, m[1]);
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
  const path = '/proceso-de-cicatrizacion-de-un-tatuaje';
  assert.equal(showsBlogBanner({ pathname: path, platform: 'android', viewportWidth: 412, lang: 'es-MX' }), true);
  assert.equal(showsBlogBanner({ pathname: path, platform: 'ios', viewportWidth: 390, lang: 'es-MX' }), true);
  assert.equal(showsBlogBanner({ pathname: path, platform: 'android', viewportWidth: 800, lang: 'es-MX' }), false);
  assert.equal(showsBlogBanner({ pathname: path, platform: 'desktop', viewportWidth: 390, lang: 'es-MX' }), false);
  // English pages that aren't posts keep the usual bar, as before.
  assert.equal(showsBlogBanner({ pathname: '/tattoo-healing-timeline', platform: 'android', viewportWidth: 412, lang: null }), false);
  assert.equal(showsBlogBanner({ pathname: '/tattoo-healing-timeline', platform: 'android', viewportWidth: 412 }), false);
  assert.equal(blogBannerHref('es-MX'), '/app?src=blog_banner_es&cc=mx');
  assert.equal(appCardSrc('es-MX'), 'app_bar_es');
  // The app bar reads the page's language from the same <article lang> it uses for posts.
  const bar = read('components/site/AppBar.tsx');
  assert.match(bar, /const lang = document\.querySelector\('article\[lang\]'\)\?\.getAttribute\('lang'\) \?\? null;/);
  assert.match(bar, /setPostLang\(lang\);/);
  assert.match(page, /<section data-app-bar-yield=""/);
});

test('the Spanish aftercare guide and the Spanish price page link the tool; the sitemap and llms.txt list it', () => {
  for (const post of ['cuidados-de-un-tatuaje-nuevo', 'cuanto-cuesta-un-tatuaje-en-mexico']) {
    assert.match(read(`content/blog/${post}.md`), /\]\(\/proceso-de-cicatrizacion-de-un-tatuaje\)/, post);
  }
  // The Spanish guide sends Spanish readers to the Spanish tool, not the English one.
  assert.doesNotMatch(read('content/blog/cuidados-de-un-tatuaje-nuevo.md'), /\]\(\/tattoo-healing-timeline\)/);
  assert.match(read('app/sitemap.ts'), /path: '\/proceso-de-cicatrizacion-de-un-tatuaje'/);
  assert.match(read('app/llms.txt/route.ts'), /\/proceso-de-cicatrizacion-de-un-tatuaje`/);
  for (const post of ['cuidados-de-un-tatuaje-nuevo', 'cuanto-cuesta-un-tatuaje-en-mexico']) {
    assert.match(page, new RegExp(`href="/blog/${post}"`), post);
  }
});

test('"huméctalo" keeps its accent, like "lávalo"', () => {
  const text = [...STAGES.flatMap(s => [s.summary, ...[...s.normal, ...s.todo, ...s.avoid].map(l => l.text)]), ...warningLines().map(l => l.text)].join('\n');
  assert.doesNotMatch(text, /\b[Hh]umectalo\b/);
  assert.match(STAGES.find(s => s.id === 'primera-semana').summary, /huméctalo/);
});

test('the page says which sources were read live on READ_ON and which from a stored copy', () => {
  // The FDA page and the 911 report could only be read from stored copies.
  assert.deepEqual(storedCopySources(), ['fda', 'gob911']);
  assert.equal(SOURCES.fda.storedCopy.date, 'del 15 de noviembre de 2026');
  assert.equal(SOURCES.gob911.storedCopy.date, 'sin fecha');
  assert.equal(
    storedCopyPhrase(),
    'la FDA (copia del 15 de noviembre de 2026) y el reporte del 911 del Gobierno de México (copia sin fecha)',
  );
  // No line on the page claims every source was read on READ_ON.
  assert.doesNotMatch(page, /todas leídas/);
  assert.match(page, /Fuentes, leídas el \{readOnLong\(\)\}\s*\{copies\.length > 0 && ', salvo donde se indica'\}/);
  assert.match(page, /\{s\.storedCopy && ` · leímos una copia guardada \$\{s\.storedCopy\.date\}`\}/);
  assert.match(page, /salvo \$\{storedCopyPhrase\(\)\}: de esas fuentes leímos una copia guardada, no la página en vivo/);
  assert.match(page, /en una copia guardada\)'\}/);
});

test('the 911 report is credited to both bodies its cover names', () => {
  assert.match(SOURCES.gob911.name, /COMPREVNNA/);
  assert.match(SOURCES.gob911.name, /Secretaría Ejecutiva del SIPINNA/);
});

test('the header\'s "Get the app" on this page opens the Mexican App Store too; English pages are unchanged', () => {
  assert.match(page, /<SiteHeader source=\{SRC\} webHref=\{web\} appCc="mx" lang="es-MX" \/>/);
  const chrome = read('components/site/SiteChrome.tsx');
  // The link itself is built by lib/headerLink.js (tests/headerLink.test.mjs).
  assert.match(chrome, /const appHref = headerAppHref\(source, appCc\);/);
  assert.match(chrome, /<a href=\{appHref\} data-app-cta="header"/);
  assert.match(chrome, /const cc = appCc \?\? headerStoreCountry\(lang\);/);
  assert.match(chrome, /<HeaderJoinButton source=\{source\} webHref=\{webHref\} appCc=\{cc\} lang=\{lang\} \/>/);
  // The English tool passes no country.
  assert.match(read('app/tattoo-healing-timeline/page.tsx'), /<SiteHeader source=\{SRC\} webHref=\{web\} \/>/);
});
