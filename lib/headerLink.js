// The site header's "Get the app" link (components/site/SiteChrome.tsx).
//
// Its words follow the page's language too: on a Spanish page phones read
// "Descarga la app" and computers "Únete gratis", the wording the Spanish
// pages already use (lib/forArtists.js, lib/blogBanner.js), so a Spanish
// visitor never meets an English button in the header.
//
// It goes through the /app smart link (src/worker.js) under the page's src.
// On Spanish pages, which are written for tattoo fans in Mexico, it also
// carries cc=mx so iPhones open the Mexican App Store page, the same setting
// the Spanish banner and app card pass (lib/blogBanner.js). English pages'
// links stay exactly as before.

import { isSpanishLang } from './blogBanner.js';

/** The App Store country for a page's lang: "mx" for Spanish, else none. */
export function headerStoreCountry(lang) {
  return isSpanishLang(lang) ? 'mx' : undefined;
}

/** The header's /app link: src=<source>, plus cc=<country> when given. */
export function headerAppHref(source = 'header', country) {
  return country ? `/app?src=${source}&cc=${country}` : `/app?src=${source}`;
}

/** The header button's words, by language: app (phones) and web (computers). */
export const HEADER_BUTTON_TEXT = {
  en: { app: 'Get the app', web: 'Join free' },
  es: { app: 'Descarga la app', web: 'Únete gratis' },
};

/** The header button's words for a page's lang: Spanish for "es"/"es-MX", else English. */
export function headerButtonText(lang) {
  return HEADER_BUTTON_TEXT[isSpanishLang(lang) ? 'es' : 'en'];
}
