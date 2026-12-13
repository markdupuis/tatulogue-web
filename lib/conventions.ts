// 2027 tattoo conventions in the US, Canada and Mexico, for /tattoo-conventions-2027.
//
// content/conventions/conventions-2027.json is the researched list as it was
// handed over: every entry was read on the organiser's own page (source_url) on
// the date in source_read_on. Edit dates there, never here. This file only
// shapes the list for the page: it adds nothing that the JSON doesn't hold.
//
// - `notes` in the JSON are research notes, not page copy. The page shows the
//   short public note from PUBLIC_NOTES below (each one restates a note), and
//   a street address where the note gives one in place of a venue name.
// - An entry with dates_confirmed: false never shows a date. It shows
//   UNCONFIRMED_TIMING (again restating its note) and sits in that month.

import raw from '@/content/conventions/conventions-2027.json';

export interface ConventionRecord {
  name: string;
  city: string;
  region: string;
  country: 'US' | 'CA' | 'MX';
  venue: string;
  start_date: string;
  end_date: string;
  dates_confirmed: boolean;
  official_url: string;
  source_url: string;
  source_read_on: string;
  notes: string;
}

export interface Convention extends ConventionRecord {
  id: string;
  /** 1-12: the confirmed start month, or the usual month for unconfirmed shows. */
  month: number;
  /** Display date: "Jan 8–10", or for unconfirmed shows "Usually September". */
  when: string;
  /** Street address from the source when it names no venue. */
  address: string;
  publicNote: string;
  regionName: string;
  countryName: string;
  isVillainArts: boolean;
}

export const CONVENTION_YEAR = 2027;

export const COUNTRY_NAMES: Record<ConventionRecord['country'], string> = {
  US: 'United States',
  CA: 'Canada',
  MX: 'Mexico',
};

const US_STATES: Record<string, string> = {
  AL: 'Alabama', AZ: 'Arizona', CA: 'California', CO: 'Colorado', FL: 'Florida', GA: 'Georgia',
  IL: 'Illinois', IN: 'Indiana', LA: 'Louisiana', MA: 'Massachusetts', MD: 'Maryland', ME: 'Maine',
  MN: 'Minnesota', MO: 'Missouri', NC: 'North Carolina', NE: 'Nebraska', NJ: 'New Jersey',
  NV: 'Nevada', NY: 'New York', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  TN: 'Tennessee', TX: 'Texas', UT: 'Utah', WA: 'Washington', WI: 'Wisconsin',
};

/** For shows with no confirmed 2027 date: when they usually run, from the entry's notes. */
const UNCONFIRMED_TIMING: Record<string, { month: number; when: string }> = {
  'Art Tattoo Montréal': { month: 8, when: 'Usually late August' },
  'Québec Tattoo Show': { month: 8, when: 'Late August — the organiser’s site gives two different dates' },
  'Inked Circus Tattoo Expo, Oshawa': {
    month: 11,
    when: 'November — the organiser’s ticket card says Nov 18, but its tour list still says to be announced',
  },
  'Fresno Tattoo Expo': { month: 3, when: 'Usually early March' },
  'Golden State Tattoo Expo': { month: 9, when: 'Usually September' },
  'Longhorn State Tattoo Expo': { month: 10, when: 'Usually late October' },
  'Orlando Tattoo Show': { month: 9, when: 'Usually September' },
  'Seven Feathers Tattoo Expo': { month: 4, when: 'Usually April' },
  'Tattoo Fest Toledo': { month: 4, when: 'Usually late April' },
  'Villain Arts New Orleans': { month: 9, when: 'Usually September' },
};

/** Short notes worth showing a visitor; each restates the entry's research note. */
const PUBLIC_NOTES: Record<string, string> = {
  'Vancouver Tattoo & Arts Festival': 'First edition.',
  'Star of Texas Tattoo Art Revival':
    'The organiser’s schedule starts on Thursday, Jan 28; its home page banner says Jan 29–31.',
  'Philadelphia Tattoo Arts Festival (Villain Arts)': '29th annual edition.',
  'Villain Arts San Diego': 'Billed as San Diego; held in Del Mar.',
  'Pittsburgh Tattoo Expo':
    'Moving to a new venue, not named yet. A different show from the Villain Arts Pittsburgh stop in October.',
  'Expo Tatuaje Puebla': '21st edition.',
  'Tucson Tattoo Expo': '19th annual edition.',
  'Villain Arts Chicago': 'Billed as Chicago; held in Rosemont.',
  'Milwaukee Tattoo Festival': 'A different show from the Villain Arts Milwaukee stop in October.',
  'Space City Tattoo Expo': '10th annual edition.',
  'Tahoe Tattoo Show': '10th edition. Town and venue not named yet; the 2023 show was at Harrah’s Lake Tahoe.',
  'NY Empire State Tattoo Expo': 'Held in Westchester County, north of New York City.',
  'Villain Arts Cincinnati': 'The venue was formerly named Duke Energy Center.',
  'Victoria Tattoo and Art Show': 'First edition.',
  'Indy Tattoo Expo': 'A three-day show starting June 11. Held in Danville, west of Indianapolis.',
  'Inked Circus Tattoo Expo, Niagara Falls': 'Four days, Thursday to Sunday.',
  'Halifax Body Arts Convention': '4th annual edition.',
  Inkcarceration: 'A music and tattoo festival.',
  'Boston Tattoo Convention': 'Held in Wilmington, in greater Boston.',
  'Calgary Tattoo & Arts Festival': 'Fall edition.',
  'Ottawa-Gatineau Tattoo Expo': 'Across the river from Ottawa.',
};

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parts(iso: string): { m: number; d: number } {
  const [, m, d] = iso.split('-').map(Number);
  return { m, d };
}

function formatRange(start: string, end: string): string {
  const s = parts(start);
  if (!end) return `${MONTH_SHORT[s.m - 1]} ${s.d}`;
  const e = parts(end);
  if (s.m === e.m) return `${MONTH_SHORT[s.m - 1]} ${s.d}–${e.d}`;
  return `${MONTH_SHORT[s.m - 1]} ${s.d} – ${MONTH_SHORT[e.m - 1]} ${e.d}`;
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function addressFromNotes(notes: string): string {
  const match = notes.match(/street address \(([^)]+)\)/);
  return match ? match[1] : '';
}

function shape(record: ConventionRecord): Convention {
  const confirmed = record.dates_confirmed && Boolean(record.start_date);
  const timing = UNCONFIRMED_TIMING[record.name];
  if (!confirmed && !timing) {
    throw new Error(`conventions: "${record.name}" has no confirmed date and no usual month in UNCONFIRMED_TIMING`);
  }
  return {
    ...record,
    id: slugify(`${record.name} ${record.city}`),
    month: confirmed ? parts(record.start_date).m : timing.month,
    when: confirmed ? formatRange(record.start_date, record.end_date) : timing.when,
    address: record.venue ? '' : addressFromNotes(record.notes),
    publicNote: PUBLIC_NOTES[record.name] ?? '',
    regionName: record.country === 'US' ? US_STATES[record.region] ?? record.region : record.region,
    countryName: COUNTRY_NAMES[record.country],
    isVillainArts: record.name.includes('Villain Arts'),
    dates_confirmed: confirmed,
  };
}

const ALL: Convention[] = (raw as ConventionRecord[])
  .map(shape)
  .sort((a, b) => {
    if (a.month !== b.month) return a.month - b.month;
    // Within a month: dated shows first, by date, then unconfirmed ones.
    if (a.dates_confirmed !== b.dates_confirmed) return a.dates_confirmed ? -1 : 1;
    if (a.start_date !== b.start_date) return a.start_date < b.start_date ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

export function getConventions(): Convention[] {
  return ALL;
}

/** The newest date any entry was read on its source page (YYYY-MM-DD). */
export function lastCheckedIso(): string {
  return ALL.reduce((max, c) => (c.source_read_on > max ? c.source_read_on : max), '');
}

export function groupByMonth(list: Convention[]): { month: number; items: Convention[] }[] {
  const groups = new Map<number, Convention[]>();
  for (const c of list) groups.set(c.month, [...(groups.get(c.month) ?? []), c]);
  return Array.from(groups.entries())
    .sort(([a], [b]) => a - b)
    .map(([month, items]) => ({ month, items }));
}

export function groupByRegion(
  list: Convention[],
): { country: Convention['country']; countryName: string; regions: { name: string; id: string; items: Convention[] }[] }[] {
  const order: Convention['country'][] = ['US', 'CA', 'MX'];
  return order
    .map(country => {
      const inCountry = list.filter(c => c.country === country);
      const regions = new Map<string, Convention[]>();
      for (const c of inCountry) regions.set(c.regionName, [...(regions.get(c.regionName) ?? []), c]);
      return {
        country,
        countryName: COUNTRY_NAMES[country],
        regions: Array.from(regions.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, items]) => ({ name, id: `in-${slugify(name)}`, items })),
      };
    })
    .filter(group => group.regions.length > 0);
}

/**
 * schema.org Event objects, only for shows with confirmed dates and a named
 * venue: an unconfirmed date or an unnamed venue would be a guess.
 */
export function eventSchema(list: Convention[]): Record<string, unknown>[] {
  return list
    .filter(c => c.dates_confirmed && c.venue)
    .map(c => ({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: `${c.name} ${CONVENTION_YEAR}`,
      startDate: c.start_date,
      ...(c.end_date ? { endDate: c.end_date } : {}),
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: c.venue,
        address: {
          '@type': 'PostalAddress',
          addressLocality: c.city,
          addressRegion: c.region,
          addressCountry: c.country,
        },
      },
      url: c.official_url,
    }));
}
