export interface SignupSourceRow {
  week: string;
  src: string | null;
  platform: string | null;
  signups: number | string;
  also_counted?: number | string;
}

export type SourceKind = 'page' | 'invite' | 'answer' | 'other';

export interface PlatformColumn {
  key: string;
  label: string;
}

/** Sign-ups per platform column key, plus their total. */
export type PlatformCounts = Record<string, number> & { total: number };

export interface SourceRow {
  src: string;
  label: string;
  counts: PlatformCounts;
}

export interface SourceGroup {
  kind: SourceKind;
  title: string;
  totalLabel: string;
  note: string;
  sources: SourceRow[];
  subtotal: PlatformCounts;
}

export interface SignupSourceSummary {
  platforms: PlatformColumn[];
  groups: SourceGroup[];
  totals: PlatformCounts;
}

export const PLATFORMS: PlatformColumn[];
export const ANSWER_PREFIX: string;
export const SKIPPED: string;
export const INVITE_ANDROID: string;
export const ANSWER_LABELS: Record<string, string>;
export const GROUPS: { kind: SourceKind; title: string; totalLabel: string; note: string }[];
export function srcText(src: unknown): string;
export function sourceKind(src: string): SourceKind;
export function sourceLabel(src: string): string;
export function weekStart(weeksAgo: number, now?: Date): string;
export function summarizeSignupSources(rows: ReadonlyArray<SignupSourceRow>, since: string | null): SignupSourceSummary;
