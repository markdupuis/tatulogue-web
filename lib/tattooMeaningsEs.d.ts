export declare const MEANINGS_ES_PATH: string;
export declare const MEANINGS_ES_URL: string;
export declare const MEANINGS_EN_URL: string;
export declare const MEANINGS_ES_SRC: string;

export interface MeaningEsEntry {
  symbol: string;
  slug: string;
  en: string;
  src: string;
  meanings: string[];
  styles: string[];
}
export declare const MEANINGS_ES: MeaningEsEntry[];

export declare function meaningEsPath(entry: MeaningEsEntry): string;
export declare function meaningEsAppHref(entry: MeaningEsEntry): string;
export declare function postLanguages(
  slug: string,
): { 'en-US': string; 'es-MX': string; 'x-default': string } | undefined;
