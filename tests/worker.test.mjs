// Tests for the Cloudflare Worker (src/worker.js): affiliate attribution on
// /get/:code and the /app smart link. Run with `npm test` (Node 18+).
// Supabase is never called: global fetch is replaced by a recorder.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';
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
const env = { ASSETS: { fetch: async (req) => { assetsHit.push(new URL(req.url).pathname); return new Response('asset'); } } };

beforeEach(() => {
  logged = [];
  assetsHit = [];
  globalThis.fetch = async (url, init) => {
    logged.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(null, { status: 201 });
  };
});

const get = (path, ua) =>
  worker.fetch(new Request(`https://tatulogue.com${path}`, { headers: { 'user-agent': ua } }), env);

const playReferrer = (location) => decodeURIComponent(new URL(location).searchParams.get('referrer'));

test('/get/:code on Android: logs the click and redirects to Play with the affiliate referrer', async () => {
  const res = await get('/get/inkmaster', UA.android);
  assert.equal(res.status, 302);
  const loc = res.headers.get('location');
  assert.ok(loc.startsWith('https://play.google.com/store/apps/details?id=com.tatulogue.app&referrer='));
  assert.equal(androidAppReadsCode(playReferrer(loc)), 'inkmaster');
  assert.equal(logged.length, 1);
  assert.match(logged[0].url, /\/rest\/v1\/attribution_events$/);
  assert.deepEqual(
    { code: logged[0].body.affiliate_code, type: logged[0].body.event_type, platform: logged[0].body.platform },
    { code: 'inkmaster', type: 'click', platform: 'android' },
  );
  assert.equal(logged[0].body.raw_payload.via, undefined);
});

test('/get/:code on iPhone: logs the click and serves the clipboard interstitial', async () => {
  const res = await get('/get/inkmaster', UA.iphone);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /TATU_REF:inkmaster:\d+/);
  assert.match(html, /apps\.apple\.com\/us\/app\/tatulogue\/id6794140876/);
  // Apple's banner would skip the clipboard step and lose the referral.
  assert.doesNotMatch(html, /apple-itunes-app/);
  assert.equal(logged[0].body.platform, 'ios');
});

test('/get/:code on desktop: QR code that reopens the same referral link on a phone', async () => {
  const res = await get('/get/inkmaster', UA.desktop);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'private, no-store');
  const html = await res.text();
  assert.ok(html.includes(qrSvg('https://tatulogue.com/get/inkmaster?via=qr', 'QR code: scan with your phone to get the Tatulogue app')));
  assert.match(html, /referral code <strong>inkmaster<\/strong>/);
  assert.match(html, /href="https:\/\/apps\.apple\.com\/us\/app\/tatulogue\/id6794140876"/);
  assert.match(html, /href="https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.tatulogue\.app"/);
  assert.match(html, /href="https:\/\/app\.tatulogue\.com\/\?utm_source=tatulogue\.com&amp;utm_medium=qr_page&amp;utm_campaign=referral_desktop"/);
  assert.doesNotMatch(html, /apple-itunes-app/);
  assert.equal(logged[0].body.platform, 'web');
});

test('scanning the desktop QR on Android keeps the referral and marks the click as via QR', async () => {
  const res = await get('/get/inkmaster?via=qr', UA.android);
  assert.equal(res.status, 302);
  assert.equal(androidAppReadsCode(playReferrer(res.headers.get('location'))), 'inkmaster');
  assert.equal(logged[0].body.raw_payload.via, 'qr');
  assert.equal(logged[0].body.raw_payload.user_agent, UA.android);
});

test('scanning the desktop QR on iPhone still gets the clipboard token', async () => {
  const res = await get('/get/inkmaster?via=qr', UA.iphone);
  assert.match(await res.text(), /TATU_REF:inkmaster:\d+/);
  assert.equal(logged[0].body.raw_payload.via, 'qr');
});

test('a failed click log never blocks the redirect', async () => {
  globalThis.fetch = async () => { throw new Error('network down'); };
  const origError = console.error;
  console.error = () => {};
  try {
    const res = await get('/get/inkmaster', UA.android);
    assert.equal(res.status, 302);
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
  assert.equal(logged.length, 0);
});

test('/app on iPhone: straight to the App Store, nothing logged', async () => {
  const res = await get('/app/', UA.iphone);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), 'https://apps.apple.com/us/app/tatulogue/id6794140876');
  assert.equal(logged.length, 0);
});

test('/app on desktop: QR page that encodes the same smart link', async () => {
  const res = await get('/app?src=hoodie', UA.desktop);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.ok(html.includes(qrSvg('https://tatulogue.com/app?src=hoodie', 'QR code: scan with your phone to get the Tatulogue app')));
  assert.match(html, /utm_campaign=smart_link_hoodie/);
  assert.doesNotMatch(html, /referral code/);
  assert.equal(logged.length, 0);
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
