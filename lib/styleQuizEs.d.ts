import type { QuizQuestion, ResultMeta } from './styleQuiz';

export declare const SITE_URL: string;
export declare const SHARE_CARD: { width: number; height: number };
export declare const QUIZ_ES_PATH: string;
export declare const QUIZ_ES_URL: string;
export declare const QUIZ_EN_PATH: string;
export declare const QUIZ_EN_URL: string;
export declare const QUIZ_ES_SRC: string;
export declare const APP_CC: string;
export declare const ES_SLUG: Record<string, string>;
export declare const EN_SLUG: Record<string, string>;

export interface QuizResultEs {
  /** The English result slug it pairs with. */
  en: string;
  /** The app's Spanish label for the style tag. */
  name: string;
  short: string;
  /** Follows "tatuador de" and "trabajo de". */
  inSentence: string;
  tagline: string;
  blurb: string;
  /** Follows "Te va si ". */
  suits: string;
  ask: string[];
}
export declare const RESULTS_ES: Record<string, QuizResultEs>;
export declare const RESULT_SLUGS_ES: string[];
export declare const QUESTIONS_ES: QuizQuestion[];

export declare function resultForEs(answers: string[]): string;
export declare function scoreAnswersEs(answers: string[]): Record<string, number>;
export declare function resultPathEs(slug: string): string;
export declare function resultUrlEs(slug: string): string;
export declare function enResultUrlFor(slugEs: string): string | null;
export declare function enResultPathFor(slugEs: string): string | null;
export declare function esResultUrlFor(slugEn: string): string | null;
export declare function esResultPathFor(slugEn: string): string | null;
export declare function shareImagePathEs(slug: string): string;
export declare const QUIZ_ES_SHARE_IMAGE: string;
export declare function resultSrcEs(slug: string): string;
export declare function appHrefEs(src: string): string;
export declare function resultMetaEs(slug: string): ResultMeta | null;
