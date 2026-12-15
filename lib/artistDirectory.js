// A public page for every verified artist: /artists/<handle>.
//
// Plain JavaScript so tests/artistDirectory.test.mjs and
// scripts/build-artist-directory.mjs can import it with Node.
//
// Where the data comes from: content/artists/directory.json, a snapshot of the
// public profile fields of verified artists, read from the app's database with
// scripts/artist-directory.sql and shaped by buildDirectory() below. The site is
// a static export, and the public key it ships with can't read
// artist_profiles or posts (row-level security keeps them for signed-in
// users), so the pages are built from that snapshot, the same way the city
// and style pages are built from their counts. Refresh it with the SQL file
// and the build script; the pages change at the next deploy.
//
// What a page shows: only what an artist's profile already shows publicly in
// the app: display name, handle, profile photo, bio, city, state, shop name,
// style tags, whether they take walk-ins, and how many posts they have. Never
// an email, phone number, street address, booking link or document. Bio lines
// holding an email address, a phone number or a web address are left out.
//
// Work photos: posts are only visible to signed-in users in the app, so
// showing them to people who aren't signed in is an access change, the
// owner's call. SHOW_WORK_ON_WEB stays false until the owner says yes; while
// it is false the build script keeps no work photo in the snapshot and the
// page shows none.

import { srcTag } from './appStoreLink.js';

export const SHOW_WORK_ON_WEB = false;

export const SITE_URL = 'https://tatulogue.com';
export const DIRECTORY_PATH = '/artists';
export const DIRECTORY_URL = `${SITE_URL}${DIRECTORY_PATH}`;
export const MEDIA_ORIGIN = 'https://media.tatulogue.com';
/** The branded card for link previews when an artist has no profile photo. */
export const SHARE_CARD = '/images/share/share-card.jpg';
/** Most work photos a page shows, once SHOW_WORK_ON_WEB is on. */
export const MAX_WORK = 9;

// Test and demo accounts (the owner's list of Dec 15, 2026). The certain ones
// are blocked from signing in, which the SQL already leaves out; these are
// left out again here, with the likely ones too, so none can reach the site.
export const EXCLUDED_USERNAMES = new Set([
  'artist_test',
  'test_enthusiast',
  'testdemo',
  'testdemo1',
  'tattester',
  'testartist235',
  'searchtest.qa.claude',
  'bamtats',
  'charliesbuddy',
]);

// Artists who already have a hand-made page in lib/artists.ts: their handle
// links there, no second page is made for them, and /artists/<handle> sends
// visitors there for good (a 301 in public/_redirects, which
// tests/artistDirectory.test.mjs keeps in step with this list).
// dgtattoos is Daniel Greene: same shop (Black Bumble Tattoo, Clearfield, UT)
// and the same three styles as his hand-made page.
export const CURATED_PAGES = {
  ponylawson: 'pony-lawson',
  adamharpertattoos: 'adam-harper',
  cdavidta2z: 'david-mariscal',
  dgtattoos: 'daniel-greene',
};

const USERNAME = /^[a-z0-9._]{1,30}$/;

const US_STATES = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO',
  Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA',
  Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY',
  Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN',
  Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH',
  'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND',
  Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI',
  'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT',
  Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY',
};
const CA_PROVINCES = {
  Alberta: 'AB', 'British Columbia': 'BC', Manitoba: 'MB', 'New Brunswick': 'NB',
  'Newfoundland and Labrador': 'NL', 'Nova Scotia': 'NS', Ontario: 'ON', 'Prince Edward Island': 'PE',
  Quebec: 'QC', Saskatchewan: 'SK', 'Northwest Territories': 'NT', Nunavut: 'NU', Yukon: 'YT',
};
const COUNTRY_NAMES = { US: 'United States', CA: 'Canada', MX: 'Mexico' };

// Town names the app stores differently from the city pages' JSON.
const TOWN_ALIASES = { 'sunset city': 'sunset' };

/** "timpenninkton" -> "timpenninkton", "e.s" -> "e-s". Handles never hold "-". */
export function slugForUsername(username) {
  return String(username).toLowerCase().replace(/\./g, '-');
}

export function artistPath(a) {
  return `${DIRECTORY_PATH}/${a.curatedSlug || a.slug}`;
}

export function artistUrl(a) {
  return `${SITE_URL}${artistPath(a)}`;
}

/** The src tag for the /app smart link and the web app (src/worker.js logs it). */
export function artistSrc(a) {
  return srcTag('artist', a.slug);
}

/** "Salt Lake City" from "salt lake city"; "Las Vegas" from "Las vegas". */
export function titleCaseCity(value) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  // Capitalize each word that starts in lower case; leave the rest as typed
  // (McKinney, St. John's, Santa María).
  return text
    .split(' ')
    .map(w => (/^\p{Ll}/u.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .map(w => w.replace(/^Mc(\p{Ll})/u, (_m, ch) => `Mc${ch.toUpperCase()}`))
    .join(' ');
}

/** Two-letter state or province code, e.g. "Utah" -> "UT". */
export function regionCode(state, country) {
  const name = String(state || '').trim();
  if (!name) return '';
  const table = country === 'CA' ? CA_PROVINCES : US_STATES;
  const hit = Object.keys(table).find(k => k.toLowerCase() === name.toLowerCase());
  if (hit) return table[hit];
  return /^[A-Za-z]{2}$/.test(name) ? name.toUpperCase() : name;
}

/** The full state or province name, in its usual case. */
export function regionName(state, country) {
  const name = String(state || '').trim();
  const table = country === 'CA' ? CA_PROVINCES : US_STATES;
  const byName = Object.keys(table).find(k => k.toLowerCase() === name.toLowerCase());
  if (byName) return byName;
  const byCode = Object.keys(table).find(k => table[k] === name.toUpperCase());
  return byCode || name;
}

// What a bio line (or a name or shop name) may not hold: an email address, a
// phone number, a web address (booking forms, link pages), a street address,
// or a payment handle. Lines are tested after fancy Unicode letters and digits
// are made plain (NFKC), so "𝟟𝟠𝟘𝟜 ℕ𝕎 𝟠𝟡𝕋ℍ 𝕊𝕋" reads as "7804 NW 89TH ST".
// When in doubt a line is left out: a bio is a nice-to-have.
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const EMAIL_SPELLED = /\b(?:gmail|g-mail|yahoo|hotmail|outlook|icloud|aol|protonmail|proton\.me)\b|\bdot\s+com\b|\[at\]|\(at\)/i;
// Ten or more digits with up to three other characters between them
// (801/555/1234, 801 • 555 • 1234, +1 (801) 555-1234), or a 7-digit local number.
const PHONE = /(?:\+?\d[^\d\n]{0,3}){9}\d/;
const PHONE_LOCAL = /\b\d{3}\s?[-.\/_•·]\s?\d{4}\b/;
// http(s)://, www., or a domain-like word (two parts or more, the last 2 to 24
// letters) that isn't part of an @handle: janedoe.com, janedoe.ca, linktr.ee/x.
const WEB = /\bhttps?:\/\/|\bwww\.|(?<![@.\w])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,24}(?![\w@])/i;
// A house number and a street word: 123 Main St, 7804 NW 89th St, Suite 4.
const STREET =
  /\b\d{1,6}\s+(?:[NSEW]{1,2}\.?\s+)?(?:[\w.'-]+\s+){0,4}(?:st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|way|hwy|highway|pkwy|parkway|ct|court|pl|place|cir|circle|ter|terrace|trl|trail|sq|square)\b\.?|\b(?:suite|ste|unit|apt)\.?\s*#?\d+/i;
const PAYMENT = /\b(?:venmo|cash\s?app|paypal|zelle|apple\s?pay|chime)\b|(?:^|\s)\$[a-z][\w-]{1,30}\b/i;

function plainText(value) {
  return String(value || '').normalize('NFKC');
}

export function lineIsPrivate(line) {
  const text = plainText(line);
  return [EMAIL, EMAIL_SPELLED, PHONE, PHONE_LOCAL, WEB, STREET, PAYMENT].some(re => re.test(text));
}

// Names like "Penn.ink.ton" look like a domain, so a name or shop name is held
// to the same rules but for that one: a web address must start with http(s)://
// or www., or end in a common web ending.
const WEB_IN_NAME = /\bhttps?:\/\/|\bwww\.|\.(?:com|net|org|co|io|me|ca|ee|us|cards|link|page|site|shop|store|studio|art|bio|ly)\b/i;

export function nameIsPrivate(value) {
  const text = plainText(value);
  return [EMAIL, EMAIL_SPELLED, PHONE, PHONE_LOCAL, WEB_IN_NAME, STREET, PAYMENT].some(re => re.test(text));
}

const MAX_BIO = 600;

/** The bio a page may show: lines with contact details or links left out, cut near 600 characters. */
export function publicBio(bio) {
  const lines = plainText(bio)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(l => l && !lineIsPrivate(l) && !/^[.\-–—•·_*~]+$/.test(l));
  let text = lines.join('\n').trim();
  if (text.length > MAX_BIO) {
    const cut = text.slice(0, MAX_BIO);
    const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('!'), cut.lastIndexOf('\n'));
    text = (stop > MAX_BIO * 0.5 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`).trim();
  }
  return text;
}

/** Only unsigned image files on the app's public media host. */
export function publicImage(value) {
  if (typeof value !== 'string' || value.length > 500) return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.origin !== MEDIA_ORIGIN || url.search || url.hash || url.username || url.password) return null;
  if (!url.pathname.startsWith('/uploads/') || !/\.(?:jpe?g|png|webp|gif)$/i.test(url.pathname)) return null;
  return url.href;
}

/** A display name for titles and plain text: fancy letters made plain, emoji and stray symbols dropped. */
export function plainName(value) {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[\p{Extended_Pictographic}\u{1F000}-\u{1FAFF}☀-➿️‍\u{16900}-\u{16A3F}]/gu, '')
    .replace(/\|{1,2}|\/\//g, ' | ')
    .replace(/\s*\|\s*(\|\s*)*/g, ' | ')
    .replace(/^[\s|·•✶*~_-]+|[\s|·•✶*~_-]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * One raw row from scripts/artist-directory.sql -> one directory record, or
 * null when it doesn't belong on the site.
 */
export function normalizeArtist(row, { showWork = SHOW_WORK_ON_WEB } = {}) {
  const username = String(row?.username || '').trim().toLowerCase();
  if (!USERNAME.test(username) || EXCLUDED_USERNAMES.has(username)) return null;
  const city = titleCaseCity(row.city);
  if (!city) return null;
  const country = /^[A-Z]{2}$/.test(String(row.country || '').toUpperCase()) ? String(row.country).toUpperCase() : 'US';
  // A name or shop name that holds contact details is dropped, like a bio line.
  const rawDisplay = String(row.display_name || '').replace(/\s+/g, ' ').trim();
  const rawShop = String(row.shop_name || '').replace(/\s+/g, ' ').trim();
  const display = nameIsPrivate(rawDisplay) ? '' : rawDisplay;
  const shop = nameIsPrivate(rawShop) ? '' : rawShop;
  const styles = Array.isArray(row.specializations)
    ? [...new Set(row.specializations.map(s => String(s).trim()).filter(Boolean))]
    : [];
  const work = showWork && Array.isArray(row.work) ? row.work.map(publicImage).filter(Boolean).slice(0, MAX_WORK) : [];
  const record = {
    slug: slugForUsername(username),
    username,
    name: display || username,
    bio: publicBio(row.bio),
    avatar: publicImage(row.avatar),
    city,
    state: regionCode(row.state, country),
    stateName: regionName(row.state, country),
    country,
    shop: shop || null,
    styles,
    walkIns: Boolean(row.walk_ins_accepted),
    posts: Math.max(0, Number.parseInt(row.posts, 10) || 0),
    work,
  };
  if (Object.prototype.hasOwnProperty.call(CURATED_PAGES, username)) record.curatedSlug = CURATED_PAGES[username];
  return record;
}

/** The whole snapshot, as content/artists/directory.json holds it. */
export function buildDirectory(rows, { countedOn, showWork = SHOW_WORK_ON_WEB } = {}) {
  const artists = (Array.isArray(rows) ? rows : [])
    .map(r => normalizeArtist(r, { showWork }))
    .filter(Boolean);
  const seen = new Set();
  const unique = artists.filter(a => (seen.has(a.slug) ? false : (seen.add(a.slug), true)));
  unique.sort((a, b) => a.slug.localeCompare(b.slug));
  return {
    counted_on: countedOn,
    rule:
      'One page per artist whose verification passed, whose account is an artist account and can sign in, with a handle and a city. Test and demo accounts are left out. Fields are the public profile only.',
    artists: unique,
  };
}

/** Artists that get a page of their own here (not the ones with a hand-made page). */
export function pageArtists(directory) {
  return directory.artists.filter(a => !a.curatedSlug);
}

/**
 * Whether search engines should see an artist's page yet. A page with no bio
 * and no posts is only a name, a town and the page's own words, and a batch of
 * those can lower how search engines rate the whole site. Such a page stays
 * live and linked, but carries noindex and stays out of the sitemap; it turns
 * indexable by itself at the next snapshot once the artist adds a bio or a
 * post.
 */
export function isIndexable(a) {
  return Boolean(a.bio && a.bio.trim()) || a.posts > 0;
}

/** Artists whose page search engines may list: the sitemap's set. */
export function indexableArtists(directory) {
  return pageArtists(directory).filter(isIndexable);
}

export function findArtist(directory, slug) {
  return pageArtists(directory).find(a => a.slug === slug);
}

/** "Penn.ink.ton" for pages; "@timpenninkton" when the name is the handle. */
export function displayName(a) {
  // "Joey Garcia | Tattoo Artist Utah" -> "Joey Garcia": the tagline after a bar
  // repeats what the page already says.
  const plain = plainName(a.name).split(' | ')[0].trim();
  return plain && plain.toLowerCase() !== a.username ? plain : `@${a.username}`;
}

export function placeLine(a) {
  return `${a.city}, ${a.state}`;
}

/** Most posts first, then by handle: the order lists use. */
export function byActivity(a, b) {
  return b.posts - a.posts || a.username.localeCompare(b.username);
}

// ---------------------------------------------------------------------------
// Links to the city and style pages.

/** The city page (content/cities/cities.json) whose area holds this artist's town. */
export function cityFor(a, cities) {
  const town = a.city.toLowerCase();
  const alias = TOWN_ALIASES[town] || town;
  return cities.find(c => c.state === a.state && c.towns.some(t => t.name.toLowerCase() === alias)) || null;
}

/** Style pages (content/styles/styles.json) for the styles this artist tags. */
export function stylePagesFor(a, styles) {
  return styles.filter(s => a.styles.includes(s.name));
}

/** Everyone in a city page's area, busiest first. */
export function artistsInCity(directory, city) {
  return directory.artists.filter(a => cityFor(a, [city])).sort(byActivity);
}

/** Everyone who tags a style, busiest first. */
export function artistsWithStyle(directory, styleName) {
  return directory.artists.filter(a => a.styles.includes(styleName)).sort(byActivity);
}

/** Other artists to link from a page: same city area first, then the same state. */
export function nearbyArtists(directory, a, cities, max = 6) {
  const city = cityFor(a, cities);
  const others = directory.artists.filter(o => o.slug !== a.slug);
  const sameArea = city ? others.filter(o => cityFor(o, [city])) : others.filter(o => o.city === a.city && o.state === a.state);
  const sameState = others.filter(o => o.state === a.state && o.country === a.country && !sameArea.includes(o));
  return [...sameArea.sort(byActivity), ...sameState.sort(byActivity)].slice(0, max);
}

/** Groups for the index page: US states, then Canadian provinces, each A to Z. */
export function byRegion(directory) {
  const groups = new Map();
  for (const a of directory.artists) {
    const key = `${a.country}|${a.stateName}`;
    if (!groups.has(key)) groups.set(key, { country: a.country, region: a.stateName, code: a.state, artists: [] });
    groups.get(key).artists.push(a);
  }
  const order = { US: 0, CA: 1, MX: 2 };
  return [...groups.values()]
    .map(g => ({ ...g, artists: g.artists.sort((x, y) => x.city.localeCompare(y.city) || byActivity(x, y)) }))
    .sort((x, y) => (order[x.country] ?? 9) - (order[y.country] ?? 9) || x.region.localeCompare(y.region));
}

export function countryName(code) {
  return COUNTRY_NAMES[code] || code;
}

// ---------------------------------------------------------------------------
// Words and tags for search engines.

/** What visitors call the app's style tags in a sentence. */
const STYLE_WORDS = {
  'Black & Grey': 'black and grey',
  'Traditional (Old School)': 'traditional',
  'Irezumi (Japanese)': 'Japanese',
  'Neo-traditional': 'neo traditional',
  'Cover-ups': 'cover-ups',
  'Micro-realism': 'micro-realism',
  'Fine Line': 'fine line',
};

export function styleWords(style) {
  return STYLE_WORDS[style] ?? style.toLowerCase();
}

/** "black and grey, fine line and realism". */
export function styleList(a, max = 3) {
  const words = a.styles.slice(0, max).map(styleWords);
  if (words.length <= 1) return words.join('');
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`;
}

export function artistTitle(a) {
  const name = displayName(a);
  const who = name.startsWith('@') ? name : `${name} (@${a.username})`;
  return `${who}: Tattoo Artist in ${placeLine(a)} | Tatulogue`;
}

// Search results cut descriptions at about 160 characters.
export const MAX_DESCRIPTION = 159;

export function artistDescription(a) {
  const name = displayName(a);
  const at = a.shop ? ` at ${a.shop}` : '';
  const styles = styleList(a, 3);
  const work = a.posts > 0 ? `See ${a.posts === 1 ? 'their post' : `their ${a.posts} posts`}` : 'Follow them';
  const candidates = [
    `${name}, verified tattoo artist in ${placeLine(a)}${at}${styles ? `: ${styles}` : ''}. ${work} on Tatulogue, free on iPhone and Android.`,
    `${name}, verified tattoo artist in ${placeLine(a)}${at}${styles ? `: ${styles}` : ''}. ${work} on Tatulogue.`,
    `${name}, verified tattoo artist in ${placeLine(a)}${styles ? `: ${styles}` : ''}. ${work} on Tatulogue.`,
    `${name}, verified tattoo artist in ${placeLine(a)}. ${work} on Tatulogue.`,
    `Verified tattoo artist in ${placeLine(a)}. ${work} on Tatulogue.`,
  ];
  return candidates.find(d => d.length <= MAX_DESCRIPTION) ?? candidates[candidates.length - 1].slice(0, MAX_DESCRIPTION);
}

/**
 * schema.org ProfilePage with the artist as a Person: their name, handle,
 * photo, styles (knowsAbout), town and, when they name one, the shop they
 * work at. No street address, phone or email.
 */
export function artistSchema(a, description) {
  const place = {
    '@type': 'PostalAddress',
    addressLocality: a.city,
    addressRegion: a.state,
    addressCountry: a.country,
  };
  const person = {
    '@type': 'Person',
    '@id': `${artistUrl(a)}#artist`,
    name: displayName(a).replace(/^@/, ''),
    alternateName: `@${a.username}`,
    jobTitle: 'Tattoo artist',
    url: artistUrl(a),
    ...(a.avatar ? { image: a.avatar } : {}),
    ...(a.bio ? { description: a.bio.replace(/\n/g, ' ') } : {}),
    knowsAbout: a.styles,
    workLocation: { '@type': 'Place', address: place },
    ...(a.shop ? { worksFor: { '@type': 'TattooParlor', name: a.shop, address: place } } : {}),
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: artistUrl(a),
    name: artistTitle(a),
    description,
    mainEntity: person,
  };
}

export function artistBreadcrumbSchema(a, city) {
  const items = [
    { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Verified tattoo artists', item: DIRECTORY_URL },
  ];
  if (city) items.push({ '@type': 'ListItem', position: 3, name: `${city.city}, ${city.state}`, item: `${SITE_URL}/tattoo-artists/${city.slug}` });
  items.push({ '@type': 'ListItem', position: items.length + 1, name: displayName(a), item: artistUrl(a) });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items };
}
