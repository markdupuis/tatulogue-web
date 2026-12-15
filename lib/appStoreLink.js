// App Store links on tatulogue.com, tagged with the page they sit on.
//
// Plain JavaScript so tests/appStoreLink.test.mjs can import it with Node.
//
// Apple only reports an App Store campaign link (ct=) when it also carries the
// provider token (pt=) from App Store Connect, and only once a campaign has 5
// or more first-time downloads. The site has no provider token, and most pages
// send fewer than 5 iPhone installs a week, so a ct= tag would show nothing.
// Instead every App Store badge goes through the site's own smart link:
//
//   /app?src=<page>&store=ios
//
// src/worker.js counts the visit in app_link_visits under that src (read it on
// /admin/analytics, or `select src, platform, count(*) from
// app_link_visit_counts group by 1, 2`), then sends the visitor straight to
// the App Store with a 302, on any device: an iPhone still lands on the App
// Store in one tap. Google Play badges do the same with store=android:
//
//   /app?src=<page>&store=android
//
// The worker counts the visit under that src with store 'android', then sends
// it to Google Play with the referrer utm_source=tatulogue.com,
// utm_medium=smart_link, utm_campaign=<src>, so Play Console still sees the
// page. The Play Store link has no country, so there is none to keep.
//
// A src must match the worker's SAFE_TOKEN (/^[A-Za-z0-9_-]{1,48}$/), or the
// worker counts the visit as "direct"; srcTag() keeps every tag inside it.

export const APP_STORE_ID = '6794140876';

// THE SWITCH: iPhones go to the web app first.
//
// The iPhone app 1.0.17 closes at launch on iOS 27. Until 1.0.18 is live on
// the App Store, every app link on the site leads iPhones (and iPads) to
// "Join free on the web" (app.tatulogue.com, with its src and ref kept, so the
// sign-up is still credited), with the App Store as a second, smaller choice.
// Android phones and computers see no change. Safari can't reliably tell iOS
// 27 from older versions, so this covers every iPhone.
//
// It changes: the /app smart link, App Store badges (store=ios), shared post
// and profile links, and invite pages (src/worker.js); the phone app bar, and
// Apple's Smart App Banner, which is left out while this is on
// (components/site/AppBar.tsx, app/layout.tsx).
//
// To turn it off once 1.0.18 is live on the App Store: set this to false and
// merge to master. Everything goes back to exactly how it was.
export const IPHONE_WEB_FIRST = true;

const MAX_SRC = 48;

/**
 * Joins parts into one src tag: "blog" + "snake-tattoo-meaning" ->
 * "blog_snake-tattoo-meaning". Anything outside [A-Za-z0-9_-] becomes "-",
 * and the tag is cut to 48 characters.
 */
export function srcTag(...parts) {
  const tag = parts
    .filter(p => p !== undefined && p !== null && String(p) !== '')
    .map(p => String(p).replace(/[^A-Za-z0-9_-]+/g, '-'))
    .join('_')
    .slice(0, MAX_SRC)
    .replace(/^[-_]+|[-_]+$/g, '');
  return tag || 'direct';
}

/**
 * The App Store badge link for a page: the /app smart link with the page's src
 * and store=ios. `country` (two letters, e.g. "mx") keeps a post's own App
 * Store country.
 */
export function appStoreHref(src, country) {
  const q = new URLSearchParams({ src: srcTag(src), store: 'ios' });
  if (typeof country === 'string' && /^[a-z]{2}$/i.test(country)) q.set('cc', country.toLowerCase());
  return `/app?${q.toString()}`;
}

/**
 * The Google Play badge link for a page: the /app smart link with the page's
 * src and store=android. A tap from any device, an iPhone too, is counted by
 * page and then lands on Google Play.
 */
export function playStoreHref(src) {
  const q = new URLSearchParams({ src: srcTag(src), store: 'android' });
  return `/app?${q.toString()}`;
}

// A direct link to this app's App Store page in rendered HTML, with or without
// a country, the app's name in the path, or a query string (the utm_* some
// posts carry is ignored by Apple).
const DIRECT_APP_STORE_HREF = new RegExp(
  `href="https?://(?:apps|itunes)\\.apple\\.com/(?:([A-Za-z]{2})/)?app/(?:[^"/?#]+/)?id${APP_STORE_ID}(?:[?#][^"]*)?"`,
  'g',
);

/**
 * Points every direct App Store link to this app in a post's HTML at the
 * tagged smart link, so the links written inside posts are counted by page
 * like the badges. Other apps' App Store links are left alone.
 */
export function tagAppStoreLinks(html, src) {
  return html.replace(DIRECT_APP_STORE_HREF, (_match, country) => {
    // The worker's App Store link is the US page already.
    const cc = country && country.toLowerCase() !== 'us' ? country : undefined;
    const href = appStoreHref(src, cc).replace(/&/g, '&amp;');
    return `href="${href}"`;
  });
}

// A direct link to this app's Google Play page in rendered HTML, with or
// without a referrer or other query (the post's own utm tags give way to the
// worker's, which carry the page as utm_campaign).
const DIRECT_PLAY_STORE_HREF =
  /href="https?:\/\/play\.google\.com\/store\/apps\/details\?(?:[^"]*?(?:&amp;|&#x26;|&#38;|&))?id=com\.tatulogue\.app(?:[&#][^"]*)?"/g;

/**
 * Points every direct Google Play link to this app in a post's HTML at the
 * tagged smart link with store=android, so the links written inside posts are
 * counted by page like the badges. Other apps' Play links are left alone.
 */
export function tagPlayStoreLinks(html, src) {
  const href = playStoreHref(src).replace(/&/g, '&amp;');
  return html.replace(DIRECT_PLAY_STORE_HREF, `href="${href}"`);
}

// Links into the web app (app.tatulogue.com) carry the page they sit on as
// src=<page>, the same names the /app smart link counts. The web app keeps
// that src in the browser until the visitor has an account, then records it
// once on the new account (signup_sources, in the Tat-logue repository), so
// web sign-ups can be counted by the page that sent them.

export const WEB_APP_ORIGIN = 'https://app.tatulogue.com';

/**
 * The src a web app link carries: the page's own src when the caller has one
 * (the one its App Store badge and /app links use), else one built from the
 * link's campaign tag: "<medium>_<content>" when the tag names the page
 * ("blog" + "snake-tattoo-meaning"), or the campaign when it doesn't
 * ("header_join"). The web app builds the same src from older links that
 * carry only the campaign tags.
 */
export function webAppSrc(tag, src) {
  if (src) return srcTag(src);
  if (tag && tag.content) return srcTag(tag.medium, tag.content);
  return srcTag(tag && (tag.campaign || tag.medium));
}

// A link into the web app in rendered HTML: its whole href.
const WEB_APP_HREF = /href="(https:\/\/app\.tatulogue\.com(?:[/?#][^"]*)?)"/g;

// An "&" written in an href attribute: markdown links come out as "&#x26;",
// raw HTML in a post usually has "&amp;".
const ESCAPED_AMP = /&(?:amp|#x26|#38);/gi;

// True when the link already names a src, in its query or in the web app's
// hash route ("/#/events?src=..."), which the web app also reads.
function hasSrc(url) {
  if (url.searchParams.has('src')) return true;
  const q = url.hash.indexOf('?');
  return q !== -1 && new URLSearchParams(url.hash.slice(q + 1)).has('src');
}

/**
 * Adds src=<src> to every link into the web app in a post's HTML that has
 * none, so a sign-up that starts from a link written inside a post is credited
 * to that post like its end-of-post buttons. Links that carry a src already,
 * and links anywhere else, are left alone.
 */
export function tagWebAppLinks(html, src) {
  const tag = srcTag(src);
  return html.replace(WEB_APP_HREF, (match, rawHref) => {
    let url;
    try {
      url = new URL(rawHref.replace(ESCAPED_AMP, '&'));
    } catch {
      return match;
    }
    if (hasSrc(url)) return match;
    url.searchParams.set('src', tag);
    return `href="${url.toString().replace(/&/g, '&amp;')}"`;
  });
}
