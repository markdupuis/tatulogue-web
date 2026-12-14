// Significado de los tatuajes: the Spanish (Mexico) tattoo meanings index at
// /significado-de-los-tatuajes and the Spanish symbol guides it lists, for
// tattoo fans in Mexico. Each guide is an ordinary blog post
// (content/blog/<slug>.md, front matter `lang: es-MX`) and a translation of
// an English guide on /tattoo-meanings (lib/tattooMeanings.js).
//
// Each guide's in-post app link goes through the /app smart link under its
// own src, with cc=mx for the Mexican App Store (src/worker.js counts it in
// app_link_visits). The English and Spanish pages name each other with
// hreflang (postLanguages below, used by components/site/postMetadata.ts).
//
// Plain JavaScript so the test can import it with Node.

const SITE_URL = 'https://tatulogue.com';

export const MEANINGS_ES_PATH = '/significado-de-los-tatuajes';
export const MEANINGS_ES_URL = `${SITE_URL}${MEANINGS_ES_PATH}`;
// The English index, the Spanish index's hreflang pair.
export const MEANINGS_EN_URL = `${SITE_URL}/tattoo-meanings`;
// The /app smart link's src for the Spanish index's own app links.
export const MEANINGS_ES_SRC = 'es_significado_tatuajes_mx';

/**
 * One Spanish symbol guide.
 * - symbol: the name on the index card.
 * - slug: the Spanish blog post's file name, without .md.
 * - en: the slug of the English guide it translates.
 * - src: the /app src of its in-post app link.
 * - meanings: the short list of what the symbol usually stands for.
 * - styles: the styles the guide covers, for the card's footer line.
 */
export const MEANINGS_ES = [
  {
    symbol: 'Mariposa',
    slug: 'significado-tatuaje-mariposa',
    en: 'butterfly-tattoo-meaning',
    src: 'es_significado_mariposa_mx',
    meanings: ['transformación', 'el alma', 'libertad', 'memoria'],
    styles: ['tradicional americano', 'fine line', 'japonés', 'realismo'],
  },
  {
    symbol: 'Rosa',
    slug: 'significado-tatuaje-rosa',
    en: 'rose-tattoo-meaning',
    src: 'es_significado_rosa_mx',
    meanings: ['amor', 'pérdida', 'secreto', 'belleza con espinas'],
    styles: ['tradicional americano', 'black and grey', 'neotradicional', 'fine line'],
  },
  {
    symbol: 'Dragón',
    slug: 'significado-tatuaje-dragon',
    en: 'dragon-tattoo-meaning',
    src: 'es_significado_dragon_mx',
    meanings: ['poder', 'protección', 'suerte', 'sabiduría'],
    styles: ['japonés', 'chino', 'tradicional americano', 'blackwork'],
  },
];

/** The blog path of a Spanish guide. */
export function meaningEsPath(entry) {
  return `/blog/${entry.slug}`;
}

/** The in-post app link of a Spanish guide: its own src, Mexican App Store. */
export function meaningEsAppHref(entry) {
  return `/app?src=${entry.src}&cc=mx`;
}

/**
 * hreflang for a blog post that has a Spanish/English twin here, as Next's
 * `alternates.languages`; undefined for any other post. English is the
 * x-default, as on the healing timeline pair.
 */
export function postLanguages(slug) {
  const pair = MEANINGS_ES.find((m) => m.slug === slug || m.en === slug);
  if (!pair) return undefined;
  const en = `${SITE_URL}/blog/${pair.en}`;
  return { 'en-US': en, 'es-MX': `${SITE_URL}/blog/${pair.slug}`, 'x-default': en };
}
