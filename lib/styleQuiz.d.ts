export declare const SITE_URL: string;
export declare const QUIZ_PATH: string;
export declare const QUIZ_URL: string;
export declare const QUIZ_SRC: string;
export declare const SHARE_CARD: { width: number; height: number };

export interface QuizResult {
  /** The app's style tag, as content/styles/styles.json names it. */
  name: string;
  short: string;
  tagline: string;
  blurb: string;
}
export declare const RESULTS: Record<string, QuizResult>;
export declare const RESULT_SLUGS: string[];
export declare const TIE_ORDER: string[];

export interface QuizOption {
  id: string;
  label: string;
  points: Record<string, number>;
}
export interface QuizQuestion {
  id: string;
  q: string;
  options: QuizOption[];
}
export declare const QUESTIONS: QuizQuestion[];

export declare function scoreAnswers(answers: string[]): Record<string, number>;
export declare function resultFor(answers: string[]): string;
export declare function resultPath(slug: string): string;
export declare function resultUrl(slug: string): string;
export declare function shareImagePath(slug: string): string;
export declare const QUIZ_SHARE_IMAGE: string;
export declare function resultSrc(slug: string): string;

export interface ResultMeta {
  title: string;
  ogTitle: string;
  description: string;
  url: string;
  image: string;
  imageAlt: string;
}
export declare function resultMeta(slug: string): ResultMeta | null;
