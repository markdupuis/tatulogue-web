'use client';

import { useEffect } from 'react';

/**
 * Keeps <html lang> right when a visitor moves between pages inside the site.
 * The built page already says its language (scripts/set-html-lang.mjs sets
 * lang="es-MX" on Spanish pages in out/), but Next.js keeps the root layout's
 * <html> element on in-site navigation, so after a link from an English page
 * to a Spanish one (or back) it would still name the first page's language.
 * Rendered by SiteHeader on pages that aren't in English; on leaving, the
 * site's default, English, comes back.
 */
export default function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    return () => {
      root.lang = 'en';
    };
  }, [lang]);
  return null;
}
