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
// Store in one tap. Google Play links keep their utm referrer (lib/appLinks.ts).
//
// A src must match the worker's SAFE_TOKEN (/^[A-Za-z0-9_-]{1,48}$/), or the
// worker counts the visit as "direct"; srcTag() keeps every tag inside it.

export const APP_STORE_ID = '6794140876';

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
