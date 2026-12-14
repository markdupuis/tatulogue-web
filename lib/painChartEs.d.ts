import type { FaqItem, PainLevel, PainRating, PainSource, PainSpot, ReasonId } from './painChart';

export {
  READ_ON,
  RATING_SOURCES,
  VOTE_RULE,
  VOTES,
  vote,
  median,
  scoreSpread,
  disagree,
  unanimous,
} from './painChart';

export interface PainSourceEs extends PainSource {
  /** The page's own language: all of them are in English. */
  lang: string;
}
export declare const SOURCES: Record<string, PainSourceEs>;
export declare const LEVELS: PainLevel[];
export declare const VOTE_WORDS: Record<number, string>;
export declare const REASONS: Record<ReasonId, string>;
export declare const AREAS: string[];

export interface PainSpotEs extends PainSpot {
  /** With its article, for sentences: "las costillas". */
  the: string;
  /** Where, after a verb: "en las costillas". */
  en: string;
}
export declare const SPOTS: PainSpotEs[];

export declare function ratingAs(rating: PainRating): string;
export declare function getSpot(id: string): PainSpotEs | null;
export declare function levelOf(spot: PainSpot): PainLevel;
export declare function rankedSpots(): PainSpotEs[];
export declare function readOnWords(): string;
export declare function listWords(items: string[]): string;
export declare function painFaq(): FaqItem[];
