// The "See every confirmed 2027 convention in the Tatulogue app" call-out
// (components/site/EventsCallout.tsx) on the 2027 conventions page and on the
// blog posts with the most search impressions.
//
// Plain JavaScript so tests/eventsCallout.test.mjs can import it with Node.
//
// Every call-out links to the /app smart link (src/worker.js) with its own
// src tag, so each visit lands in app_link_visits with the page it came from:
// read them on /admin/analytics, or
//   select src, platform, count(*) from app_link_visits
//   where src like 'events_%' and not is_bot group by 1, 2;
// A src must match the worker's SAFE_TOKEN (/^[A-Za-z0-9_-]{1,48}$/), or the
// worker counts the visit as "direct".

/**
 * The switch. The Events screen ships in app 1.0.17; the phone app people
 * have from the stores until then (1.0.16) has no Events, and /app sends
 * phones straight to the stores. Keep this false until 1.0.17 is live on
 * both the App Store and Google Play, then set it to true: no other change
 * is needed. While it is false no call-out renders and the pages are as
 * before.
 */
export const EVENTS_IN_STORE_APPS = false;

/**
 * Page -> src tag. Keys are blog post slugs, plus "tattoo-conventions-2027"
 * for the conventions page. Posts chosen by Google Search Console
 * impressions over the 28 days to 2026-12-13 (the six above 1,000), plus
 * the two older convention round-ups, whose readers want exactly this.
 */
export const EVENTS_CALLOUT_SRC = {
  'tattoo-conventions-2027': 'events_conventions_2027',
  'laser-tattoo-removal-guide': 'events_laser_removal',
  'how-many-americans-have-tattoos': 'events_americans_tattoos',
  'how-much-do-tattoos-cost': 'events_tattoo_cost',
  'swimming-with-new-tattoo': 'events_swimming',
  'how-to-apply-secondskin': 'events_secondskin',
  'how-tattoo-artists-price-tattoos': 'events_artist_pricing',
  'tattoo-conventions-fall-2026': 'events_conventions_fall_2026',
  'tattoo-conventions-winter-2026': 'events_conventions_winter_2026',
};

/** The tracked /app link for a page, or null if the page has no call-out. */
export function eventsCalloutHref(page) {
  const src = Object.prototype.hasOwnProperty.call(EVENTS_CALLOUT_SRC, page) ? EVENTS_CALLOUT_SRC[page] : null;
  return src ? `/app?src=${src}` : null;
}

/** The link to render on this page, or null when the call-out is off or the page has none. */
export function eventsCalloutFor(page, enabled = EVENTS_IN_STORE_APPS) {
  return enabled ? eventsCalloutHref(page) : null;
}

/**
 * Splits a post's HTML just before its second <h2>, so the call-out sits
 * after the opening section instead of at the very end (where the post's
 * own "get the app" block already is). A post with fewer than two <h2>
 * gets it after the body.
 */
export function splitForCallout(html) {
  const re = /<h2[\s>]/g;
  re.exec(html);
  const second = re.exec(html);
  if (!second) return [html, ''];
  return [html.slice(0, second.index), html.slice(second.index)];
}
