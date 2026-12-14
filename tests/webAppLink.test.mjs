// Tests for the page source on links into the web app (lib/appStoreLink.js):
// every link from tatulogue.com to app.tatulogue.com carries src=<page>, the
// web app keeps it until the visitor has an account, and the new account is
// credited to that page. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webAppSrc, tagWebAppLinks } from '../lib/appStoreLink.js';
import worker from '../src/worker.js';

const SAFE_TOKEN = /^[A-Za-z0-9_-]{1,48}$/;

test('webAppSrc uses the page\'s own src when it has one', () => {
  assert.equal(webAppSrc({ medium: 'city_page', campaign: 'city_austin', content: 'austin' }, 'city_austin'), 'city_austin');
  assert.equal(webAppSrc({ medium: 'store', campaign: 'store_app_block', content: 'store' }, 'store_app_block'), 'store_app_block');
});

test('webAppSrc builds a src from the tag the way the web app does for older links', () => {
  // The same cases as the web app's own test (signup_source_service_test.dart).
  assert.equal(webAppSrc({ medium: 'blog', campaign: 'post_inline_cta', content: 'laser-tattoo-removal-guide' }), 'blog_laser-tattoo-removal-guide');
  assert.equal(webAppSrc({ medium: 'header', campaign: 'header_join' }), 'header_join');
  assert.equal(webAppSrc({ medium: 'qr_page', campaign: 'smart_link_hoodie' }), 'smart_link_hoodie');
  // The desktop app card on a post.
  assert.equal(webAppSrc({ medium: 'app_bar', campaign: 'sticky_app_bar', content: 'blog_snake-tattoo-meaning' }), 'app_bar_blog_snake-tattoo-meaning');
  // The home page's modal, like its App Store badge (home_modal).
  assert.equal(webAppSrc({ medium: 'home', campaign: 'home_get_app', content: 'modal' }), 'home_modal');
});

test('webAppSrc always fits the database\'s rule', () => {
  const long = webAppSrc({ medium: 'app_bar', campaign: 'sticky_app_bar', content: 'blog_a-very-long-post-slug-that-goes-on-and-on-and-on' });
  assert.match(long, SAFE_TOKEN);
  assert.match(webAppSrc({ medium: 'x y', campaign: 'a/b' }), SAFE_TOKEN);
});

test('tagWebAppLinks adds the post\'s src to every link into the web app', () => {
  const html = [
    '<a href="https://app.tatulogue.com">Tatulogue</a>',
    '<a href="https://app.tatulogue.com/?utm_source=tatulogue.com&amp;utm_medium=blog&amp;utm_campaign=post_inline_cta&amp;utm_content=how-to-apply-secondskin" data-app-cta="post_inline">browse</a>',
    '<a href="https://app.tatulogue.com/#/events">events</a>',
  ].join('\n');
  const out = tagWebAppLinks(html, 'blog_how-to-apply-secondskin').split('\n');

  assert.equal(out[0], '<a href="https://app.tatulogue.com/?src=blog_how-to-apply-secondskin">Tatulogue</a>');
  assert.equal(
    out[1],
    '<a href="https://app.tatulogue.com/?utm_source=tatulogue.com&amp;utm_medium=blog&amp;utm_campaign=post_inline_cta&amp;utm_content=how-to-apply-secondskin&amp;src=blog_how-to-apply-secondskin" data-app-cta="post_inline">browse</a>',
  );
  // The query goes before the fragment, where the web app reads it.
  assert.equal(out[2], '<a href="https://app.tatulogue.com/?src=blog_how-to-apply-secondskin#/events">events</a>');
});

test('tagWebAppLinks reads "&" the way markdown writes it in an href', () => {
  // remark-html writes "&" in a markdown link's href as "&#x26;".
  const html = [
    '<a href="https://app.tatulogue.com/?utm_source=tatulogue.com&#x26;utm_medium=blog">browse</a>',
    '<a href="https://app.tatulogue.com/#/events?a=1&#38;b=2">events</a>',
  ].join('\n');
  const out = tagWebAppLinks(html, 'blog_x').split('\n');
  assert.equal(out[0], '<a href="https://app.tatulogue.com/?utm_source=tatulogue.com&amp;utm_medium=blog&amp;src=blog_x">browse</a>');
  assert.equal(out[1], '<a href="https://app.tatulogue.com/?src=blog_x#/events?a=1&amp;b=2">events</a>');
});

test('tagWebAppLinks leaves other links, and links that have a src, alone', () => {
  const html = [
    '<a href="https://app.tatulogue.com/?src=artist_adam_harper">kept</a>',
    '<a href="https://app.tatulogue.com/#/events?src=artist_adam_harper">kept, src in the hash route</a>',
    '<a href="https://app.tatulogue.community/">another site</a>',
    '<a href="https://tatulogue.com/app?src=blog">smart link</a>',
    '<p>There is also a web version at app.tatulogue.com.</p>',
  ].join('\n');
  assert.equal(tagWebAppLinks(html, 'blog_what-is-tatulogue'), html);
});

test('the smart link\'s page for computers credits its web link to its src', async () => {
  const env = { ASSETS: { fetch: async () => new Response('asset') } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(null, { status: 201 });
  try {
    const res = await worker.fetch(
      new Request('https://tatulogue.com/app?src=hoodie', {
        headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' },
      }),
      env,
      { waitUntil() {} },
    );
    const html = await res.text();
    const href = html.match(/href="(https:\/\/app\.tatulogue\.com\/[^"]*)"/)[1].replace(/&amp;/g, '&');
    assert.equal(new URL(href).searchParams.get('src'), 'smart_link_hoodie');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
