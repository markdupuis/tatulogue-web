// Tests for the Events call-out's tags and placement (lib/eventsCallout.js).
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import worker from '../src/worker.js';
import {
  EVENTS_IN_STORE_APPS,
  EVENTS_CALLOUT_SRC,
  eventsCalloutHref,
  eventsCalloutFor,
  splitForCallout,
} from '../lib/eventsCallout.js';

const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36';

test('the switch stays off until the app with Events is in the stores', () => {
  assert.equal(EVENTS_IN_STORE_APPS, false);
  assert.equal(eventsCalloutFor('laser-tattoo-removal-guide'), null);
  assert.equal(eventsCalloutFor('tattoo-conventions-2027'), null);
});

test('when on, listed pages get their tagged /app link and others get none', () => {
  assert.equal(eventsCalloutFor('laser-tattoo-removal-guide', true), '/app?src=events_laser_removal');
  assert.equal(eventsCalloutFor('tattoo-conventions-2027', true), '/app?src=events_conventions_2027');
  assert.equal(eventsCalloutFor('tattoo-aftercare-guide', true), null);
  assert.equal(eventsCalloutHref('constructor'), null);
});

test('every page key is a real page, and every src tag is unique', () => {
  for (const page of Object.keys(EVENTS_CALLOUT_SRC)) {
    const real =
      page === 'tattoo-conventions-2027'
        ? existsSync(new URL('../app/tattoo-conventions-2027/page.tsx', import.meta.url))
        : existsSync(new URL(`../content/blog/${page}.md`, import.meta.url));
    assert.ok(real, `no page for ${page}`);
  }
  const tags = Object.values(EVENTS_CALLOUT_SRC);
  assert.equal(new Set(tags).size, tags.length);
});

test('the worker keeps every src tag (not "direct") and tags the Play referrer with it', async () => {
  for (const [page, src] of Object.entries(EVENTS_CALLOUT_SRC)) {
    const logged = [];
    globalThis.fetch = async (_url, init) => {
      logged.push(JSON.parse(init.body));
      return new Response(null, { status: 201 });
    };
    const res = await worker.fetch(
      new Request(`https://tatulogue.com${eventsCalloutHref(page)}`, { headers: { 'user-agent': ANDROID } }),
      {},
      undefined,
    );
    assert.equal(res.status, 302);
    assert.match(decodeURIComponent(res.headers.get('location')), new RegExp(`utm_campaign=${src}$`));
    assert.equal(logged.length, 1);
    assert.equal(logged[0].src, src, page);
    assert.equal(logged[0].link, 'app');
    assert.equal(logged[0].is_bot, false);
  }
});

test('the call-out goes before the second <h2>, or after a body with fewer', () => {
  const html = '<p>Intro</p><h2 id="a">A</h2><p>a</p><h2>B</h2><p>b</p>';
  assert.deepEqual(splitForCallout(html), ['<p>Intro</p><h2 id="a">A</h2><p>a</p>', '<h2>B</h2><p>b</p>']);
  assert.deepEqual(splitForCallout('<p>x</p><h2>Only</h2>'), ['<p>x</p><h2>Only</h2>', '']);
  assert.deepEqual(splitForCallout('<p>x</p><h3>no</h3><h2x>'), ['<p>x</p><h3>no</h3><h2x>', '']);
});
