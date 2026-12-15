// City pages for /tattoo-artists and /tattoo-artists/[city].
//
// content/cities/cities.json holds the counts, read from the app's database
// with scripts/city-artist-counts.sql on the date in counted_on: verified
// artists only, counts and style tags only, never a name, address or contact
// detail. This file adds the per-city words a visitor reads, and shapes the
// data for the pages. Change numbers in the JSON, never here.

import raw from '@/content/cities/cities.json';
import { getConventions, type Convention } from '@/lib/conventions';
import { ARTISTS, type ArtistLanding } from '@/lib/artists';

export interface CityCount {
  name: string;
  artists: number;
}

export interface CityRecord {
  slug: string;
  city: string;
  state: string;
  stateName: string;
  towns: CityCount[];
  artists: number;
  artistsWithWork: number;
  posts: number;
  walkIns: number;
  styles: CityCount[];
  artistPages: string[];
  conventions: string[];
}

export interface CityData {
  counted_on: string;
  threshold: number;
  rule: string;
  totals: { verified_artists: number; us_states: number; canadian_provinces: number };
  cities: CityRecord[];
}

const data = raw as CityData;

export const SITE_URL = 'https://tatulogue.com';
export const INDEX_PATH = '/tattoo-artists';
export const INDEX_URL = `${SITE_URL}${INDEX_PATH}`;
export const COUNT_THRESHOLD = data.threshold;
export const COUNT_RULE = data.rule;
export const TOTALS = data.totals;

/** The day the counts were read, as written in the JSON (YYYY-MM-DD). */
export function countedOnIso(): string {
  return data.counted_on;
}

/** "December 2026": the month the counts belong to, for copy. */
export function countedMonth(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${data.counted_on}T00:00:00Z`),
  );
}

/** "December 13, 2026". */
export function countedOnLong(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${data.counted_on}T00:00:00Z`),
  );
}

export function getCities(): CityRecord[] {
  return data.cities;
}

export function getCity(slug: string): CityRecord | undefined {
  return data.cities.find(c => c.slug === slug);
}

export function cityPath(c: CityRecord): string {
  return `${INDEX_PATH}/${c.slug}`;
}

export function cityUrl(c: CityRecord): string {
  return `${SITE_URL}${cityPath(c)}`;
}

/** The src tag for the /app smart link (src/worker.js logs it in app_link_visits). */
export function citySrc(c: CityRecord | 'index'): string {
  return c === 'index' ? 'city_index' : `city_${c.slug}`;
}

/** "Salt Lake City, Murray, Midvale and Millcreek". */
export function townList(c: CityRecord): string {
  const names = c.towns.map(t => t.name);
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** The towns other than the city itself, e.g. "Murray, Midvale and Millcreek". */
export function neighbourList(c: CityRecord): string {
  return townList({ ...c, towns: c.towns.filter(t => t.name !== c.city) });
}

export function artistsInCityItself(c: CityRecord): number {
  return c.towns.find(t => t.name === c.city)?.artists ?? 0;
}

// What visitors call the app's style tags. The app stores and shows the left
// side (lib/models/tattoo_style.dart in the app); the right side is how the
// page says it in a sentence.
const STYLE_WORDS: Record<string, string> = {
  'Black & Grey': 'black and grey',
  'Traditional (Old School)': 'traditional',
  'Irezumi (Japanese)': 'Japanese (irezumi)',
  'Neo-traditional': 'neo traditional',
  'Cover-ups': 'cover-ups',
  'Micro-realism': 'micro-realism',
  'Fine Line': 'fine line',
};

export function styleWords(style: string): string {
  return STYLE_WORDS[style] ?? style.toLowerCase();
}

// Guides on the blog that go deeper on a style. Only posts that exist.
const STYLE_GUIDES: Record<string, { href: string; label: string }> = {
  'Black & Grey': { href: '/blog/black-and-grey-vs-color-tattoos', label: 'Black and grey vs color' },
  'Fine Line': { href: '/blog/fine-line-tattoos-complete-guide', label: 'Fine line, the full guide' },
  'Traditional (Old School)': { href: '/blog/american-traditional-tattoos', label: 'American traditional' },
  'Irezumi (Japanese)': { href: '/blog/japanese-tattoo-history-iconography', label: 'Japanese tattoo history' },
  'Micro-realism': { href: '/blog/micro-realism-tattoos', label: 'Micro-realism' },
  Watercolor: { href: '/blog/watercolour-tattoos-how-they-age', label: 'How watercolour ages' },
  'Cover-ups': { href: '/blog/tattoo-cover-ups', label: 'Cover-ups' },
};

export function styleGuide(style: string): { href: string; label: string } | undefined {
  return STYLE_GUIDES[style];
}

export function topStyles(c: CityRecord, n: number): CityCount[] {
  return c.styles.slice(0, n);
}

export function cityConventions(c: CityRecord): Convention[] {
  const all = getConventions();
  return c.conventions
    .map(name => all.find(conv => conv.name === name))
    .filter((conv): conv is Convention => Boolean(conv));
}

/** Artist pages already published on this site (with the artist's OK) for this area. */
export function cityArtistPages(c: CityRecord): ArtistLanding[] {
  return c.artistPages
    .map(slug => ARTISTS[slug])
    .filter((a): a is ArtistLanding => Boolean(a) && a.enabled !== false);
}

// ---------------------------------------------------------------------------
// Words per city. Each fact here is either from the counts above or from the
// official source linked beside it.

const UTAH_MINORS_LAW = 'https://le.utah.gov/xcode/Title76/Chapter9/C76-9-P20_2025050720250507.pdf';
const IDAHO_MINORS_LAW = 'https://legislature.idaho.gov/statutesrules/idstat/title18/t18ch15/sect18-1523/';

export interface LocalRule {
  /** One or two sentences. */
  text: string;
  source: { label: string; href: string };
}

export interface CityCopy {
  /** Under the H1. */
  lead: string;
  /** The style read: what this city's artists do, from the counts. */
  styleTake: string[];
  /** Where the towns are, for someone who doesn't know the area. */
  area: string;
  /** Rules that matter to a customer, each with its official source. */
  rules: LocalRule[];
  /** Short age answer for the FAQ. */
  ageAnswer: string;
  /** A local note for healing, or null. */
  healing: string | null;
}

export const CITY_COPY: Record<string, CityCopy> = {
  'salt-lake-city': {
    lead:
      'Salt Lake leans black and grey. Of the 15 verified tattoo artists on Tatulogue here, 12 list it, with realism, blackwork and neo traditional next in line.',
    styleTake: [
      'Black and grey is the house style here: 12 of 15 artists tag it. Realism (6), blackwork (5) and neo traditional (5) follow, so if you want a shaded piece that reads from across the room, you have options.',
      'There is also a script and filigree streak you don’t see everywhere: 3 artists tag calligraphy, 2 lettering and 4 ornamental. If you want words that actually look good on skin, start there.',
      'Color is thinner on the ground. One artist tags watercolor and one tags Japanese, so for bright color or a big traditional Japanese piece, look hard at healed photos before you book.',
    ],
    area:
      'Counted by the shop city artists put on their profile: Salt Lake City itself, plus Murray, Midvale and Millcreek, the next towns south and southeast of downtown.',
    rules: [
      {
        text:
          'Utah: a shop, or anyone tattooing for pay, can’t tattoo someone under 18 unless a parent or legal guardian is there in the room, shows proof of who they are and that they’re the parent or guardian, and signs written permission. Under this law, someone under 18 who is married or emancipated by a court isn’t counted as a minor.',
        source: { label: 'Utah Code 76-9-2001 and 2002', href: UTAH_MINORS_LAW },
      },
      {
        text:
          'Tattoo shops in Salt Lake County need a body art permit from the Salt Lake County Health Department. Salt Lake City, Murray, Midvale and Millcreek are all in the county.',
        source: { label: 'Salt Lake County Health Department', href: 'https://www.saltlakecounty.gov/health/regulated-business' },
      },
    ],
    ageAnswer:
      '18 on your own. Under 18, Utah law lets a shop or paid artist tattoo you only with a parent or legal guardian present, who shows proof of identity and of the relationship and signs written permission. If you’re married or emancipated by a court, that rule doesn’t apply to you. The Tatulogue app itself is for people 18 and over.',
    healing:
      'The Wasatch Front is dry, and winter air is drier. A fresh tattoo can tighten and flake faster here, so follow your artist’s aftercare to the letter: thin layers, clean hands, no picking.',
  },
  ogden: {
    lead:
      'Ogden and the towns down I-15 to Layton have 12 verified tattoo artists on Tatulogue, and the mix runs classic: black and grey, illustrative and traditional lead, with more Japanese-style artists than anywhere else on these pages.',
    styleTake: [
      'Black and grey and illustrative tie at the top: 8 of 12 artists tag each. Traditional (old school) is right behind at 6, and realism at 5.',
      '4 artists here tag Japanese (irezumi) and 4 tag neo traditional. For a city this size that’s a deep bench for bold, big-flow work: backpieces, sleeves, koi and dragons that need room to move.',
      'Fine line is rarer: 2 artists tag it. If you’re after delicate single-needle work, check those portfolios first and ask to see it healed.',
    ],
    area:
      'Counted by the shop city artists put on their profile: Ogden, South Ogden and Riverdale in Weber County, and Sunset, Clearfield and Layton just south in Davis County.',
    rules: [
      {
        text:
          'Utah: a shop, or anyone tattooing for pay, can’t tattoo someone under 18 unless a parent or legal guardian is there in the room, shows proof of who they are and that they’re the parent or guardian, and signs written permission. Under this law, someone under 18 who is married or emancipated by a court isn’t counted as a minor.',
        source: { label: 'Utah Code 76-9-2001 and 2002', href: UTAH_MINORS_LAW },
      },
      {
        text:
          'In Ogden, South Ogden and Riverdale (Weber County), a shop needs a permit from the Weber-Morgan Health Department, and it has to be posted where clients can see it. Look for it on the wall.',
        source: { label: 'Weber-Morgan body art regulation', href: 'https://webermorganhealth.gov/wp-content/uploads/2023/05/Body-Art-Facility-Regulation.pdf' },
      },
      {
        text:
          'In Clearfield, Layton and Sunset (Davis County), shops need a Davis County Body Art Facility Permit, and every artist working there has to have current bloodborne pathogen and first aid certificates.',
        source: { label: 'Davis County Health Department', href: 'https://www.daviscountyutah.gov/health/environmental-health-division/permits/body-art' },
      },
    ],
    ageAnswer:
      '18 on your own. Under 18, Utah law lets a shop or paid artist tattoo you only with a parent or legal guardian present, who shows proof of identity and of the relationship and signs written permission. If you’re married or emancipated by a court, that rule doesn’t apply to you. The Tatulogue app itself is for people 18 and over.',
    healing:
      'Northern Utah air is dry, and winter air is drier. A fresh tattoo can tighten and flake faster here, so follow your artist’s aftercare to the letter: thin layers, clean hands, no picking.',
  },
  chicago: {
    lead:
      'Chicago’s verified Tatulogue artists skew illustrative and anime, with realism, black and grey and surrealism close behind. Seven artists is a short list for a city this big, so treat this page as a starting point, not the whole scene.',
    styleTake: [
      'Illustrative and anime lead: 4 of 7 artists tag each. If you want a character piece, a pop-culture sleeve or something that looks drawn, this is the crowd for it.',
      'Realism, black and grey and surrealism each have 3 artists, and 2 tag micro-realism, so small detailed pieces are covered too. Small realism needs restraint to hold up, so ask to see healed work, not just fresh photos.',
      'Nobody here tags traditional (old school) yet, and one artist tags fine line. If either is what you’re after, this list won’t cover it yet: search the app again in a month, or widen the radius.',
    ],
    area:
      'Counted by the shop city artists put on their profile: Chicago itself, Lombard in DuPage County about 20 miles west, and Crystal Lake further out to the northwest.',
    rules: [
      {
        text:
          'You have to be 18. The City of Chicago’s licensing page puts it flat: it is prohibited to tattoo anyone under 18.',
        source: { label: 'City of Chicago: tattooing licenses', href: 'https://www.chicago.gov/city/en/sites/chicago-business-licensing/home/tattooingpiercingandtanning.html' },
      },
      {
        text: 'Illinois law makes tattooing anyone under 18 a crime, with no exception for a parent’s permission.',
        source: { label: '720 ILCS 5/12C-35', href: 'https://www.ilga.gov/legislation/ilcs/documents/072000050K12C-35.htm' },
      },
      {
        text:
          'Tattooing in Chicago needs a city license, and shops get inspected by public health.',
        source: { label: 'City of Chicago: tattooing licenses', href: 'https://www.chicago.gov/city/en/sites/chicago-business-licensing/home/tattooingpiercingandtanning.html' },
      },
      {
        text:
          'Across Illinois, every tattoo shop has to be registered with the Illinois Department of Public Health. The permit belongs to the shop, not the artist, and each artist has to show bloodborne pathogen training that meets OSHA standards, so asking about it is fair game.',
        source: { label: 'Illinois Department of Public Health', href: 'https://dph.illinois.gov/topics-services/environmental-health-protection/body-art-establishments.html' },
      },
    ],
    ageAnswer:
      '18, with no exception for a parent’s permission: tattooing anyone under 18 is prohibited in Chicago and illegal under Illinois law. The Tatulogue app itself is for people 18 and over.',
    healing: null,
  },
  'idaho-falls': {
    lead:
      'Idaho Falls has 4 verified tattoo artists on Tatulogue so far, and 3 of them have work posted in the app. Black and grey and illustrative lead, with traditional, neo traditional and realism behind them.',
    styleTake: [
      'Black and grey and illustrative lead: 3 of 4 artists tag each. Traditional (old school), neo traditional and realism come next, with 2 artists each.',
      'Four artists is a short list, but 3 of them have work up in the app, 36 posts between them, so you can judge real pieces before you message anyone.',
      'One artist each tags fine line, blackwork, surrealism, anime, sketch and abstract. If one of those is what you want, go through that artist’s portfolio closely and ask to see the work healed.',
    ],
    area:
      'Counted by the shop city artists put on their profile. No verified artist lists Ammon, Rigby or Rexburg yet, so this page is Idaho Falls on its own.',
    rules: [
      {
        text:
          'Idaho: nobody may tattoo anyone under 14, even with a parent’s OK. At 14 to 17, a tattoo is legal only with a parent or legal guardian’s written, informed consent, given beforehand and signed in front of the artist or someone from the shop. Under this law, an emancipated minor isn’t counted as a minor.',
        source: { label: 'Idaho Code 18-1523', href: IDAHO_MINORS_LAW },
      },
    ],
    ageAnswer:
      '18 on your own. At 14 to 17, Idaho law allows a tattoo only with a parent or legal guardian’s written, informed consent, signed in front of the artist or someone from the shop before the work starts. Under 14, it’s illegal even with a parent’s consent. The Tatulogue app itself is for people 18 and over.',
    healing: null,
  },
};

export function cityCopy(c: CityRecord): CityCopy {
  const copy = CITY_COPY[c.slug];
  if (!copy) throw new Error(`No words for city page ${c.slug}`);
  return copy;
}

// ---------------------------------------------------------------------------
// Structured data

export function jsonLd(data: unknown): string {
  // JSON inside <script>: escape "<" so no string in the data can close the tag.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export interface FaqItem {
  q: string;
  a: string;
}

export function cityFaq(c: CityRecord): FaqItem[] {
  const copy = cityCopy(c);
  const top = topStyles(c, 3).map(s => `${styleWords(s.name)} (${s.artists})`);
  const items: FaqItem[] = [
    {
      q: `How many tattoo artists in ${c.city} are on Tatulogue?`,
      a: `${c.artists} verified tattoo artists in ${townList(c)}, as of ${countedMonth()}. ${c.artistsWithWork} of them have work posted in the app. Artists who are still waiting on verification aren’t counted here.`,
    },
    {
      q: `What tattoo styles do ${c.city} artists do?`,
      a: `On Tatulogue, the most tagged styles among ${c.city} artists are ${top.join(', ')}. In all, they tag ${c.styles.length} different styles.`,
    },
    {
      q: `How do I book a tattoo artist in ${c.city} on Tatulogue?`,
      a: `Search “${c.city}” in the app and open an artist’s profile. The Message button starts a chat with them in the app. Some artists also show how they book: “DM to Book” means message them, “Email to Book” opens your email, and “Books Closed” means they aren’t taking new clients right now.`,
    },
    {
      q: `Do ${c.city} tattoo artists take walk-ins?`,
      a:
        c.walkIns > 0
          ? `${c.walkIns} of the ${c.artists} verified artists here ${c.walkIns === 1 ? 'says' : 'say'} they take walk-ins. In the app, open Advanced Filters and turn on “Accepts Walk-ins” under Shop Availability. For anything bigger than a small piece, book ahead.`
          : `None of the ${c.artists} verified artists here say they take walk-ins yet, so plan to book ahead. In the app, Advanced Filters has an “Accepts Walk-ins” switch under Shop Availability for when that changes.`,
    },
  ];
  if (copy.ageAnswer) {
    items.push({ q: `How old do you have to be to get a tattoo in ${c.stateName}?`, a: copy.ageAnswer });
  }
  return items;
}

export function faqSchema(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(i => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: i.a },
    })),
  };
}

export function breadcrumbSchema(c?: CityRecord) {
  const items = [
    { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Tattoo artists by city', item: INDEX_URL },
  ];
  if (c) items.push({ '@type': 'ListItem', position: 3, name: `${c.city}, ${c.state}`, item: cityUrl(c) });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items };
}

export function cityPageSchema(c: CityRecord, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Tattoo artists in ${c.city}, ${c.stateName}`,
    description,
    url: cityUrl(c),
    dateModified: countedOnIso(),
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
    about: {
      '@type': 'City',
      name: c.city,
      containedInPlace: { '@type': 'State', name: c.stateName },
    },
  };
}
