// Tattoo meanings: the index at /tattoo-meanings and the symbol guides it
// lists. Each guide is an ordinary blog post (content/blog/<slug>.md), so it
// gets the post layout, FAQ schema and the end-of-post app block for free.
//
// To add a symbol: write the post, then add one entry here. The index page,
// the sitemap and llms.txt read this list, and tests/tattooMeanings.test.mjs
// checks that every entry has its post and its own tracked app link.
//
// Plain JavaScript so the test can import it with Node.

export const MEANINGS_PATH = '/tattoo-meanings';
export const MEANINGS_URL = `https://tatulogue.com${MEANINGS_PATH}`;
// The /app smart link's src for the index page's own app links.
export const MEANINGS_SRC = 'meanings_index';

/**
 * One symbol guide.
 * - symbol: the name on the index card.
 * - slug: the blog post's file name, without .md.
 * - meanings: the short list of what the symbol usually stands for.
 * - styles: the styles the guide covers, for the card's footer line.
 */
export const MEANINGS = [
  {
    symbol: 'Butterfly',
    slug: 'butterfly-tattoo-meaning',
    meanings: ['transformation', 'the soul', 'freedom', 'remembrance'],
    styles: ['American traditional', 'fine line', 'Japanese', 'realism'],
  },
  {
    symbol: 'Rose',
    slug: 'rose-tattoo-meaning',
    meanings: ['love', 'loss', 'secrecy', 'beauty with teeth'],
    styles: ['American traditional', 'black and grey', 'neo-traditional', 'fine line'],
  },
  {
    symbol: 'Dragon',
    slug: 'dragon-tattoo-meaning',
    meanings: ['power', 'protection', 'luck', 'wisdom'],
    styles: ['Japanese', 'Chinese', 'American traditional', 'blackwork'],
  },
  {
    symbol: 'Snake',
    slug: 'snake-tattoo-meaning',
    meanings: ['rebirth', 'protection', 'danger', 'healing'],
    styles: ['American traditional', 'Japanese', 'realism', 'fine line'],
  },
];

/** The blog path of a guide. */
export function meaningPath(entry) {
  return `/blog/${entry.slug}`;
}

/** The src the post page gives a guide's app links: "blog_<slug>". */
export function meaningSrc(entry) {
  return `blog_${entry.slug}`;
}
