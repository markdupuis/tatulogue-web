export declare const READ_ON: string;

export interface HealingSource {
  short: string;
  name: string;
  title: string;
  kind: string;
  dated: string;
  href: string;
}
export type SourceId =
  | 'cleveland'
  | 'clevelandInfection'
  | 'aadCare'
  | 'aadReactions'
  | 'fda'
  | 'mayo'
  | 'kidshealth'
  | 'nhs';
export declare const SOURCES: Record<SourceId, HealingSource>;

export interface SourcedLine {
  text: string;
  src: SourceId[];
}

export interface HealingStage {
  id: string;
  /** First day of the stage; day 0 is the day of the tattoo. */
  from: number;
  /** Last day of the stage, or null for the last, open-ended one. */
  to: number | null;
  label: string;
  name: string;
  summary: string;
  normal: SourcedLine[];
  todo: SourcedLine[];
  avoid: SourcedLine[];
}
export declare const STAGES: HealingStage[];

export interface HealingWarningGroup {
  lead: string;
  leadSrc: SourceId[];
  items: SourcedLine[];
}

export interface HealingWarning {
  level: 'now' | 'doctor' | 'check';
  title: string;
  lead: string;
  leadSrc: SourceId[];
  items: SourcedLine[];
  /** Further groups under the same heading, each with its own source. */
  more?: HealingWarningGroup[];
  note?: SourcedLine;
}
export declare const WARNINGS: HealingWarning[];
export declare function warningLines(): SourcedLine[];

export declare function daysSince(tattooDate: string, today: string): number | null;
export declare function localToday(now?: Date): string;
export declare function dateDaysBefore(today: string, days: number): string | null;
export declare function stageFor(day: number | null | undefined): HealingStage | null;
export declare function dayLabel(day: number): string;
export declare function citedSources(): SourceId[];

export interface FaqItem {
  q: string;
  a: string;
}
export declare function healingFaq(): FaqItem[];
