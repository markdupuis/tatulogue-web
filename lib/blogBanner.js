// The "Get the Tatulogue app" banner on blog posts, phones only.
//
// Plain JavaScript so tests/blogBanner.test.mjs can import it with Node.
//
// Blog posts get many visits but almost no app taps, so on a blog post the
// site's app bar (components/site/AppBar.tsx) turns into this slimmer banner on
// phone-sized screens. Both store buttons go through the /app smart link with
// one shared src, "blog_banner", so src/worker.js counts every tap in
// app_link_visits under that name (crawler sweeps are left out on
// /admin/analytics) and then sends the visitor to the App Store or Google Play.
// Which post the tap came from goes to Google Analytics as the click event's
// page_path, so the src stays one row in the counts.
//
// A post in Spanish (front matter lang "es" or "es-MX") gets the banner in
// Spanish, counted apart as src=blog_banner_es, and its App Store link opens
// the Mexican store (cc=mx), like the post's own end block. The language comes
// from the post's lang, never its slug, so every new Spanish post gets it.

export const BLOG_BANNER_SRC = 'blog_banner';
export const BLOG_BANNER_SRC_ES = 'blog_banner_es';

/** The banner's words, by language. */
export const BLOG_BANNER_TEXT = {
  en: {
    label: 'Get the Tatulogue app',
    title: 'Find your artist',
    sub: 'free app',
    button: 'Get the app',
    dismiss: 'Dismiss',
  },
  es: {
    label: 'Descarga la app de Tatulogue',
    title: 'Busca tu tatuador',
    sub: 'app gratis',
    button: 'Descárgala',
    dismiss: 'Cerrar',
  },
};

/** "es", "es-MX", "ES-mx"... -> true; anything else, or nothing, -> false. */
export function isSpanishLang(lang) {
  return typeof lang === 'string' && /^es(-|$)/i.test(lang.trim());
}

/** The banner's language for a post's lang: "es" for Spanish, else "en". */
export function blogBannerLang(lang) {
  return isSpanishLang(lang) ? 'es' : 'en';
}

/** The src the banner's taps count under, for a post's lang. */
export function blogBannerSrc(lang) {
  return blogBannerLang(lang) === 'es' ? BLOG_BANNER_SRC_ES : BLOG_BANNER_SRC;
}

/** The banner's words for a post's lang. */
export function blogBannerText(lang) {
  return BLOG_BANNER_TEXT[blogBannerLang(lang)];
}

/** Phone-sized: below Tailwind's sm breakpoint (640px); a small tablet in portrait is wider. */
export const PHONE_MAX_WIDTH = 639;

/** /blog/<slug> (one post), not the blog index or a category listing. */
export function isBlogPostPath(pathname) {
  return /^\/blog\/[^/]+\/?$/.test(pathname || '');
}

/**
 * The banner's store link: the /app smart link, counted as blog_banner, or as
 * blog_banner_es on a Spanish post, whose iPhone taps open the Mexican App Store.
 */
export function blogBannerHref(lang) {
  if (blogBannerLang(lang) === 'es') return `/app?src=${BLOG_BANNER_SRC_ES}&cc=mx`;
  return `/app?src=${BLOG_BANNER_SRC}`;
}

/**
 * Whether the app bar shows as the blog banner: a blog post, or any page whose
 * content is in Spanish (its <article lang="es-MX">, like the Spanish healing
 * timeline), on a phone (iPhone or Android) with a phone-sized screen. Tablets
 * and desktops keep the usual bar. A Spanish page that isn't a post gets the
 * banner so its phone visitors meet Spanish, not the English bar; its taps
 * count as blog_banner_es like the posts', and Analytics' page_path tells
 * them apart.
 */
export function showsBlogBanner({ pathname, platform, viewportWidth, lang }) {
  return (
    (isBlogPostPath(pathname) || isSpanishLang(lang)) &&
    (platform === 'ios' || platform === 'android') &&
    typeof viewportWidth === 'number' &&
    viewportWidth <= PHONE_MAX_WIDTH
  );
}

// ---------------------------------------------------------------------------
// The desktop app card: the floating "Get the app on your phone" QR card that
// the same app bar shows on computers (components/site/AppBar.tsx).
//
// On a Spanish post it reads in Spanish, and both of its links count apart
// from the English card: its QR code opens /app?src=app_bar_es&cc=mx (the
// Mexican App Store on iPhones, like the banner), and its "join on the web"
// link carries utm_campaign=sticky_app_bar_es. English pages keep src=app_bar
// and sticky_app_bar, exactly as before.
//
// On a post it also keeps clear of the text: it takes the space beside the
// post's columns, as the full card when that fits, as a narrow card when only
// that fits, and not at all when neither does (the post's own end block has a
// QR code of its own).

export const APP_CARD_SRC = 'app_bar';
export const APP_CARD_SRC_ES = 'app_bar_es';
export const APP_CARD_CAMPAIGN = 'sticky_app_bar';
export const APP_CARD_CAMPAIGN_ES = 'sticky_app_bar_es';

/** The desktop card's words, by language. */
export const APP_CARD_TEXT = {
  en: {
    label: 'Get the Tatulogue app',
    title: 'Get the app on your phone',
    sub: 'Point your camera at the code. Free on iPhone and Android.',
    shortTitle: 'Get the app',
    shortSub: 'Scan with your phone',
    web: 'Or join on the web',
    shortWeb: 'Or join on the web',
    dismiss: 'Dismiss',
    qr: 'QR code: scan with your phone to get the Tatulogue app',
  },
  es: {
    label: 'Descarga la app de Tatulogue',
    title: 'Descarga la app en tu celular',
    sub: 'Apunta la cámara al código. Gratis en iPhone y Android.',
    shortTitle: 'Descarga la app',
    shortSub: 'Escanea con tu celular',
    web: 'O únete en la web',
    shortWeb: 'O en la web',
    dismiss: 'Cerrar',
    qr: 'Código QR: escanéalo con tu celular para descargar la app de Tatulogue',
  },
};

/** The desktop card's words for a page's lang (English unless it's Spanish). */
export function appCardText(lang) {
  return APP_CARD_TEXT[blogBannerLang(lang)];
}

/** The src the card's QR code is counted under, for a page's lang. */
export function appCardSrc(lang) {
  return blogBannerLang(lang) === 'es' ? APP_CARD_SRC_ES : APP_CARD_SRC;
}

/** The utm_campaign of the card's "join on the web" link, for a page's lang. */
export function appCardCampaign(lang) {
  return blogBannerLang(lang) === 'es' ? APP_CARD_CAMPAIGN_ES : APP_CARD_CAMPAIGN;
}

/**
 * What the card's QR code opens, from the smart link's base URL
 * (https://tatulogue.com/app): the English card's link is unchanged; the
 * Spanish one is counted as app_bar_es and opens the Mexican App Store.
 */
export function appCardQrLink(base, lang) {
  if (blogBannerLang(lang) === 'es') return `${base}?src=${APP_CARD_SRC_ES}&cc=mx`;
  return `${base}?src=${APP_CARD_SRC}`;
}

/** Card widths in CSS px (w-[23rem], w-[11rem]), its distance from the window's right edge (right-5), and the gap it keeps from text. */
export const APP_CARD_WIDTH = { full: 368, compact: 176 };
export const APP_CARD_RIGHT = 20;
export const APP_CARD_GAP = 16;

/**
 * Which card fits beside a post's text: "full", "compact" or "none".
 * viewportWidth is the window's width without its scroll bar; contentRight is
 * where the post's text and pictures end on the right, in CSS px, or null on a
 * page with no post (which keeps the full card, as before).
 */
export function appCardLayout({ viewportWidth, contentRight }) {
  if (typeof contentRight !== 'number' || !Number.isFinite(contentRight)) return 'full';
  const room = viewportWidth - contentRight - APP_CARD_RIGHT - APP_CARD_GAP;
  if (room >= APP_CARD_WIDTH.full) return 'full';
  if (room >= APP_CARD_WIDTH.compact) return 'compact';
  return 'none';
}
