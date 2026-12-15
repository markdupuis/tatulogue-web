export declare const SHOW_WORK_ON_WEB: boolean;
export declare const SITE_URL: string;
export declare const DIRECTORY_PATH: string;
export declare const DIRECTORY_URL: string;
export declare const MEDIA_ORIGIN: string;
export declare const SHARE_CARD: string;
export declare const MAX_WORK: number;
export declare const MAX_DESCRIPTION: number;
export declare const EXCLUDED_USERNAMES: Set<string>;
export declare const CURATED_PAGES: Record<string, string>;

export interface DirectoryArtist {
  slug: string;
  username: string;
  name: string;
  bio: string;
  avatar: string | null;
  city: string;
  state: string;
  stateName: string;
  country: string;
  shop: string | null;
  styles: string[];
  walkIns: boolean;
  posts: number;
  work: string[];
  /** Set when the artist has a hand-made page in lib/artists.ts. */
  curatedSlug?: string;
}

export interface Directory {
  counted_on: string;
  rule: string;
  artists: DirectoryArtist[];
}

/** The parts of a city page record these helpers read. */
export interface CityLike {
  slug: string;
  city: string;
  state: string;
  towns: { name: string }[];
}

/** The parts of a style page record these helpers read. */
export interface StyleLike {
  slug: string;
  name: string;
}

export interface RegionGroup {
  country: string;
  region: string;
  code: string;
  artists: DirectoryArtist[];
}

export declare function slugForUsername(username: string): string;
export declare function artistPath(a: DirectoryArtist): string;
export declare function artistUrl(a: DirectoryArtist): string;
export declare function artistSrc(a: DirectoryArtist): string;
export declare function titleCaseCity(value: string): string;
export declare function regionCode(state: string, country: string): string;
export declare function regionName(state: string, country: string): string;
export declare function lineIsPrivate(line: string): boolean;
export declare function nameIsPrivate(value: string): boolean;
export declare function publicBio(bio: string | null | undefined): string;
export declare function publicImage(value: unknown): string | null;
export declare function plainName(value: string): string;
export declare function normalizeArtist(row: unknown, options?: { showWork?: boolean }): DirectoryArtist | null;
export declare function buildDirectory(rows: unknown[], options?: { countedOn?: string; showWork?: boolean }): Directory;
export declare function pageArtists(directory: Directory): DirectoryArtist[];
export declare function isIndexable(a: DirectoryArtist): boolean;
export declare function indexableArtists(directory: Directory): DirectoryArtist[];
export declare function findArtist(directory: Directory, slug: string): DirectoryArtist | undefined;
export declare function displayName(a: DirectoryArtist): string;
export declare function placeLine(a: DirectoryArtist): string;
export declare function byActivity(a: DirectoryArtist, b: DirectoryArtist): number;
export declare function cityFor<C extends CityLike>(a: DirectoryArtist, cities: C[]): C | null;
export declare function stylePagesFor<S extends StyleLike>(a: DirectoryArtist, styles: S[]): S[];
export declare function artistsInCity(directory: Directory, city: CityLike): DirectoryArtist[];
export declare function artistsWithStyle(directory: Directory, styleName: string): DirectoryArtist[];
export declare function nearbyArtists(directory: Directory, a: DirectoryArtist, cities: CityLike[], max?: number): DirectoryArtist[];
export declare function byRegion(directory: Directory): RegionGroup[];
export declare function countryName(code: string): string;
export declare function styleWords(style: string): string;
export declare function styleList(a: DirectoryArtist, max?: number): string;
export declare function artistTitle(a: DirectoryArtist): string;
export declare function artistDescription(a: DirectoryArtist): string;
export declare function artistSchema(a: DirectoryArtist, description: string): Record<string, unknown>;
export declare function artistBreadcrumbSchema(a: DirectoryArtist, city: CityLike | null): Record<string, unknown>;
