export declare const READ_ON: string;

export interface PainSource {
  name: string;
  title: string;
  kind: string;
  dated: string;
  scale: string;
  href: string;
}
export declare const SOURCES: Record<string, PainSource>;
export declare const RATING_SOURCES: string[];

export declare const VOTE_RULE: { middleFrom: number; higherFrom: number };
export declare const VOTES: { lower: 1; middle: 2; higher: 3 };

export interface PainLevel {
  median: number;
  /** 1 to 5, for "n out of 5". */
  n: number;
  id: string;
  label: string;
  /** A colour or a CSS gradient (lib/chartColours.js): draw it with paintStyle() or svgFill(). */
  paint: string;
}
export declare const LEVELS: PainLevel[];

export type ReasonId = 'bone' | 'nerves' | 'thin' | 'padding' | 'fewerNerves' | 'thick';
export declare const REASONS: Record<ReasonId, string>;

export interface PainRating {
  source: string;
  /** How the page prints it. */
  as: string;
  /** A page's own group, when it prints no number. */
  group?: 'lower' | 'middle' | 'higher';
  /** A number, or a range, out of 10. */
  score?: number | [number, number];
}

export type BodyView = 'front' | 'back';

export interface PainSpot {
  id: string;
  label: string;
  area: string;
  views: BodyView[];
  ratings: PainRating[];
  reasons: ReasonId[];
  why: string;
}
export declare const SPOTS: PainSpot[];
export declare const AREAS: string[];

export declare function getSpot(id: string): PainSpot | null;
export declare function vote(rating: PainRating): number;
export declare function median(nums: Array<number | null | undefined>): number | null;
export declare function levelOf(spot: PainSpot): PainLevel;
export declare function scoreSpread(spot: PainSpot): { low: number; high: number } | null;
export declare function disagree(spot: PainSpot): boolean;
export declare function rankedSpots(): PainSpot[];
export declare function unanimous(spot: PainSpot, group: 'lower' | 'middle' | 'higher'): boolean;

export interface FaqItem {
  q: string;
  a: string;
}
export declare function painFaq(): FaqItem[];
