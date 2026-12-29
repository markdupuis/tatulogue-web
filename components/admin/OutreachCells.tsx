'use client';

// The controls the outreach lists share (Instagram Artists and Alt Influencers):
// filter pills, and the cells that save in place.

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { isIsoDate } from '../../lib/admin/instagramArtists';

export const SOLID = 'bg-violet-600 text-white';
export const TINT = 'bg-violet-600/20 text-violet-200';
export const FIELD =
  'w-full rounded-lg border border-white/15 bg-black px-2 py-1.5 text-sm text-white placeholder:text-white/30 focus:border-violet-400 focus:outline-none';
export const TH = 'px-3 py-3 font-semibold whitespace-nowrap';

export const PRIORITY_BADGE: Record<string, string> = {
  A: SOLID,
  B: TINT,
  C: 'border border-white/25 text-white/80',
};

export type SaveState = { status: 'saving' | 'error'; message?: string };

export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function pill(active: boolean): string {
  return `rounded-full border px-3 py-1 text-xs transition-colors ${
    active ? `${TINT} border-violet-400` : 'border-white/15 text-white/60 hover:border-white/40 hover:text-white'
  }`;
}

export function Choice<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: Array<[V, string]>;
  onChange: (v: V) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={label}>
      <span className="mr-1 text-xs uppercase tracking-wider text-white/40">{label}</span>
      {options.map(([v, text]) => (
        <button key={v} type="button" onClick={() => onChange(v)} className={pill(value === v)} aria-pressed={value === v}>
          {text}
        </button>
      ))}
    </div>
  );
}

/**
 * What a click on a row does to its open state: a click on the row opens or
 * closes it, a click into a text box only opens it (so it never shuts while
 * someone types), and the row's links, buttons, checkbox and date keep their
 * own jobs. Selecting text to copy changes nothing.
 */
export function openAfterRowClick(e: MouseEvent<HTMLElement>, isOpen: boolean): boolean {
  const target = e.target as HTMLElement;
  if (target.closest('textarea')) return true;
  if (target.closest('a, button, input, select, label')) return isOpen;
  if (window.getSelection()?.toString()) return isOpen;
  return !isOpen;
}

/**
 * A text cell that saves when it loses focus or on Enter (Shift+Enter starts a
 * new line). One line tall until its row is open, then as tall as its text. It never gets
 * wider, which would push Notes off the side of the screen.
 */
export function TextCell({
  value,
  placeholder,
  label,
  expanded,
  onSave,
}: {
  value: string | null;
  placeholder: string;
  label: string;
  expanded: boolean;
  onSave: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value ?? '');
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setDraft(value ?? ''), [value]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = '';
    if (expanded) el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    else el.scrollTop = 0;
  }, [draft, expanded]);
  const commit = () => {
    if (draft.trim() !== (value ?? '').trim()) onSave(draft);
  };
  return (
    <textarea
      ref={box}
      rows={1}
      value={draft}
      aria-label={label}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
          e.preventDefault();
          e.currentTarget.blur();
        }
        if (e.key === 'Escape') setDraft(value ?? '');
      }}
      className={`${FIELD} block min-w-[10rem] resize-none ${
        expanded ? 'overflow-y-auto break-words' : 'overflow-hidden whitespace-pre'
      }`}
    />
  );
}

/** The DM date: saves when it loses focus or on Enter, not on every keystroke. */
export function DateCell({ value, label, onSave }: { value: string | null; label: string; onSave: (v: string | null) => void }) {
  const [draft, setDraft] = useState(value ?? '');
  useEffect(() => setDraft(value ?? ''), [value]);
  const commit = () => {
    if (draft === (value ?? '')) return;
    if (draft === '' || isIsoDate(draft)) onSave(draft || null);
    else setDraft(value ?? '');
  };
  return (
    <input
      type="date"
      value={draft}
      aria-label={label}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') setDraft(value ?? '');
      }}
      className={`${FIELD} w-[9.5rem] [color-scheme:dark]`}
    />
  );
}
