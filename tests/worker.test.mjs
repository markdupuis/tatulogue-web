// Tests for the Cloudflare Worker (src/worker.js): affiliate attribution on
// /get/:code, the /app smart link, and the visit counts both write to
// app_link_visits. Run with `npm test` (Node 18+).
// Supabase is never called: global fetch is replaced by a recorder.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker, { invitePage, smartLinkStore } from '../src/worker.js';
import { IPHONE_WEB_FIRST } from '../lib/appStoreLink.js';
import { qrSvg } from '../src/qr-svg.js';

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
  desktop: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
};

// The Android app's install-referrer parser (MainActivity.kt), verbatim.
const androidAppReadsCode = (referrer) => referrer.match(/affiliate_code=([^&]+)/)?.[1] ?? null;

let logged;
let assetsHit;
// Reads made for link previews (users_public, and any other Supabase read),
// and what the fake Supabase answers them. By default: no such profile.
let lookups;
let answerLookup;
// The tests above the "iPhones, web app first" section check the links as
// they are with the iPhone switch (IPHONE_WEB_FIRST) off; that section checks
// it on.
const assets = { fetch: async (req) => { assetsHit.push(new URL(req.url).pathname); return new Response('asset'); } };
const env = { ASSETS: assets, IPHONE_WEB_FIRST: false };

const isLookup = (url) => /\/rest\/v1\/(?!app_link_visits|attribution_events)/.test(url);
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
// The affiliates table as the public key reads it: name is an admin's label.
const AFFILIATES = [
  { id: 'a1', code: 'inkmaster', name: 'Team outreach', created_at: '2026-10-01T00:00:00Z' },
  { id: 'a2', code: 'wear', name: 'Merch', created_at: '2026-12-01T00:00:00Z' },
];
// The codes an affiliates lookup asks for: or=(code.eq.X,code.eq.x).
const askedCodes = (url) =>
  [...(new URL(url).searchParams.get('or') || '').matchAll(/code\.eq\.([^,)]+)/g)].map((m) => m[1]);
const affiliatesAnswer = (rows) => (url) =>
  url.includes('/rest/v1/affiliates?') ? json(rows.filter((r) => askedCodes(url).includes(r.code))) : json([]);
const DEFAULT_LOOKUP = affiliatesAnswer(AFFILIATES);

beforeEach(() => {
  logged = [];
  assetsHit = [];
  lookups = [];
  answerLookup = DEFAULT_LOOKUP;
  globalThis.fetch = async (url, init = {}) => {
    if (isLookup(String(url))) {
      lookups.push({ url: String(url), method: init.method || 'GET', headers: new Headers(init.headers), body: init.body ? JSON.parse(init.body) : null });
      return answerLookup(String(url), init);
    }
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
});

const get = (path, ua) =>
  worker.fetch(new Request(`https://tatulogue.com${path}`, { headers: { 'user-agent': ua } }), env);

// Rows written to each table.
const clicks = () => logged.filter((l) => l.url.endsWith('/rest/v1/attribution_events')).map((l) => l.body);
const visits = () => logged.filter((l) => l.url.endsWith('/rest/v1/app_link_visits')).map((l) => l.body);

const playReferrer = (location) => decodeURIComponent(new URL(location).searchParams.get('referrer'));

// The page's store button for a platform, and following it.
const storeButton = (html, store) => {
  const m = html.match(new RegExp(`href="(/get/[^"]+/store\\?to=${store})"`));
  return m && m[1];
};

test('/get/:code on Android: an invite page with the code, then Google Play with the affiliate referrer', async () => {
  const res = await get('/get/inkmaster', UA.android);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'private, no-store');
  const html = await res.text();
  assert.match(html, /<p class="code" id="code">inkmaster<\/p>/);
  assert.match(html, /<button type="button" class="copy" id="copy" data-code="inkmaster">Copy code<\/button>/);
  assert.match(html, /Sign up with email \(not Google or Apple\)\. If &ldquo;Referred by&rdquo; is empty, type <strong>inkmaster<\/strong>\./);
  assert.ok(html.indexOf('class="codebox"') < html.indexOf('id="go"'), 'on Android the code comes before the store button');
  assert.match(html, />Continue to Google Play</);
  assert.match(html, /var ios = null;/); // no clipboard token on Android
  assert.doesNotMatch(html, /<svg/); // no QR code on a phone
  assert.equal(clicks().length, 1);
  assert.deepEqual(
    { code: clicks()[0].affiliate_code, type: clicks()[0].event_type, platform: clicks()[0].platform },
    { code: 'inkmaster', type: 'click', platform: 'android' },
  );
  assert.equal(clicks()[0].raw_payload.via, undefined);
  assert.equal(clicks()[0].raw_payload.bot, undefined);

  logged = [];
  const tap = await get(storeButton(html, 'android'), UA.android);
  assert.equal(tap.status, 302);
  const loc = tap.headers.get('location');
  assert.ok(loc.startsWith('https://play.google.com/store/apps/details?id=com.tatulogue.app&referrer='));
  assert.equal(androidAppReadsCode(playReferrer(loc)), 'inkmaster');
  // The tap is counted as a visit with the store, and is not a second click.
  assert.equal(clicks().length, 0);
  assert.deepEqual(visits(), [
    { link: 'get', code: 'inkmaster', src: 'store_button', platform: 'android', via: null, country: null, is_bot: false, store: 'android' },
  ]);
});

test('/get/:code on iPhone: the code on the page, and the store button writes the clipboard token first', async () => {
  const res = await get('/get/inkmaster', UA.iphone);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<p class="code" id="code">inkmaster<\/p>/);
  assert.match(html, />Continue to the App Store</);
  assert.match(html, /If the app asks to paste, tap <strong>Allow Paste<\/strong>/);
  assert.match(html, /if &ldquo;Referred by&rdquo; is empty, type <strong>inkmaster<\/strong>/);
  // The store button comes first, so a tap on Copy code is not the last thing
  // written to the clipboard before the App Store.
  assert.ok(html.indexOf('id="go"') < html.indexOf('class="codebox"'), 'on iPhone the store button comes first');
  // The token is made on the phone at the tap, with the phone's clock, in the
  // shape AppDelegate.swift reads: TATU_REF:<code>:<unix seconds>.
  assert.match(html, /var ios = "inkmaster";/);
  assert.match(html, /copyText\('TATU_REF:' \+ ios \+ ':' \+ Math\.floor\(Date\.now\(\) \/ 1000\)\)/);
  // Apple's banner would skip the clipboard step and lose the referral.
  assert.doesNotMatch(html, /apple-itunes-app/);
  assert.equal(clicks()[0].platform, 'ios');

  logged = [];
  const tap = await get(storeButton(html, 'ios'), UA.iphone);
  assert.equal(tap.status, 302);
  assert.equal(tap.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  assert.deepEqual(visits().map((v) => [v.src, v.platform, v.store]), [['store_button', 'ios', 'ios']]);
});

test('the iPhone token script runs and writes the token the app accepts', async () => {
  const html = await (await get('/get/inkmaster', UA.iphone)).text();
  // The textarea fallback: no document.body in this sandbox, so it fails
  // quietly and the Clipboard API carries the copy.
  const script = html.slice(html.indexOf('<script>') + 8, html.indexOf('</script>'));
  const written = [];
  let went = null;
  const handlers = {};
  const el = (id) => ({
    id,
    textContent: '',
    className: '',
    getAttribute: (k) => (k === 'href' ? '/get/inkmaster/store?to=ios' : 'inkmaster'),
    addEventListener: (_type, fn) => { handlers[id] = fn; },
  });
  const els = { copy: el('copy'), go: el('go'), code: el('code') };
  const sandbox = {
    document: { getElementById: (id) => els[id] },
    navigator: { clipboard: { writeText: async (t) => { written.push(t); } } },
    window: { isSecureContext: true, location: { set href(v) { went = v; } } },
    Date,
    Math,
    Promise,
  };
  new Function(...Object.keys(sandbox), script)(...Object.values(sandbox));
  await handlers.go({ preventDefault() {} });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(written.length, 1);
  const parts = written[0].split(':');
  assert.equal(parts.length, 3);
  assert.equal(parts[0], 'TATU_REF');
  assert.equal(parts[1], 'inkmaster');
  assert.ok(Math.abs(Date.now() / 1000 - Number(parts[2])) < 5);
  assert.equal(went, '/get/inkmaster/store?to=ios');

  // The copy button copies the plain code.
  await handlers.copy();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(written[1], 'inkmaster');
  assert.equal(els.copy.textContent, 'Copied ✓');
});

test('/get/:code on desktop: the code, a QR code that reopens the same link on a phone, and the web app with the code', async () => {
  const res = await get('/get/inkmaster', UA.desktop);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'private, no-store');
  const html = await res.text();
  assert.ok(html.includes(qrSvg('https://tatulogue.com/get/inkmaster?via=qr', 'QR code: scan with your phone to get the Tatulogue app')));
  assert.match(html, /<p class="code" id="code">inkmaster<\/p>/);
  assert.match(html, /data-code="inkmaster">Copy code</);
  assert.match(html, /Sign up with email \(not Google or Apple\) in the app or on the web, and put this code under &ldquo;Referred by&rdquo;/);
  assert.match(html, /Scan the QR code with your phone/);
  assert.match(html, /href="\/get\/inkmaster\/store\?to=ios">App Store</);
  assert.match(html, /href="\/get\/inkmaster\/store\?to=android">Google Play</);
  assert.match(html, /href="https:\/\/app\.tatulogue\.com\/\?utm_source=tatulogue\.com&amp;utm_medium=invite_page&amp;utm_campaign=referral_desktop&amp;src=referral_inkmaster&amp;ref=inkmaster"/);
  assert.doesNotMatch(html, /apple-itunes-app/);
  assert.equal(clicks()[0].platform, 'web');
});

test('a computer’s store buttons are counted and go to each store', async () => {
  const ios = await get('/get/inkmaster/store?to=ios', UA.desktop);
  assert.equal(ios.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  const play = await get('/get/inkmaster/store?to=android', UA.desktop);
  assert.equal(androidAppReadsCode(playReferrer(play.headers.get('location'))), 'inkmaster');
  // With no store named, a computer goes back to the invite page, uncounted.
  const none = await get('/get/inkmaster/store', UA.desktop);
  assert.equal(none.status, 302);
  assert.equal(none.headers.get('location'), 'https://tatulogue.com/get/inkmaster');
  assert.deepEqual(visits().map((v) => [v.platform, v.store]), [['desktop', 'ios'], ['desktop', 'android']]);
  assert.equal(clicks().length, 0);
});

test('a code typed with capitals shows and sends on the code as stored', async () => {
  const html = await (await get('/get/InkMaster', UA.android)).text();
  assert.match(html, /<p class="code" id="code">inkmaster<\/p>/);
  assert.match(html, /href="\/get\/inkmaster\/store\?to=android"/);
  const lookup = lookups.find((l) => l.url.includes('/rest/v1/affiliates?'));
  assert.deepEqual(askedCodes(lookup.url), ['InkMaster', 'inkmaster']);
});

test('a code that is not an affiliate gets the invite page with no code to type', async () => {
  const html = await (await get('/get/nobody', UA.iphone)).text();
  assert.match(html, /You’re invited to Tatulogue/);
  assert.doesNotMatch(html, /class="code"/);
  assert.doesNotMatch(html, /Referred by/);
  assert.match(html, />Continue to the App Store</);
});

test('if the lookup fails, the code from the link is shown in lower case', async () => {
  answerLookup = () => json({ message: 'down' }, 503);
  const html = await (await get('/get/Wear', UA.desktop)).text();
  assert.match(html, /<p class="code" id="code">wear<\/p>/);
});

test('an affiliate’s admin label is never shown; a display_name, if one is ever added, is', async () => {
  const plain = await (await get('/get/inkmaster', UA.iphone)).text();
  assert.doesNotMatch(plain, /Team outreach/);
  assert.match(plain, /<h1>You’re invited to Tatulogue<\/h1>/);

  answerLookup = affiliatesAnswer([{ code: 'inkmaster', name: 'Team outreach', display_name: 'Ink <Master> Studio' }]);
  const named = await (await get('/get/inkmaster', UA.iphone)).text();
  assert.match(named, /<h1>Ink &lt;Master&gt; Studio invited you to Tatulogue<\/h1>/);
  assert.doesNotMatch(named, /Team outreach/);
});

test('invite links get a link preview with the code, for crawlers that claim a phone too', async () => {
  for (const ua of [CRAWLER.imessage, CRAWLER.whatsapp, CRAWLER.googlePhone]) {
    logged = [];
    const { tags, html } = await page('/get/inkmaster', ua);
    assert.equal(tags['og:title'], 'You’re invited to Tatulogue');
    assert.match(tags['og:description'], /with invite code inkmaster\./);
    assert.equal(tags['og:image'], 'https://tatulogue.com/images/share/share-card.jpg');
    assert.equal(clicks()[0].raw_payload.bot, true);
    assert.equal(visits()[0].is_bot, true);
  }
});

test('scanning the desktop QR on Android keeps the referral and marks the click and the tap as via QR', async () => {
  const res = await get('/get/inkmaster?via=qr', UA.android);
  const html = await res.text();
  assert.match(html, /href="\/get\/inkmaster\/store\?to=android&amp;via=qr"/);
  const tap = await get('/get/inkmaster/store?to=android&via=qr', UA.android);
  assert.equal(androidAppReadsCode(playReferrer(tap.headers.get('location'))), 'inkmaster');
  assert.deepEqual(visits().map((v) => [v.src, v.via, v.store]), [['direct', 'qr', null], ['store_button', 'qr', 'android']]);
  assert.equal(clicks()[0].raw_payload.via, 'qr');
  assert.equal(clicks()[0].raw_payload.user_agent, UA.android);
});

test('scanning the desktop QR on iPhone still gets the clipboard token', async () => {
  const res = await get('/get/inkmaster?via=qr', UA.iphone);
  assert.match(await res.text(), /var ios = "inkmaster";/);
  assert.equal(clicks()[0].raw_payload.via, 'qr');
});

test('a failed click log never blocks the invite page', async () => {
  globalThis.fetch = async () => { throw new Error('network down'); };
  const origError = console.error;
  console.error = () => {};
  try {
    const res = await get('/get/inkmaster', UA.android);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /<p class="code" id="code">inkmaster<\/p>/);
  } finally {
    console.error = origError;
  }
});

test('/get/:code counts every visit, also codes that are not affiliates yet', async () => {
  await get('/get/wear', UA.iphone);
  await get('/get/wear?src=hoodie', UA.android);
  await get('/get/wear?via=qr', UA.desktop);
  await get('/get/notyet', UA.android);
  assert.deepEqual(visits(), [
    { link: 'get', code: 'wear', src: 'direct', platform: 'ios', via: null, country: null, is_bot: false, store: null },
    { link: 'get', code: 'wear', src: 'hoodie', platform: 'android', via: null, country: null, is_bot: false, store: null },
    { link: 'get', code: 'wear', src: 'direct', platform: 'desktop', via: 'qr', country: null, is_bot: false, store: null },
    { link: 'get', code: 'notyet', src: 'direct', platform: 'android', via: null, country: null, is_bot: false, store: null },
  ]);
  // The affiliate click log is unchanged.
  assert.equal(clicks().length, 4);
});

test('visit rows hold no user agent or other personal data', async () => {
  await get('/app?src=blog', UA.iphone);
  await get('/get/inkmaster', UA.android);
  for (const row of visits()) {
    assert.deepEqual(Object.keys(row).sort(), ['code', 'country', 'is_bot', 'link', 'platform', 'src', 'store', 'via']);
    assert.ok(!JSON.stringify(row).includes('Mozilla'));
  }
});

test('the country comes from Cloudflare, two letters only', async () => {
  const req = (cf) => {
    const r = new Request('https://tatulogue.com/app?src=poster', { headers: { 'user-agent': UA.iphone } });
    Object.defineProperty(r, 'cf', { value: cf });
    return worker.fetch(r, env);
  };
  await req({ country: 'MX' });
  await req({ country: '<b>' });
  await req(undefined);
  assert.deepEqual(visits().map((v) => v.country), ['MX', null, null]);
});

test('bots and link previews are flagged, not dropped', async () => {
  await get('/app?src=poster', 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)');
  await get('/app?src=poster', 'WhatsApp/2.23.20.0');
  await get('/app?src=poster', '');
  await get('/app?src=poster', UA.android);
  assert.deepEqual(visits().map((v) => v.is_bot), [true, true, true, false]);
});

test('AI assistants that open a pasted link are flagged as bots', async () => {
  const fetchers = [
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +Claude-User@anthropic.com)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +https://www.anthropic.com)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)',
    'meta-externalfetcher/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; MistralAI-User/1.0; +https://docs.mistral.ai/robots)',
  ];
  for (const ua of fetchers) await get('/app?src=poster', ua);
  await get('/app?src=poster', UA.iphone);
  assert.deepEqual(visits().map((v) => v.is_bot), [...fetchers.map(() => true), false]);
});

test('HEAD requests are not counted as visits', async () => {
  const res = await worker.fetch(
    new Request('https://tatulogue.com/app?src=poster', { method: 'HEAD', headers: { 'user-agent': UA.iphone } }),
    env,
  );
  assert.equal(res.status, 302);
  assert.equal(visits().length, 0);
});

test('logging runs after the response through waitUntil, so the redirect never waits', async () => {
  let release;
  const pending = new Promise((r) => { release = r; });
  globalThis.fetch = async (url, init) => {
    await pending; // Supabase hangs
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  const waited = [];
  const ctx = { waitUntil: (p) => waited.push(p) };
  const req = (path, ua) => worker.fetch(new Request(`https://tatulogue.com${path}`, { headers: { 'user-agent': ua } }), env, ctx);

  const app = await req('/app?src=poster', UA.iphone);
  assert.equal(app.status, 302);
  const ref = await req('/get/inkmaster', UA.android);
  assert.equal(ref.status, 200);
  assert.equal(logged.length, 0); // responses came back while the writes were still pending
  assert.equal(waited.length, 2);

  release();
  await Promise.all(waited);
  assert.equal(visits().length, 2);
  assert.equal(clicks().length, 1);
});

test('a failed visit log never blocks the smart link', async () => {
  globalThis.fetch = async () => new Response('relation does not exist', { status: 404 });
  const origError = console.error;
  console.error = () => {};
  try {
    const res = await get('/app?src=poster', UA.iphone);
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  } finally {
    console.error = origError;
  }
});

test('/get with a bad code falls through to the static site', async () => {
  const res = await get('/get/bad.code', UA.android);
  assert.equal(await res.text(), 'asset');
  assert.equal(logged.length, 0);
});

test('/app on Android: Play with a utm-only referrer the app never reads as a referral', async () => {
  const res = await get('/app?src=home_header', UA.android);
  assert.equal(res.status, 302);
  const ref = playReferrer(res.headers.get('location'));
  assert.equal(ref, 'utm_source=tatulogue.com&utm_medium=smart_link&utm_campaign=home_header');
  assert.equal(androidAppReadsCode(ref), null);
  assert.equal(clicks().length, 0);
  assert.deepEqual(visits(), [
    { link: 'app', code: null, src: 'home_header', platform: 'android', via: null, country: null, is_bot: false, store: 'android' },
  ]);
});

test('/app on iPhone: straight to the App Store, the visit counted with its source', async () => {
  const res = await get('/app/?src=shopkit-card', UA.iphone);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  assert.equal(clicks().length, 0);
  assert.deepEqual(visits(), [
    { link: 'app', code: null, src: 'shopkit-card', platform: 'ios', via: null, country: null, is_bot: false, store: 'ios' },
  ]);
});

test('/app on desktop: QR page that encodes the same smart link, marked as a scan', async () => {
  const res = await get('/app?src=hoodie', UA.desktop);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes(qrSvg('https://tatulogue.com/app?src=hoodie&via=qr', 'QR code: scan with your phone to get the Tatulogue app')));
  assert.match(html, /utm_campaign=smart_link_hoodie/);
  // The web app credits a sign-up from this page's web link to this src.
  assert.match(html, /href="https:\/\/app\.tatulogue\.com\/\?[^"]*&amp;src=smart_link_hoodie"/);
  assert.doesNotMatch(html, /referral code/);
  assert.equal(clicks().length, 0);
  assert.equal(visits()[0].platform, 'desktop');
  assert.equal(visits()[0].via, null);
  assert.equal(visits()[0].store, null);
});

test('scanning the /app QR page on a phone is counted as a scan of that source', async () => {
  const res = await get('/app?src=hoodie&via=qr', UA.iphone);
  assert.equal(res.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  assert.deepEqual(
    { src: visits()[0].src, platform: visits()[0].platform, via: visits()[0].via },
    { src: 'hoodie', platform: 'ios', via: 'qr' },
  );
});

test('/app ignores an unsafe src', async () => {
  const res = await get('/app?src=%3Cscript%3E', UA.android);
  assert.match(playReferrer(res.headers.get('location')), /utm_campaign=direct$/);
  const page = await (await get('/app?src=%22%3E%3Cimg', UA.desktop)).text();
  assert.doesNotMatch(page, /<img/);
});

test('every other path is served from the static build', async () => {
  await get('/blog/what-is-tatulogue', UA.desktop);
  await get('/apps', UA.android);
  assert.deepEqual(assetsHit, ['/blog/what-is-tatulogue', '/apps']);
});

// The migration lets the public key insert only the columns the worker sends
// (so nobody can choose created_at). If the worker starts sending another
// column, every visit insert would be refused: keep the two lists equal.
test('visit rows send exactly the columns the migrations grant insert on, with return=minimal', async () => {
  const migration = (name) => readFileSync(new URL(`../supabase/migrations/${name}`, import.meta.url), 'utf8');
  const sql = migration('20261213000001_app_link_visits.sql');
  assert.match(sql, /revoke insert on public\.app_link_visits from anon, authenticated;/);
  // The first migration's grant, plus store from 20261214210000_app_link_visit_store.sql.
  const granted = [sql, migration('20261214210000_app_link_visit_store.sql')]
    .flatMap((text) => [...text.matchAll(/grant insert \(([^)]+)\)\s+on public\.app_link_visits to anon, authenticated;/g)])
    .flatMap((m) => m[1].split(',').map((c) => c.trim()))
    .sort();
  assert.ok(granted.includes('link') && granted.includes('store'), 'column-level insert grants are in the migrations');

  const headers = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).endsWith('/rest/v1/app_link_visits')) headers.push(new Headers(init.headers));
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
  await get('/app?src=kit', UA.iphone);
  await get('/get/wear?src=hoodie', UA.android);
  await get('/app', UA.desktop);
  assert.equal(visits().length, 3);
  for (const row of visits()) assert.deepEqual(Object.keys(row).sort(), granted);
  // Without return=minimal PostgREST would read the row back, which anon may not.
  for (const h of headers) assert.equal(h.get('prefer'), 'return=minimal');
});

// Links the app shares: "Copy link" / "More apps" hand out /post/<id>, and the
// Instagram caption names tatulogue.com/@<username>. Both used to fall through
// to the static site's not-found page.
const POST = '/post/0a5405ad-1c0d-432f-88ec-9a49cb29c7e7';

test('a shared post link on iPhone goes to the App Store, counted as share_post', async () => {
  const res = await get(POST, UA.iphone);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  assert.deepEqual(visits(), [
    { link: 'app', code: null, src: 'share_post', platform: 'ios', via: null, country: null, is_bot: false, store: 'ios' },
  ]);
  assert.equal(clicks().length, 0);
  assert.deepEqual(assetsHit, []);
});

test('a shared post link on Android goes to Play with a share_post referrer, never a referral', async () => {
  const res = await get(`${POST}/`, UA.android);
  assert.equal(res.status, 302);
  const ref = playReferrer(res.headers.get('location'));
  assert.equal(ref, 'utm_source=tatulogue.com&utm_medium=smart_link&utm_campaign=share_post');
  assert.equal(androidAppReadsCode(ref), null);
  assert.equal(visits()[0].src, 'share_post');
});

test('a shared post link on desktop: its own QR page, and the scan counts under share_post', async () => {
  const res = await get(POST, UA.desktop);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'private, no-store');
  const html = await res.text();
  assert.match(html, /<h1>Someone shared a post with you<\/h1>/);
  assert.match(html, /<title>A post shared with you on Tatulogue<\/title>/);
  assert.match(html, /name="robots" content="noindex"/);
  assert.ok(html.includes(qrSvg('https://tatulogue.com/app?src=share_post&via=qr', 'QR code: scan with your phone to get the Tatulogue app')));
  assert.match(html, /utm_campaign=smart_link_share_post/);
  // The id from the address is not echoed on the page.
  assert.doesNotMatch(html, /0a5405ad/);
  assert.equal(visits()[0].platform, 'desktop');
});

test('a shared @username link works like a post link, counted as share_profile', async () => {
  const ios = await get('/@ink.by_sam', UA.iphone);
  assert.equal(ios.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  const android = await get('/%40ink.by_sam', UA.android);
  assert.match(playReferrer(android.headers.get('location')), /utm_campaign=share_profile$/);
  const page = await (await get('/@ink.by_sam/', UA.desktop)).text();
  assert.match(page, /Someone shared a profile with you/);
  assert.doesNotMatch(page, /ink\.by_sam/);
  assert.deepEqual(visits().map((v) => [v.link, v.src, v.code]), [
    ['app', 'share_profile', null],
    ['app', 'share_profile', null],
    ['app', 'share_profile', null],
  ]);
  assert.deepEqual(assetsHit, []);
});

test('link previews of a shared link are flagged as bots, and HEAD is not counted', async () => {
  await get(POST, 'WhatsApp/2.23.20.0');
  await worker.fetch(new Request(`https://tatulogue.com${POST}`, { method: 'HEAD', headers: { 'user-agent': UA.iphone } }), env);
  assert.deepEqual(visits().map((v) => v.is_bot), [true]);
});

test('addresses that only look like shared links still go to the static site', async () => {
  await get('/post', UA.android);
  await get('/post/', UA.android);
  await get('/post/a/b', UA.android);
  await get('/post/bad.id', UA.android);
  await get('/@', UA.android);
  await get('/@bad/name', UA.android);
  await get('/@<script>', UA.android);
  await get('/posts/abc', UA.android);
  assert.equal(assetsHit.length, 8);
  assert.equal(logged.length, 0);
});

// Link previews: iMessage, WhatsApp, Instagram/Facebook, X, Slack and Telegram
// read Open Graph / Twitter card tags from the first HTML response of a shared
// link. Profiles show what users_public lets anyone read; posts can't be read
// without signing in, so a post link always gets the branded card.
const CRAWLER = {
  imessage: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0',
  whatsapp: 'WhatsApp/2.23.20.0 A',
  facebook: 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  twitter: 'Twitterbot/1.0',
  googlePhone: 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
};
const AVATAR = 'https://media.tatulogue.com/uploads/e186f8ce-5c19-4284-ad3e-6ef220d76a33/1772755303143000_avatar.jpg';
const SAM = { username: 'ink.by_sam', display_name: 'Sam Ink', bio: 'Fine line and blackwork.\n Books open.', avatar: AVATAR, user_type: 'artist' };

// <meta property|name="key" content="..."> values, unescaped back.
const metaTags = (html) => {
  const tags = {};
  for (const m of html.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)">/g)) {
    tags[m[1]] = m[2].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }
  return tags;
};
const page = async (path, ua) => {
  const res = await get(path, ua);
  assert.equal(res.status, 200, `${path} answers with the page`);
  const html = await res.text();
  return { html, tags: metaTags(html), head: html.slice(0, html.indexOf('</head>')) };
};

test('a shared post link: branded card and general wording, in the first HTML, with no lookup', async () => {
  for (const ua of Object.values(CRAWLER)) {
    const { tags, head } = await page(POST, ua);
    assert.equal(tags['og:title'], 'A post shared with you on Tatulogue');
    assert.equal(tags['og:description'], 'See it on Tatulogue, the free app made for tattooers and tattoo culture. Get the app free, or join on the web.');
    assert.equal(tags['og:image'], 'https://tatulogue.com/images/share/share-card.jpg');
    assert.equal(tags['og:image:width'], '1200');
    assert.equal(tags['og:image:height'], '630');
    assert.equal(tags['og:site_name'], 'Tatulogue');
    assert.equal(tags['twitter:card'], 'summary_large_image');
    assert.equal(tags['twitter:image'], tags['og:image']);
    assert.equal(tags['twitter:title'], tags['og:title']);
    assert.equal(tags.description, tags['og:description']);
    // No script builds the tags; they are in the head as served.
    assert.match(head, /property="og:image"/);
    assert.doesNotMatch(head, /<script/);
    assert.doesNotMatch(head, /0a5405ad/);
  }
  // Posts can't be read without signing in, so nothing is asked for.
  assert.equal(lookups.length, 0);
});

test('the branded card is in the site, a 1200 x 630 JPEG small enough for WhatsApp', () => {
  const card = readFileSync(new URL('../public/images/share/share-card.jpg', import.meta.url));
  assert.equal(card.readUInt16BE(0), 0xffd8);
  // Find the frame header (SOF0 or SOF2) for its size.
  let i = 2;
  while (i < card.length) {
    const marker = card.readUInt16BE(i);
    const length = card.readUInt16BE(i + 2);
    if (marker === 0xffc0 || marker === 0xffc2) {
      assert.deepEqual([card.readUInt16BE(i + 7), card.readUInt16BE(i + 5)], [1200, 630]);
      break;
    }
    i += 2 + length;
  }
  assert.ok(i < card.length, 'frame header found');
  assert.ok(card.length < 300_000, `${card.length} bytes`);
});

test('a crawler with a phone in its user agent still gets the page, not a store redirect', async () => {
  const res = await get(POST, CRAWLER.googlePhone);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /property="og:image"/);
  assert.deepEqual(visits().map((v) => [v.platform, v.is_bot]), [['android', true]]);
});

test('phones are still redirected at once, with no preview lookup', async () => {
  answerLookup = () => assert.fail('no lookup for a phone');
  assert.equal((await get(POST, UA.iphone)).status, 302);
  assert.equal((await get('/@ink.by_sam', UA.android)).status, 302);
  assert.equal(lookups.length, 0);
});

test('a shared profile link shows the public avatar, name and bio', async () => {
  answerLookup = () => json([SAM]);
  const { tags, html } = await page('/@ink.by_sam', CRAWLER.whatsapp);
  assert.equal(tags['og:title'], 'Sam Ink (@ink.by_sam) on Tatulogue');
  assert.equal(tags['og:description'], 'Fine line and blackwork. Books open.');
  assert.equal(tags['og:image'], AVATAR);
  assert.equal(tags['og:image:alt'], 'Sam Ink on Tatulogue');
  assert.equal(tags['og:image:width'], undefined);
  assert.equal(tags['twitter:card'], 'summary');
  assert.match(html, /<title>Sam Ink \(@ink\.by_sam\) on Tatulogue<\/title>/);
  // Only the public profile view, only public fields, matched exactly.
  const [l] = lookups;
  const q = new URL(l.url);
  assert.equal(q.pathname, '/rest/v1/users_public');
  assert.equal(q.searchParams.get('select'), 'username,display_name,bio,avatar,user_type');
  assert.equal(q.searchParams.get('username'), 'eq.ink.by_sam');
  assert.equal(q.searchParams.get('limit'), '1');
  assert.equal(l.method, 'GET');
  assert.doesNotMatch(l.url, /email|full_name|address|latitude/);
  assert.equal(JSON.parse(atob(l.headers.get('apikey').split('.')[1])).role, 'anon');
  assert.equal(lookups.length, 1);
});

test('a profile link looks the name up in lower case, also with %40 and a trailing slash', async () => {
  answerLookup = () => json([SAM]);
  await page('/%40Ink.By_Sam/', CRAWLER.facebook);
  assert.equal(new URL(lookups[0].url).searchParams.get('username'), 'eq.ink.by_sam');
});

test('a profile with no display name, bio or avatar: handle, standard wording and the card', async () => {
  answerLookup = () => json([{ username: 'newbie', display_name: null, bio: '  ', avatar: null, user_type: 'canvas' }]);
  const { tags } = await page('/@newbie', CRAWLER.twitter);
  assert.equal(tags['og:title'], '@newbie on Tatulogue');
  assert.equal(tags['og:description'], 'On Tatulogue, the free app made for tattooers and tattoo culture.');
  assert.equal(tags['og:image'], 'https://tatulogue.com/images/share/share-card.jpg');
  assert.equal(tags['twitter:card'], 'summary_large_image');
});

test('an artist with no bio gets the artist line', async () => {
  answerLookup = () => json([{ ...SAM, bio: null }]);
  const { tags } = await page('/@ink.by_sam', CRAWLER.whatsapp);
  assert.equal(tags['og:description'], 'Tattoo artist on Tatulogue. See their work in the free app made for tattooers and tattoo culture.');
});

test('an unknown username gets the general wording and never repeats the address', async () => {
  const { tags, html } = await page('/@made.up_name', CRAWLER.imessage);
  assert.equal(tags['og:title'], 'A profile shared with you on Tatulogue');
  assert.equal(tags['og:image'], 'https://tatulogue.com/images/share/share-card.jpg');
  assert.doesNotMatch(html, /made\.up_name/);
});

test('only unsigned image files on media.tatulogue.com are shown; anything else falls back to the card', async () => {
  const bad = [
    `${AVATAR}?token=abc`,
    'https://wvndcypeecniuzrnwnmx.supabase.co/storage/v1/object/sign/posts/a.jpg?token=x',
    'http://media.tatulogue.com/uploads/a/b.jpg',
    'https://media.tatulogue.com.evil.com/uploads/a/b.jpg',
    'https://media.tatulogue.com/uploads/a/clip.mp4',
    'https://media.tatulogue.com/other/a.jpg',
    'javascript:alert(1)//.jpg',
    '',
  ];
  for (const avatar of bad) {
    answerLookup = () => json([{ ...SAM, avatar }]);
    const { tags } = await page('/@ink.by_sam', CRAWLER.whatsapp);
    assert.equal(tags['og:image'], 'https://tatulogue.com/images/share/share-card.jpg', avatar);
    assert.equal(tags['og:title'], 'Sam Ink (@ink.by_sam) on Tatulogue');
  }
});

test('profile text is escaped and cut to one short line', async () => {
  answerLookup = () =>
    json([{ ...SAM, display_name: 'Sam "the" <b>Ink</b>', bio: `"><script>alert(1)</script> ${'word '.repeat(60)}` }]);
  const { tags, html } = await page('/@ink.by_sam', CRAWLER.whatsapp);
  assert.doesNotMatch(html, /<script>alert/);
  assert.doesNotMatch(html, /<b>Ink/);
  assert.equal(tags['og:title'], 'Sam "the" <b>Ink</b> (@ink.by_sam) on Tatulogue');
  assert.ok(tags['og:description'].length <= 160);
  assert.ok(tags['og:description'].endsWith('…'));
});

test('a broken or failed profile lookup gets the general preview', async () => {
  for (const answer of [() => json({ oops: true }), () => new Response('not json', { status: 200 }), () => json(null), () => json({ message: 'down' }, 503), async () => { throw new Error('network'); }]) {
    answerLookup = answer;
    const { tags } = await page('/@ink.by_sam', CRAWLER.whatsapp);
    assert.equal(tags['og:title'], 'A profile shared with you on Tatulogue');
    assert.equal(tags['og:image'], 'https://tatulogue.com/images/share/share-card.jpg');
  }
});

test('a slow lookup gives up after 1.5 seconds and serves the general preview', async () => {
  answerLookup = (url, init) =>
    new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))));
  const started = Date.now();
  const { tags } = await page('/@ink.by_sam', CRAWLER.whatsapp);
  const took = Date.now() - started;
  assert.ok(took >= 1400 && took < 3000, `${took} ms`);
  assert.equal(tags['og:title'], 'A profile shared with you on Tatulogue');
});

test('people on a computer get the same tags, and the page body is unchanged', async () => {
  answerLookup = () => json([SAM]);
  const { tags, html } = await page('/@ink.by_sam', UA.desktop);
  assert.equal(tags['og:image'], AVATAR);
  assert.match(html, /<h1>Someone shared a profile with you<\/h1>/);
  assert.equal(visits()[0].is_bot, false);
});

test('the /app page carries no share preview and makes no lookup', async () => {
  const app = await (await get('/app', CRAWLER.whatsapp)).text();
  assert.doesNotMatch(app, /og:image/);
  assert.equal(lookups.length, 0);
});

// Which store each visit was sent to (20261214210000_app_link_visit_store.sql):
// 'ios' for the App Store, 'android' for Google Play, null for a page.

test('an App Store badge tap on a computer goes to the App Store and is logged as store ios', async () => {
  const res = await get('/app?src=blog_snake-tattoo-meaning&store=ios', UA.desktop);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  // A plain app button on a computer ends on the QR page: no store.
  await get('/app?src=blog_snake-tattoo-meaning', UA.desktop);
  assert.deepEqual(visits(), [
    { link: 'app', code: null, src: 'blog_snake-tattoo-meaning', platform: 'desktop', via: null, country: null, is_bot: false, store: 'ios' },
    { link: 'app', code: null, src: 'blog_snake-tattoo-meaning', platform: 'desktop', via: null, country: null, is_bot: false, store: null },
  ]);
});

test('store=ios goes to the App Store from an Android phone too, logged as ios', async () => {
  const res = await get('/app?src=home_modal&store=ios&cc=mx', UA.android);
  assert.equal(res.headers.get('location'), 'https://apps.apple.com/mx/app/tatulogue/id6794140876');
  assert.deepEqual(visits().map((v) => [v.platform, v.store]), [['android', 'ios']]);
});

test('store=android goes to Google Play on any device, with the utm-only referrer, logged as android', async () => {
  for (const ua of [UA.desktop, UA.iphone]) {
    const res = await get('/app?src=tattoo-styles&store=android', ua);
    assert.equal(res.status, 302);
    const ref = playReferrer(res.headers.get('location'));
    assert.equal(ref, 'utm_source=tatulogue.com&utm_medium=smart_link&utm_campaign=tattoo-styles');
    assert.equal(androidAppReadsCode(ref), null);
  }
  assert.deepEqual(visits().map((v) => [v.platform, v.store]), [['desktop', 'android'], ['ios', 'android']]);
});

test('an unknown store value is ignored: the device decides, as before', async () => {
  const page = await get('/app?src=blog&store=web', UA.desktop);
  assert.equal(page.status, 200);
  const phone = await get('/app?src=blog&store=%3Cx%3E', UA.iphone);
  assert.equal(phone.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  assert.deepEqual(visits().map((v) => v.store), [null, 'ios']);
});

test('the logged store matches where the response went, on every link', async () => {
  const cases = [
    ['/app?src=hoodie', UA.iphone, 'ios'],
    ['/app?src=hoodie', UA.android, 'android'],
    ['/app?src=hoodie', UA.desktop, null],
    [POST, UA.iphone, 'ios'],
    [POST, UA.android, 'android'],
    [POST, UA.desktop, null],
    // A crawler with a phone in its user agent gets the page, not the store.
    [POST, CRAWLER.googlePhone, null],
    [`${POST}?store=ios`, UA.desktop, 'ios'],
    // Every invite link answers with a page; its store buttons go on.
    ['/get/inkmaster', UA.android, null],
    ['/get/inkmaster', UA.iphone, null],
    ['/get/inkmaster', UA.desktop, null],
    ['/get/inkmaster/store?to=android', UA.android, 'android'],
    ['/get/inkmaster/store?to=ios', UA.iphone, 'ios'],
    ['/get/inkmaster/store', UA.iphone, 'ios'],
    ['/get/inkmaster/store?to=ios', UA.desktop, 'ios'],
  ];
  for (const [path, ua, store] of cases) {
    logged = [];
    const res = await get(path, ua);
    const loc = res.headers.get('location') || '';
    const wentTo = loc.startsWith('https://apps.apple.com/') ? 'ios' : loc.startsWith('https://play.google.com/') ? 'android' : null;
    assert.equal(wentTo, store, `${path} went to ${wentTo}`);
    assert.equal(visits()[0].store, store, `${path} logged ${visits()[0].store}`);
  }
});

// Ship order: the Worker may go live before the migration. PostgREST then
// refuses a row naming store (PGRST204, or 42501 before the grant), and the
// row is written again without it, so no visit is lost.
function supabaseWithout(storeError) {
  const attempts = [];
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (String(url).endsWith('/rest/v1/app_link_visits')) {
      attempts.push(body);
      if ('store' in body && storeError) return json(storeError.body, storeError.status);
    }
    logged.push({ url: String(url), body });
    return new Response(null, { status: 201 });
  };
  return attempts;
}

test('before the store column exists, the visit is written again without it', async () => {
  const attempts = supabaseWithout({
    status: 400,
    body: { code: 'PGRST204', details: null, hint: null, message: "Could not find the 'store' column of 'app_link_visits' in the schema cache" },
  });
  const res = await get('/app?src=blog&store=ios', UA.desktop);
  assert.equal(res.status, 302);
  assert.equal(attempts.length, 2);
  assert.equal(attempts[0].store, 'ios');
  assert.deepEqual(visits(), [
    { link: 'app', code: null, src: 'blog', platform: 'desktop', via: null, country: null, is_bot: false },
  ]);
});

test('before the store grant exists, the visit is written again without it', async () => {
  const attempts = supabaseWithout({
    status: 401,
    body: { code: '42501', details: null, hint: null, message: 'permission denied for table app_link_visits' },
  });
  await get('/get/wear', UA.android);
  assert.equal(attempts.length, 2);
  assert.equal(visits().length, 1);
  assert.equal('store' in visits()[0], false);
});

test('other refusals are not retried', async () => {
  const origError = console.error;
  console.error = () => {};
  try {
    const attempts = supabaseWithout({ status: 400, body: { code: '23514', message: 'violates check constraint' } });
    await get('/app?src=blog', UA.iphone);
    supabaseWithout({ status: 503, body: { message: 'down' } });
    const res = await get('/app?src=blog', UA.iphone);
    assert.equal(res.status, 302);
    assert.equal(attempts.length, 1);
  } finally {
    console.error = origError;
  }
});

test('once the column exists, one write carries the store', async () => {
  const attempts = supabaseWithout(null);
  await get('/app?src=blog&store=ios', UA.desktop);
  assert.equal(attempts.length, 1);
  assert.equal(visits()[0].store, 'ios');
});

// --- iPhones, web app first (IPHONE_WEB_FIRST on) -----------------------------
//
// While the iPhone app can't open on iOS 27, every app link leads iPhones to
// the web app, with the App Store as a smaller second choice. Android phones
// and computers get exactly what they get with the switch off.

const envOn = { ASSETS: assets, IPHONE_WEB_FIRST: true };
const getOn = (path, ua) =>
  worker.fetch(new Request(`https://tatulogue.com${path}`, { headers: { 'user-agent': ua } }), envOn);
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IOS27 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';
const INSTAGRAM_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22C152 Instagram 360.0.0.0.0 (iPhone15,3; iOS 18_2; en_US)';

const hrefOf = (html, id) => {
  const m = html.match(new RegExp(`id="${id}" href="([^"]+)"`)) || html.match(new RegExp(`href="([^"]+)"[^>]*id="${id}"`));
  return m && m[1].replace(/&amp;/g, '&');
};

test('the worker follows the switch in lib/appStoreLink.js when nothing stands in for it', async () => {
  const res = await worker.fetch(
    new Request('https://tatulogue.com/app?src=home_header', { headers: { 'user-agent': UA.iphone } }),
    { ASSETS: assets },
  );
  assert.equal(res.status, IPHONE_WEB_FIRST ? 200 : 302);
  // A dashboard variable is a string, and never turns the switch.
  const str = await worker.fetch(
    new Request('https://tatulogue.com/app?src=home_header', { headers: { 'user-agent': UA.iphone } }),
    { ASSETS: assets, IPHONE_WEB_FIRST: String(!IPHONE_WEB_FIRST) },
  );
  assert.equal(str.status, IPHONE_WEB_FIRST ? 200 : 302);
});

test('switch on: /app on any iPhone or iPad leads with the web app, the App Store second', async () => {
  for (const ua of [UA.iphone, IOS27, IPAD, INSTAGRAM_IPHONE]) {
    logged = [];
    const res = await getOn('/app?src=home_header', ua);
    assert.equal(res.status, 200, ua);
    assert.equal(res.headers.get('cache-control'), 'private, no-store');
    const html = await res.text();
    assert.match(html, /<html lang="en">/);
    assert.match(html, /<h1>Join Tatulogue free<\/h1>/);
    assert.match(html, />Join free on the web &rarr;<\/a>/);
    assert.match(html, />Or get the iPhone app on the App Store<\/a>/);
    assert.ok(html.indexOf('id="web"') < html.indexOf('id="store"'), 'the web app comes first');
    const web = new URL(hrefOf(html, 'web'));
    assert.equal(web.origin, 'https://app.tatulogue.com');
    assert.equal(web.searchParams.get('src'), 'smart_link_home_header');
    assert.equal(web.searchParams.get('utm_medium'), 'iphone_page');
    assert.equal(hrefOf(html, 'store'), '/app?src=home_header&pick=ios');
    // Nothing on the page says why.
    assert.doesNotMatch(html, /crash|close|broken|iOS 27|apple-itunes-app/i);
    // Brand: the button is the orange-to-red gradient, never amber.
    assert.match(html, /linear-gradient\(135deg,#F48D17,#F12711\)/);
    assert.doesNotMatch(html, /#F5AF19/i);
    // A page, so the visit's store is null.
    assert.deepEqual(visits().map((v) => [v.src, v.platform, v.store]), [['home_header', 'ios', null]]);
  }
});

test('switch on: the App Store link on the iPhone page is counted, then goes to the App Store', async () => {
  const tap = await getOn('/app?src=home_header&pick=ios', IOS27);
  assert.equal(tap.status, 302);
  assert.equal(tap.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  assert.deepEqual(visits().map((v) => [v.src, v.platform, v.store]), [['home_header', 'ios', 'ios']]);
});

test('switch on: an App Store badge on a Spanish page gives the page in Spanish, and keeps the Mexican store', async () => {
  const res = await getOn('/app?src=blog_banner_es&cc=mx', UA.iphone);
  const html = await res.text();
  assert.match(html, /<html lang="es-MX">/);
  assert.match(html, /<h1>Únete gratis a Tatulogue<\/h1>/);
  assert.match(html, />Únete gratis en la web &rarr;<\/a>/);
  assert.match(html, />O descarga la app para iPhone en el App Store<\/a>/);
  assert.equal(new URL(hrefOf(html, 'web')).searchParams.get('src'), 'smart_link_blog_banner_es');
  assert.equal(hrefOf(html, 'store'), '/app?src=blog_banner_es&pick=ios&cc=mx');
  const tap = await getOn(hrefOf(html, 'store'), UA.iphone);
  assert.match(tap.headers.get('location'), /^https:\/\/apps\.apple\.com\/mx\//);

  const badge = await getOn('/app?src=blog_x&store=ios', UA.iphone);
  assert.equal(badge.status, 200);
  assert.equal(hrefOf(await badge.text(), 'store'), '/app?src=blog_x&pick=ios');
});

test('switch on: a scan of a QR page keeps its mark on the App Store link', async () => {
  const html = await (await getOn('/app?src=hoodie&via=qr', UA.iphone)).text();
  assert.equal(hrefOf(html, 'store'), '/app?src=hoodie&pick=ios&via=qr');
  logged = [];
  await getOn(hrefOf(html, 'store'), UA.iphone);
  assert.deepEqual(visits().map((v) => [v.src, v.via, v.store]), [['hoodie', 'qr', 'ios']]);
});

test('switch on: Android phones and computers get exactly what they got with it off', async () => {
  const paths = ['/app?src=home_header', '/app?src=x&store=ios', '/app?src=x&store=android', '/app?src=x&cc=mx', POST, '/@ink.by_sam'];
  for (const ua of [UA.android, UA.desktop, CRAWLER.imessage, CRAWLER.googlePhone]) {
    for (const path of paths) {
      logged = [];
      const off = await get(path, ua);
      const offVisits = visits();
      logged = [];
      const on = await getOn(path, ua);
      assert.equal(on.status, off.status, `${path} ${ua}`);
      assert.equal(on.headers.get('location'), off.headers.get('location'), `${path} ${ua}`);
      assert.equal(await on.text(), await off.text(), `${path} ${ua}`);
      assert.deepEqual(visits(), offVisits, `${path} ${ua}`);
    }
  }
  // A Google Play badge tapped on an iPhone still goes to Google Play.
  const play = await getOn('/app?src=x&store=android', UA.iphone);
  assert.equal(play.status, 302);
  assert.match(play.headers.get('location'), /^https:\/\/play\.google\.com\//);
});

test('switch on: shared links on iPhone lead with the web app; crawlers still get the preview', async () => {
  answerLookup = () => assert.fail('no lookup for a phone');
  const res = await getOn(POST, UA.iphone);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<h1>Someone shared a post with you<\/h1>/);
  assert.equal(new URL(hrefOf(html, 'web')).searchParams.get('src'), 'smart_link_share_post');
  assert.equal(hrefOf(html, 'store'), '/app?src=share_post&pick=ios');
  const profile = await (await getOn('/@ink.by_sam', UA.iphone)).text();
  assert.match(profile, /<h1>Someone shared a profile with you<\/h1>/);
  assert.equal(lookups.length, 0);
  assert.deepEqual(visits().map((v) => [v.src, v.store]), [['share_post', null], ['share_profile', null]]);

  answerLookup = DEFAULT_LOOKUP;
  const crawler = await getOn(POST, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) facebookexternalhit/1.1');
  assert.match(await crawler.text(), /property="og:image"/);
});

test('switch on: an iPhone invite page leads with the web app, carrying the code; the App Store button keeps its token', async () => {
  const res = await getOn('/get/inkmaster', IOS27);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<p class="code" id="code">inkmaster<\/p>/);
  const webHref = html.match(/<a class="go web" href="([^"]+)">Join free on the web &rarr;<\/a>/);
  assert.ok(webHref, 'web app button');
  const web = new URL(webHref[1].replace(/&amp;/g, '&'));
  assert.equal(web.origin, 'https://app.tatulogue.com');
  assert.equal(web.searchParams.get('ref'), 'inkmaster');
  assert.equal(web.searchParams.get('src'), 'referral_inkmaster');
  assert.equal(web.searchParams.get('utm_campaign'), 'referral_iphone');
  assert.match(html, /Sign up with email \(not Google or Apple\)\. If &ldquo;Referred by&rdquo; is empty, type <strong>inkmaster<\/strong>\./);
  assert.doesNotMatch(html, /Continue to the App Store|Allow Paste/);
  // Web app, then the code, then the App Store as a small link.
  assert.ok(html.indexOf('class="go web"') < html.indexOf('class="codebox"'));
  assert.ok(html.indexOf('class="codebox"') < html.indexOf('class="later" id="go"'));
  assert.match(html, /<a class="later" id="go" href="\/get\/inkmaster\/store\?to=ios">Or get the iPhone app on the App Store<\/a>/);
  // The App Store link still writes the clipboard token first.
  assert.match(html, /var ios = "inkmaster";/);
  assert.match(html, /linear-gradient\(135deg,#F48D17,#F12711\)/);

  logged = [];
  const tap = await getOn('/get/inkmaster/store?to=ios', IOS27);
  assert.equal(tap.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  assert.deepEqual(visits().map((v) => [v.src, v.store]), [['store_button', 'ios']]);

  const qr = await (await getOn('/get/inkmaster?via=qr', UA.iphone)).text();
  assert.match(qr, /href="\/get\/inkmaster\/store\?to=ios&amp;via=qr">Or get the iPhone app/);
});

test('switch on: invite pages on Android, computers and crawlers are unchanged', () => {
  const url = new URL('https://tatulogue.com/get/inkmaster');
  const invite = { code: 'inkmaster', known: true, inviter: null };
  for (const platform of ['android', 'web']) {
    for (const via of [undefined, 'qr']) {
      assert.equal(invitePage({ invite, platform, url, via, webFirst: true }), invitePage({ invite, platform, url, via, webFirst: false }));
    }
  }
});

test('switch on: the logged store matches where each iPhone link went', async () => {
  const cases = [
    ['/app?src=a', null],
    ['/app?src=a&store=ios', null],
    ['/app?src=a&pick=ios', 'ios'],
    ['/app?src=a&store=android', 'android'],
    [POST, null],
  ];
  for (const [path, store] of cases) {
    const url = new URL(`https://tatulogue.com${path}`);
    assert.equal(smartLinkStore(url, UA.iphone, null, true), store, path);
    logged = [];
    const res = await getOn(path, UA.iphone);
    assert.equal(res.status, store ? 302 : 200, path);
    assert.equal(visits()[0].store, store, path);
  }
});
