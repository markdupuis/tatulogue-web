// The site header's "Get the app" link (components/site/SiteChrome.tsx).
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
