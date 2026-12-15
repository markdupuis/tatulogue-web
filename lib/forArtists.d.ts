import type { ForArtistsCopy } from '../components/site/ForArtists';

export declare const SITE_URL: string;
export declare const EN_PATH: string;
export declare const ES_PATH: string;
export declare const EN: ForArtistsCopy & { title: string; ogTitle: string; description: string };
export declare const ES: ForArtistsCopy & { title: string; ogTitle: string; description: string; mexico: string };
export declare function linkParts(text: string): { text: string; href?: string }[];
export declare function appHref(copy: { lang: string; src: string }): string;
