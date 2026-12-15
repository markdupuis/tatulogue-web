// The page language in <html lang>, for pages that aren't in English.
//
// app/layout.tsx is the root layout of every page and writes <html lang="en">:
// a Next.js root layout can't see the language of the page inside it. Each
// page that isn't in English already names its language for Open Graph
// (openGraph.locale, e.g. "es_MX", from a post's `lang:` front matter or a
// page's own metadata). After `next build`, scripts/set-html-lang.mjs runs
// setHtmlLang over every page in out/, so the static HTML that the Worker
// serves says <html lang="es-MX"> on the Spanish pages, before any script
// runs. English pages have no og:locale and keep lang="en".
//
// Plain JavaScript so the build script and the tests can import it with Node.

// <meta property="og:locale" content="es_MX"/>, attributes in either order.
const OG_LOCALE = [
  /<meta\s+property="og:locale"\s+content="([^"]+)"\s*\/?>/i,
  /<meta\s+content="([^"]+)"\s+property="og:locale"\s*\/?>/i,
];

/**
 * "es_MX" -> "es-MX", "es" -> "es"; anything that isn't a plain language tag
 * (two or three letters, optionally a two-letter region) -> undefined.
 */
export function localeToLang(locale) {
  const m = /^([A-Za-z]{2,3})(?:[_-]([A-Za-z]{2}))?$/.exec(String(locale ?? '').trim());
  if (!m) return undefined;
  return m[2] ? `${m[1].toLowerCase()}-${m[2].toUpperCase()}` : m[1].toLowerCase();
}

/** The page's language from its og:locale tag, or undefined. */
export function pageLang(html) {
  for (const re of OG_LOCALE) {
    const m = re.exec(html);
    if (m) return localeToLang(m[1]);
  }
  return undefined;
}

/** The lang attribute of the page's <html> tag, or undefined. */
export function htmlLangOf(html) {
  const m = /<html\b[^>]*?\slang="([^"]*)"/i.exec(html);
  return m ? m[1] : undefined;
}

/**
 * The page with <html lang> set to its og:locale language, when that is a
 * different language from the one the tag declares (so an English page that
 * someday says og:locale "en_US" keeps lang="en"). Otherwise the page as is.
 */
export function setHtmlLang(html) {
  const lang = pageLang(html);
  const current = htmlLangOf(html);
  if (!lang || current === undefined) return html;
  if (lang.split('-')[0] === current.split('-')[0].toLowerCase()) return html;
  return html.replace(/(<html\b[^>]*?\slang=")[^"]*(")/i, `$1${lang}$2`);
}
