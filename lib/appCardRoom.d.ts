export declare const APP_CARD_END: number;
export declare const APP_CARD_BOTTOM: number;
export declare const APP_CARD_HEIGHT: number;
export declare const BAND_SHARE: number;
export declare function isBand(width: number, viewportWidth: number): boolean;
export declare function everUnderCard(input: {
  docTop: number;
  docBottom: number;
  viewportHeight: number;
  pageHeight: number;
  shields?: [number, number][];
}): boolean;
export declare function pageContentRight(win: Window): number | null;
