import type { FaqItem, HealingStage, SourcedLine as EnSourcedLine } from './healingTimeline';

export { daysSince, localToday, dateDaysBefore } from './healingTimeline';
export type { FaqItem } from './healingTimeline';

export declare const READ_ON: string;
export declare const EMERGENCY_NUMBER: '911';

export interface FuenteEs {
  short: string;
  name: string;
  title: string;
  kind: string;
  dated: string;
  href: string;
  /** The page's own language: "en" pages are marked "en inglés". */
  lang: 'es' | 'en';
  /** Read from a stored copy, not live on READ_ON: how a sentence names it, and the copy's date. */
  storedCopy?: { label: string; date: string };
}
export type SourceIdEs =
  | 'cleveland'
  | 'clevelandInfection'
  | 'aadCare'
  | 'aadReactions'
  | 'fda'
  | 'mayo'
  | 'kidshealth'
  | 'nhs'
  | 'cevece'
  | 'gob911';
export declare const SOURCES: Record<SourceIdEs, FuenteEs>;

export interface SourcedLineEs extends Omit<EnSourcedLine, 'src'> {
  src: SourceIdEs[];
}

export interface StageEs extends Omit<HealingStage, 'normal' | 'todo' | 'avoid'> {
  normal: SourcedLineEs[];
  todo: SourcedLineEs[];
  avoid: SourcedLineEs[];
}
export declare const STAGES: StageEs[];

export interface WarningGroupEs {
  lead: string;
  leadSrc: SourceIdEs[];
  /** A line for Mexico with a source of its own, shown under the lead. */
  local?: SourcedLineEs;
  items: SourcedLineEs[];
}

export interface WarningEs {
  level: 'now' | 'doctor' | 'check';
  title: string;
  lead: string;
  leadSrc: SourceIdEs[];
  items: SourcedLineEs[];
  more?: WarningGroupEs[];
  note?: SourcedLineEs;
}
export declare const WARNINGS: WarningEs[];
export declare function warningLines(): SourcedLineEs[];
export declare function stageFor(day: number | null | undefined): StageEs | null;
export declare function dayLabel(day: number): string;
export declare function citedSources(): SourceIdEs[];
export declare function healingFaq(): FaqItem[];
export declare function storedCopySources(): SourceIdEs[];
export declare function storedCopyPhrase(): string;
