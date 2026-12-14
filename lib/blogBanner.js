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
 * Whether the app bar shows as the blog banner: a blog post, a phone (iPhone
 * or Android) and a phone-sized screen. Tablets and desktops keep the usual bar.
 */
export function showsBlogBanner({ pathname, platform, viewportWidth }) {
  return (
    isBlogPostPath(pathname) &&
    (platform === 'ios' || platform === 'android') &&
    typeof viewportWidth === 'number' &&
    viewportWidth <= PHONE_MAX_WIDTH
  );
}
