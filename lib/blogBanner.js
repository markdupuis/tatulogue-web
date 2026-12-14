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

export const BLOG_BANNER_SRC = 'blog_banner';

/** Phone-sized: below Tailwind's sm breakpoint (640px); a small tablet in portrait is wider. */
export const PHONE_MAX_WIDTH = 639;

/** /blog/<slug> (one post), not the blog index or a category listing. */
export function isBlogPostPath(pathname) {
  return /^\/blog\/[^/]+\/?$/.test(pathname || '');
}

/** The banner's store link: the /app smart link, counted as blog_banner. */
export function blogBannerHref() {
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
