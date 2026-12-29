// The artist directory (content/artists/directory.json) bound to the site's
// city and style pages. The rules live in lib/artistDirectory.js; this file
// only hands them the data, for the pages and the sitemap.

import raw from '@/content/artists/directory.json';
import { getCities, type CityRecord } from '@/lib/cities';
import { getStyles, type StyleRecord } from '@/lib/styles';
import { ARTISTS } from '@/lib/artists';
import {
  artistsInCity,
  artistsWithStyle,
  byRegion,
  cityFor,
  displayName,
  findArtist,
  indexableArtists,
  nearbyArtists,
  pageArtists,
  stylePagesFor,
  type Directory,
  type DirectoryArtist,
  type RegionGroup,
} from '@/lib/artistDirectory';

export * from '@/lib/artistDirectory';

const directory = raw as Directory;

export function getDirectory(): Directory {
  return directory;
}

/** Every artist with a page of their own at /artists/<slug>. */
export function getDirectoryArtists(): DirectoryArtist[] {
  return pageArtists(directory);
}

/** The artists whose page goes in the sitemap (see isIndexable). */
export function getIndexableDirectoryArtists(): DirectoryArtist[] {
  return indexableArtists(directory);
}

export function getDirectoryArtist(slug: string): DirectoryArtist | undefined {
  return findArtist(directory, slug);
}

export function directoryCountedOn(): string {
  return directory.counted_on;
}

export function artistCity(a: DirectoryArtist): CityRecord | null {
  return cityFor(a, getCities());
}

export function artistStylePages(a: DirectoryArtist): StyleRecord[] {
  return stylePagesFor(a, getStyles());
}

export function artistsNear(a: DirectoryArtist, max = 6): DirectoryArtist[] {
  return nearbyArtists(directory, a, getCities(), max);
}

export function cityDirectoryArtists(c: CityRecord): DirectoryArtist[] {
  return artistsInCity(directory, c);
}

export function styleDirectoryArtists(styleName: string): DirectoryArtist[] {
  return artistsWithStyle(directory, styleName);
}

export function directoryByRegion(): RegionGroup[] {
  return byRegion(directory);
}

/** The name a list shows: a hand-made page's own name, else the profile's. */
export function listName(a: DirectoryArtist): string {
  const curated = a.curatedSlug ? ARTISTS[a.curatedSlug] : undefined;
  return curated && curated.enabled !== false ? curated.name : displayName(a);
}

/** Shown in place of a profile picture when an artist has none. */
export function initials(name: string): string {
  const letters = name.replace(/^@/, '').match(/\p{L}|\p{N}/gu) || [];
  return letters.slice(0, 2).join('').toUpperCase();
}
