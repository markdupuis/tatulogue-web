export declare const MEANINGS_PATH: string;
export declare const MEANINGS_URL: string;
export declare const MEANINGS_SRC: string;

export interface MeaningEntry {
  symbol: string;
  slug: string;
  meanings: string[];
  styles: string[];
}
export declare const MEANINGS: MeaningEntry[];

export declare function meaningPath(entry: MeaningEntry): string;
export declare function meaningSrc(entry: MeaningEntry): string;
