// One place for every link that sends a visitor into the app.
//
// Every call to action on the marketing site tags its link so the click can be
// measured: utm_* and src=<page> on the web app link (the web app credits a new
// account to that src), and the same utm_* inside Google Play's
// `referrer` parameter (Play Console's acquisition reports read it), which
// the /app smart link adds when a Play badge sends a visitor there. The
// Android app's install-referrer parser only looks for `affiliate_code=`
// (MainActivity.kt), so a referrer holding utm_* alone never sets a
// "Referred by" code. Affiliate links keep going through /get/<code> in
// src/worker.js, which is the only path that writes attribution_events.

import { APP_STORE_ID, appStoreHref, playStoreHref, webAppSrc } from './appStoreLink';

export { APP_STORE_ID, IPHONE_WEB_FIRST, srcTag, tagAppStoreLinks, tagWebAppLinks, webAppSrc } from './appStoreLink';
export const ANDROID_PACKAGE = 'com.tatulogue.app';

export const APP_STORE_URL = `https://apps.apple.com/us/app/tatulogue/id${APP_STORE_ID}`;
export const GOOGLE_PLAY_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
export const WEB_APP_URL = 'https://app.tatulogue.com';

// Smart link served by src/worker.js: iPhone -> App Store, Android -> Google
// Play (with utm referrer), anything else -> a page with a QR code. Short
// enough to print on merch, stickers and cards.
export const SMART_LINK_URL = 'https://tatulogue.com/app';

export const UTM_SOURCE = 'tatulogue.com';

export interface CtaTag {
  /** Where on the site the link sits, e.g. "blog", "artist_page", "app_bar". */
  medium: string;
  /** What the link is for, e.g. "post_end_cta". */
  campaign: string;
  /** The page it sits on, e.g. the post slug. */
  content?: string;
}

function utmPairs(tag: CtaTag): [string, string][] {
  const pairs: [string, string][] = [
    ['utm_source', UTM_SOURCE],
    ['utm_medium', tag.medium],
    ['utm_campaign', tag.campaign],
  ];
  if (tag.content) pairs.push(['utm_content', tag.content]);
  return pairs;
}

/**
 * The web app link for a call to action: its utm_* tags, and src=<page> so a
 * sign-up that starts here is credited to this page (lib/appStoreLink.js).
 * Pass the page's own src (the one its App Store badge and /app links use)
 * when it has one; without it the src is built from the tag.
 */
export function webAppUrl(tag: CtaTag, src?: string): string {
  const pairs = utmPairs(tag);
  pairs.push(['src', webAppSrc(tag, src)]);
  return `${WEB_APP_URL}/?${new URLSearchParams(pairs).toString()}`;
}

/**
 * Google Play badge link for a page: the /app smart link with the page's src
 * and store=android, so src/worker.js counts the visit by page, then sends it
 * to Google Play with a utm referrer whose campaign is that src. Pass the same
 * src as the page's App Store badge. GOOGLE_PLAY_URL stays the plain link for
 * structured data.
 */
export function playStoreUrl(src: string): string {
  return playStoreHref(src);
}

/**
 * App Store badge link for a page: the /app smart link with the page's src and
 * store=ios, so src/worker.js counts the visit by page and then sends it
 * straight to the App Store. Apple reports campaign links only with a provider
 * token from App Store Connect, which the site does not have; see
 * lib/appStoreLink.js. APP_STORE_URL stays the plain link for structured data.
 */
export function appStoreUrl(src: string, country?: string): string {
  return appStoreHref(src, country);
}

/** The smart link, tagged with where it was printed or shown. */
export function smartLinkUrl(src?: string): string {
  return src ? `${SMART_LINK_URL}?src=${encodeURIComponent(src)}` : SMART_LINK_URL;
}

export type AppPlatform = 'ios' | 'android' | 'desktop';

export function detectAppPlatform(userAgent: string): AppPlatform {
  const ua = (userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}
