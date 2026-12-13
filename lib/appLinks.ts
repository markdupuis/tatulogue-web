// One place for every link that sends a visitor into the app.
//
// Every call to action on the marketing site tags its link so the click can be
// measured: utm_* on the web app link, and the same utm_* inside Google Play's
// `referrer` parameter (Play Console's acquisition reports read it). The
// Android app's install-referrer parser only looks for `affiliate_code=`
// (MainActivity.kt), so a referrer holding utm_* alone never sets a
// "Referred by" code. Affiliate links keep going through /get/<code> in
// src/worker.js, which is the only path that writes attribution_events.

export const APP_STORE_ID = '6794140876';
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

export function webAppUrl(tag: CtaTag): string {
  return `${WEB_APP_URL}/?${new URLSearchParams(utmPairs(tag)).toString()}`;
}

export function playStoreUrl(tag: CtaTag): string {
  const referrer = new URLSearchParams(utmPairs(tag)).toString();
  return `${GOOGLE_PLAY_URL}&referrer=${encodeURIComponent(referrer)}`;
}

/**
 * App Store link. Apple only counts campaign links that carry the provider
 * token from App Store Connect (pt=), which this site does not have yet, so the
 * link stays plain; clicks are still counted on the site (see trackAppCta).
 */
export function appStoreUrl(_tag?: CtaTag): string {
  return APP_STORE_URL;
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
