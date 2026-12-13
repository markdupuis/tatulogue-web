// Style pages for /tattoo-styles and /tattoo-styles/[style].
//
// content/styles/styles.json holds the counts, read from the app's database
// with scripts/style-artist-counts.sql on the date in counted_on: verified
// artists only, counts only, never a name, photo, profile or contact detail.
// This file adds the per-style words a visitor reads, and shapes the data for
// the pages. Change numbers in the JSON, never here.

import raw from '@/content/styles/styles.json';
import { getCities, cityPath, styleGuide, type CityRecord } from '@/lib/cities';

export interface StyleCount {
  name: string;
  artists: number;
}

export interface StyleRecord {
  slug: string;
  /** The app's own style tag, exactly as the app stores and shows it. */
  name: string;
  artists: number;
  artistsWithWork: number;
  posts: number;
  walkIns: number;
  /** US states and Canadian provinces with at least one verified artist tagging it. */
  regions: number;
  /** States and provinces with 3 or more verified artists tagging it. */
  topRegions: StyleCount[];
  /** The tags these artists most often pick alongside this one. */
  alsoTag: StyleCount[];
}

export interface StyleData {
  counted_on: string;
  threshold: number;
  rule: string;
  totals: { verified_artists: number; style_tags_in_app: number };
  all_styles: StyleCount[];
  styles: StyleRecord[];
}

const data = raw as StyleData;

export const SITE_URL = 'https://tatulogue.com';
export const STYLES_PATH = '/tattoo-styles';
export const STYLES_URL = `${SITE_URL}${STYLES_PATH}`;
export const STYLE_THRESHOLD = data.threshold;
export const STYLE_RULE = data.rule;
export const STYLE_TOTALS = data.totals;

export function stylesCountedOnIso(): string {
  return data.counted_on;
}

export function stylesCountedMonth(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${data.counted_on}T00:00:00Z`),
  );
}

export function stylesCountedOnLong(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${data.counted_on}T00:00:00Z`),
  );
}

export function getStyles(): StyleRecord[] {
  return data.styles;
}

export function getStyle(slug: string): StyleRecord | undefined {
  return data.styles.find(s => s.slug === slug);
}

/** Every style tag in use by verified artists, most tagged first. */
export function allStyleCounts(): StyleCount[] {
  return data.all_styles;
}

export function stylePath(s: StyleRecord): string {
  return `${STYLES_PATH}/${s.slug}`;
}

export function styleUrl(s: StyleRecord): string {
  return `${SITE_URL}${stylePath(s)}`;
}

/** The style page for an app tag, if it has one. */
export function stylePageFor(tag: string): StyleRecord | undefined {
  return data.styles.find(s => s.name === tag);
}

/** The src tag for the /app smart link (src/worker.js logs it in app_link_visits). */
export function styleSrc(s: StyleRecord | 'index'): string {
  return s === 'index' ? 'style_index' : `style_${s.slug}`;
}

/** "Utah (20), Illinois (6) and Idaho (5)". */
export function regionList(s: StyleRecord): string {
  const parts = s.topRegions.map(r => `${r.name} (${r.artists})`);
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** How many of a city page's verified artists tag this style, for cities that have a page. */
export function styleInCities(s: StyleRecord): { city: CityRecord; artists: number; href: string }[] {
  return getCities()
    .map(c => ({ city: c, artists: c.styles.find(cs => cs.name === s.name)?.artists ?? 0, href: cityPath(c) }))
    .filter(x => x.artists > 0)
    .sort((a, b) => b.artists - a.artists);
}

export function percentOfVerified(s: StyleRecord): number {
  return Math.round((s.artists / data.totals.verified_artists) * 100);
}

// ---------------------------------------------------------------------------
// Words per style. Each claim about the style is either from the counts above
// or from the source linked beside it. Sources are the ones the blog's tattoo
// styles guide already uses where it covers the style.

export interface SourcedLine {
  text: string;
  source?: { label: string; href: string };
}

export interface StyleCopy {
  /** How the style is said in a sentence and in titles. */
  display: string;
  /** Lower case, for the middle of a sentence. */
  inSentence: string;
  /** Other names people search for it by. */
  alsoCalled: string[];
  /** Under the H1. */
  lead: string;
  /** What it is and what it looks like. */
  whatItIs: SourcedLine[];
  /** How it holds up, said only as far as a source goes. */
  aging: SourcedLine[];
  /** Questions to ask an artist in this style. */
  ask: string[];
  /** Suits you if / think twice if. */
  suits: string;
  thinkTwice: string;
}

const SRC = {
  bwWiki: { label: 'Wikipedia: Black and gray', href: 'https://en.wikipedia.org/wiki/Black_and_gray' },
  painful: {
    label: 'Painful Pleasures: hyperrealism',
    href: 'https://www.painfulpleasures.com/blogs/community/hyperrealism-great-tattoo-vs-great-photograph',
  },
  oldSchoolWiki: { label: 'Wikipedia: Old school (tattoo)', href: 'https://en.wikipedia.org/wiki/Old_school_%28tattoo%29' },
  clubTattoo: {
    label: 'Club Tattoo: neo traditional vs American traditional',
    href: 'https://clubtattoo.com/blogs/tattoo-guide/a-guide-to-neo-traditional-vs-american-traditional-tattoos',
  },
  certifiedNeo: {
    label: 'Certified Tattoo Studios: neo traditional',
    href: 'https://certifiedtattoo.com/blog/neo-traditional-tattoo-style',
  },
  tattoodoIllustrative: { label: 'Tattoodo: illustrative', href: 'https://www.tattoodo.com/guides/styles/illustrative' },
  tattoodoRealism: { label: 'Tattoodo: realism', href: 'https://tattoodo.com/guides/styles/realism' },
  chronicRealism: {
    label: 'Chronic Ink: what are realism tattoos',
    href: 'https://www.chronicinktattoo.com/blog/what-are-realism-tattoos/',
  },
  certifiedRealism: { label: 'Certified Tattoo Studios: realism', href: 'https://certifiedtattoo.com/blog/realism-tattoos' },
};

export const STYLE_COPY: Record<string, StyleCopy> = {
  'black-and-grey': {
    display: 'Black and Grey',
    inSentence: 'black and grey',
    alsoCalled: ['black and gray', 'black and grey realism'],
    lead:
      'Black and grey is the most tagged style on Tatulogue: 72 of the 119 verified artists in the app list it. Here is what it is, what to ask before you book, and how to find someone who does it well.',
    whatItIs: [
      {
        text:
          'Tattoos shaded in tones of black ink. The greys come from black ink diluted with distilled water, or from small amounts of black mixed with white ink, and photo-realistic portraits are commonly done this way.',
        source: SRC.bwWiki,
      },
      {
        text:
          'The style comes out of prison tattooing and Chicano culture in Los Angeles, and artists like Ed Hardy carried it into mainstream shops.',
        source: SRC.bwWiki,
      },
      {
        text:
          'It isn’t one look. On Tatulogue, the artists who tag black and grey most often also tag realism (32) and illustrative (32), then neo traditional (21), so you’ll find soft photo-style shading and bolder drawn work under the same tag.',
      },
    ],
    aging: [
      {
        text:
          'Black and grey portraits are said to hold up better than color portraits, and strong blacks are what keep a piece readable as it fades over the years.',
        source: SRC.bwWiki,
      },
      {
        text:
          'Long sessions cost detail: skin gets traumatized, usually after 6 to 8 hours, and tiny details put into traumatized skin are likely to disappear in the heal. Big pieces are better split over several sittings.',
        source: SRC.painful,
      },
    ],
    ask: [
      'Can I see healed black and grey, not just fresh photos?',
      'How will you keep enough contrast so it still reads in ten years?',
      'For a big piece, how many sessions would you split it into?',
      'Do you work from my photo reference, or redraw it?',
    ],
    suits: 'you want soft, shaded portraits, animals or anything that should look like a photo or a pencil drawing.',
    thinkTwice: 'you want bright color, or want a large realistic piece finished in one marathon sitting.',
  },
  illustrative: {
    display: 'Illustrative',
    inSentence: 'illustrative',
    alsoCalled: ['illustration tattoo', 'etching style', 'engraving style'],
    lead:
      'Illustrative is the second most tagged style on Tatulogue: 59 of the 119 verified artists list it. It is the tattoo that looks drawn, not photographed. Here is what that means and how to pick an artist.',
    whatItIs: [
      {
        text:
          'Tattoos with a hand-drawn feel, close to an etching or a print. Artists borrow drawing techniques: stippling, dotwork, linework, cross-hatching and parallel hatching, often with fine line needles.',
        source: SRC.tattoodoIllustrative,
      },
      {
        text:
          'Those line techniques are good at the texture of fur or the look of antique engraved prints. Subjects run wide: mythical creatures, sigils, demons, anime and comic characters, and work influenced by Japanese art, like neo traditional.',
        source: SRC.tattoodoIllustrative,
      },
      {
        text:
          'It overlaps with almost everything. On Tatulogue, illustrative artists most often also tag black and grey (32), neo traditional (28) and traditional (21), so ask each artist which way their illustrative work leans.',
      },
    ],
    aging: [
      {
        text:
          'We couldn’t find a solid source on how illustrative work ages as a style, so we won’t promise anything. Fine hatching and dense dotwork are where to look hardest at healed photos: our tattoo styles guide covers why tight lines and dots can blur together over the years.',
      },
    ],
    ask: [
      'Can I see healed pieces with hatching or dotwork, a year or more old?',
      'Do you draw it custom, or work from flash?',
      'How big does it need to be for the line detail to hold up?',
      'Is your illustrative work mostly black, or do you add color?',
    ],
    suits: 'you want something that looks drawn: etched, sketched or storybook, with texture you can see up close.',
    thinkTwice: 'you want photo-realistic shading, or a tiny piece packed with fine lines.',
  },
  'neo-traditional': {
    display: 'Neo Traditional',
    inSentence: 'neo traditional',
    alsoCalled: ['neo-traditional', 'neo trad'],
    lead:
      '43 of the 119 verified artists on Tatulogue tag neo traditional, level with traditional itself. It keeps the bold outline of old school work and adds richer color, shading and detail inside it.',
    whatItIs: [
      {
        text:
          'Thick main outlines plus thinner secondary lines, a full color palette with blends and gradients, and layered shading. Common subjects are stylized animals, ornate objects, portraits and mythological designs.',
        source: SRC.clubTattoo,
      },
      {
        text:
          'It isn’t the same as American traditional: the line weights, palette and shading are different, so bring references that show the neo traditional look you want.',
        source: SRC.clubTattoo,
      },
      {
        text:
          'On Tatulogue, neo traditional artists most often also tag illustrative (28), traditional (22) and black and grey (21).',
      },
    ],
    aging: [
      {
        text: 'Neo traditional tends to age well because of its bold lines, though the artist’s skill is a major factor.',
        source: SRC.certifiedNeo,
      },
      {
        text: 'It helps when the artist is experienced at managing how dense the design gets and how it is composed.',
        source: SRC.clubTattoo,
      },
    ],
    ask: [
      'Can I see your neo traditional work specifically, healed?',
      'How do you keep the color blends from getting muddy over time?',
      'How do you balance detail against the bold outline at this size?',
      'Would you redraw my references into your own style?',
    ],
    suits: 'you want traditional’s strong structure with more color, depth and subject range.',
    thinkTwice: 'you want something tiny and delicate, or assume it’s the same as American traditional.',
  },
  traditional: {
    display: 'Traditional (Old School)',
    inSentence: 'traditional (old school)',
    alsoCalled: ['American traditional', 'old school', 'sailor tattoos'],
    lead:
      '43 of the 119 verified artists on Tatulogue tag traditional (old school), and 20 of them say they take walk-ins, more than for any other style on these pages. Bold lines, a short palette, built to last.',
    whatItIs: [
      {
        text:
          'Bold black outlines and a limited color palette. The classic colors are bright yellow, red and green with black shading, and common motifs, influenced by sailor tattoos, include eagles, anchors, hearts, roses, swallows and snakes.',
        source: SRC.oldSchoolWiki,
      },
      {
        text: 'The signature is thick lines with no variation, minimal shading and mostly flat color.',
        source: SRC.clubTattoo,
      },
      {
        text:
          'On Tatulogue, traditional artists most often also tag neo traditional (22), illustrative (21) and black and grey (20).',
      },
    ],
    aging: [
      {
        text: 'The simple shapes are meant to stay readable over a lifetime.',
        source: SRC.oldSchoolWiki,
      },
      {
        text: 'The style’s staying power comes from those thick lines and simple shapes.',
        source: SRC.clubTattoo,
      },
    ],
    ask: [
      'Can I see healed linework, and pieces that are a few years old?',
      'Is this from your flash, or custom?',
      'Do you take walk-ins for flash, and on which days?',
      'How small can this go before the lines crowd each other?',
    ],
    suits: 'you want a design that reads from across the room and still looks right in twenty years.',
    thinkTwice: 'you want photographic detail or hairline linework. That’s a different toolset.',
  },
  realism: {
    display: 'Realism',
    inSentence: 'realism',
    alsoCalled: ['realistic tattoos', 'photorealism', 'portrait tattoos'],
    lead:
      '39 of the 119 verified artists on Tatulogue tag realism, and 32 of them also tag black and grey. It is the style where the artist’s skill shows most, so it pays to look hard before you book.',
    whatItIs: [
      {
        text:
          'Tattoos made to look like real life, sometimes hard to tell apart from a photograph. It comes in black and grey and in color, and color realism usually takes several detailed layers.',
        source: SRC.chronicRealism,
      },
      {
        text:
          'Realism is built by mapping shadows, highlights and contrast, with the shade areas laid out like a topographic map. Portraits, film stills, animals, flowers and paintings are common subjects, and it takes a lot of planning.',
        source: SRC.tattoodoRealism,
      },
      {
        text:
          'On Tatulogue, realism artists most often also tag black and grey (32), portrait (14) and illustrative (13). Micro-realism, the same idea at a small size, is its own tag in the app.',
      },
    ],
    aging: [
      {
        text:
          'Realism can age well, but how long it holds depends on several things. Touch-ups and keeping it out of the sun help it keep its vibrancy and clarity.',
        source: SRC.certifiedRealism,
      },
      {
        text:
          'Experience matters more here than in most styles: realism by an artist who hasn’t trained in it can go badly wrong.',
        source: SRC.chronicRealism,
      },
    ],
    ask: [
      'Can I see healed realism at the size I want, not only fresh photos?',
      'Is my reference photo good enough? What makes one work on skin?',
      'Black and grey or color for this subject, and why?',
      'How many sessions will it take, and how far apart?',
    ],
    suits: 'you want a portrait, a pet, or anything that should look like a photo, and you’re happy to give it size and time.',
    thinkTwice: 'you want it small and packed with detail, or done fast and cheap.',
  },
};

export function styleCopy(s: StyleRecord): StyleCopy {
  const copy = STYLE_COPY[s.slug];
  if (!copy) throw new Error(`No words for style page ${s.slug}`);
  return copy;
}

/** A blog guide that goes deeper on this style, if one exists. */
export function styleBlogGuide(s: StyleRecord): { href: string; label: string } | undefined {
  return styleGuide(s.name);
}

// ---------------------------------------------------------------------------
// Structured data

export interface FaqItem {
  q: string;
  a: string;
}

export function styleFaq(s: StyleRecord): FaqItem[] {
  const copy = styleCopy(s);
  const name = copy.inSentence;
  return [
    {
      q: `How many ${name} tattoo artists are on Tatulogue?`,
      a: `${s.artists} of the ${STYLE_TOTALS.verified_artists} verified tattoo artists in the app tag ${name}, as of ${stylesCountedMonth()}, across ${s.regions} US states and Canadian provinces. ${s.artistsWithWork} of them have work posted. Artists waiting on verification aren’t counted.`,
    },
    {
      q: `How do I find a ${name} tattoo artist near me?`,
      a: `In the Tatulogue app, open Search, then Advanced Filters, and choose “${s.name}” under Tattoo Style. Type your city under Location, or tap “Artists Near Me” and set a radius. Open a profile to see their Portfolio, and use the Message button to ask about your piece.`,
    },
    {
      q: `Do ${name} artists take walk-ins?`,
      a: `${s.walkIns} of the ${s.artists} verified ${name} artists say they take walk-ins. In the app, turn on “Accepts Walk-ins” under Shop Availability in Advanced Filters. For anything bigger than a small piece, book ahead.`,
    },
    {
      q: `What should I ask a ${name} tattoo artist?`,
      a: copy.ask.join(' '),
    },
  ];
}

export function styleBreadcrumbSchema(s?: StyleRecord) {
  const items = [
    { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Tattoo styles', item: STYLES_URL },
  ];
  if (s) items.push({ '@type': 'ListItem', position: 3, name: `${styleCopy(s).display} tattoos`, item: styleUrl(s) });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items };
}

export function stylePageSchema(s: StyleRecord, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${styleCopy(s).display} tattoos`,
    description,
    url: styleUrl(s),
    dateModified: stylesCountedOnIso(),
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
  };
}
