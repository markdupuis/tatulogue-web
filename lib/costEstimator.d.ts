export declare const READ_ON: string;
export declare const MX_READ_ON: string;

export interface CostSource {
  name: string;
  where: string;
  kind: string;
  dated: string;
  href: string;
  /** Set on sources read on another day than READ_ON (the Mexico ones). */
  readOn?: string;
}
export declare const SOURCES: Record<string, CostSource>;

export interface SizeQuote {
  source: string;
  as: string;
  low: number;
  high: number | null;
  plus?: boolean;
}
export interface SizeTier {
  id: string;
  label: string;
  inches: string;
  examples: string;
  quotes: SizeQuote[];
  time: { source: string; text: string }[];
}
export declare const SIZES: SizeTier[];

export declare const COLOUR: {
  quotes: { source: string; low: number; high: number; as: string }[];
  lowPct: number;
  highPct: number;
};
export declare const MINIMUMS: {
  standard: number;
  hard: number;
  quotes: { source: string; text: string }[];
};

export interface Placement {
  id: string;
  label: string;
  hard: boolean;
  note?: string;
}
export declare const PLACEMENTS: Placement[];
export declare const DETAILS: { id: string; label: string; hint: string; part: 'low' | 'all' | 'high' }[];
export declare const STYLES: { id: string; label: string; detail: string }[];
export declare const SHOP_RATES: { source: string; hourly: string; day: string }[];

/** One Cronoshare figure: without colour (`bw`), in colour, or with no colour split (`any`). */
export interface MexicoSize {
  as: string;
  bw?: [number, number];
  colour?: [number, number];
  any?: [number, number];
}
export interface MexicoFloor {
  as: string;
  min: number;
  text: string;
}
/** One Finan.mx row: a single range with no colour split; `plus` marks its open top ("$35,000+"). */
export interface MexicoGuideRow {
  as: string;
  any: [number, number];
  plus?: boolean;
}
/** A guide's figure as used for one estimate in Mexico. */
export interface MexicoQuote {
  source: string;
  as: string;
  low: number;
  high: number;
  ink: 'bw' | 'colour' | 'any';
  plus?: boolean;
}
export declare const MEXICO: {
  minimum: number;
  finan: Record<string, MexicoGuideRow>;
  sizes: Record<string, MexicoSize>;
  back: Record<string, MexicoSize>;
  floors: Record<string, MexicoFloor>;
  placements: { as: string; text: string }[];
  shop: { as: string; text: string }[];
};

export interface Range {
  low: number;
  high: number;
}
export interface Estimate {
  region: 'us' | 'mx';
  currency: 'USD' | 'MXN';
  size: SizeTier;
  placement: Placement;
  low: number;
  high: number;
  steps: { id: 'base' | 'detail' | 'colour' | 'minimum'; range: Range; floor?: number }[];
  floor?: number;
  colourApplied: boolean;
  colourMissing: boolean;
  colourOnly?: boolean;
  ink?: 'bw' | 'colour' | 'any';
  floorSource?: MexicoFloor | null;
  sourceTier?: string;
  mxTier?: MexicoSize;
  quotes?: MexicoQuote[];
  openEnded?: boolean;
}

export declare function mexicoTier(sizeId: string, placementId: string): MexicoSize;
export declare function median(values: Array<number | null>): number | null;
export declare function getSize(id: string): SizeTier | undefined;
export declare function typicalRange(size: SizeTier): Range;
export declare function fullSpread(size: SizeTier): Range & { openEnded: boolean };
export declare function estimate(input: {
  size: string;
  placement: string;
  detail?: string;
  colour?: boolean;
  region?: 'us' | 'mx';
}): Estimate;
export declare function money(n: number, currency?: string): string;
export declare function rangeText(low: number, high: number, currency?: string): string;
export declare function costFaq(): { q: string; a: string }[];

export declare function regionFromQuery(search: string | null | undefined): 'us' | 'mx' | null;
