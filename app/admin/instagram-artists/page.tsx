'use client';

// Instagram artists to invite (the outreach list), kept here instead of a
// spreadsheet. Admins and web admins only: the table's row security
// (supabase/migrations/20261215200000_instagram_artists.sql) shows nobody
// else a row. Rows are archived, never deleted.
//
// Brand (owner's rules, 15 Dec 2026): black and white, the orange-to-red
// gradient (#F48D17 to #F12711, black text on it) and the blue-to-black
// gradient (#2B5876 to #000000, white text on it). No flat red, violet or amber.

import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import AdminShell from '../../../components/admin/AdminShell';
import SortableHeader from '../../../components/admin/SortableHeader';
import { supabase } from '../../../lib/supabase';
import {
  PRIORITIES,
  archiveInstagramArtist,
  areasOf,
  createInstagramArtist,
  fetchInstagramArtists,
  filterInstagramArtists,
  isHttpsLink,
  isIsoDate,
  profileLink,
  restoreInstagramArtist,
  saveInlineEdit,
  summarize,
  toCsv,
  type InlineField,
  type InstagramArtist,
  type InstagramArtistFilters,
  type InstagramArtistForm,
} from '../../../lib/admin/instagramArtists';
import type { TableColumn } from '../../../lib/admin/table-controls';
import { useTableControls } from '../../../lib/admin/useTableControls';

const WARM = 'bg-[linear-gradient(135deg,#F48D17,#F12711)] text-black';
const COOL = 'bg-[linear-gradient(135deg,#2B5876,#000000)] text-white';
const FIELD =
  'w-full rounded-lg border border-white/15 bg-black px-2 py-1.5 text-sm text-white placeholder:text-white/30 focus:border-white/50 focus:outline-none';
const TH = 'px-3 py-3 font-semibold whitespace-nowrap';

const PRIORITY_BADGE: Record<string, string> = {
  A: WARM,
  B: COOL,
  C: 'border border-white/25 text-white/80',
};

const COLUMNS: TableColumn<InstagramArtist>[] = [
  { key: 'priority', label: 'Priority', kind: 'choice', getValue: (r) => r.priority },
  { key: 'handle', label: 'Instagram · name', kind: 'text', getValue: (r) => r.instagram_handle },
  { key: 'where', label: 'Where', kind: 'text', getValue: (r) => whereOf(r) },
  { key: 'styles', label: 'Styles', kind: 'text', getValue: (r) => r.main_styles },
  { key: 'followers', label: 'Followers', kind: 'text', getValue: (r) => r.follower_range },
  { key: 'picked', label: 'Picked', kind: 'choice', getValue: (r) => (r.picked ? 'yes' : 'no') },
  { key: 'sent', label: 'DM sent on', kind: 'date', getValue: (r) => r.dm_sent_on },
  { key: 'answer', label: 'Answer', kind: 'text', getValue: (r) => r.answer },
];

const DETAIL_FIELDS: Array<[keyof InstagramArtist, string]> = [
  ['area', 'Area'],
  ['shop', 'Shop'],
  ['why_they_fit', 'Why they fit'],
  ['dm_draft', 'DM draft'],
  ['what_was_confirmed', 'What was confirmed'],
  ['on_tatulogue_or_admin_portal', 'On Tatulogue or the admin portal'],
  ['source', 'Source'],
  ['instagram_link', 'Instagram link'],
];

const EMPTY_FORM: InstagramArtistForm = { priority: 'B', picked: false };

const ADD_FIELDS: Array<[keyof InstagramArtist, string, string]> = [
  ['name_shown', 'Name shown', ''],
  ['city', 'City', ''],
  ['state_region', 'State or region', 'UT, CDMX…'],
  ['country', 'Country', 'USA, Mexico…'],
  ['area', 'Area', ''],
  ['main_styles', 'Main styles', 'fine line; realism'],
  ['follower_range', 'Followers', '5k-10k, or unconfirmed'],
  ['shop', 'Shop', ''],
  ['dm_draft', 'DM draft', 'English, draft 1 or 2'],
  ['source', 'Source (where you found them)', 'https://…'],
  ['what_was_confirmed', 'What was confirmed', ''],
  ['on_tatulogue_or_admin_portal', 'On Tatulogue or the admin portal', 'No match (checked …)'],
];

type SaveState = { status: 'saving' | 'error'; message?: string };

function whereOf(r: InstagramArtist): string {
  return [r.city, r.state_region, r.country].filter(Boolean).join(', ');
}

function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function pill(active: boolean): string {
  return `rounded-full border px-3 py-1 text-xs transition-colors ${
    active ? `${COOL} border-white/30` : 'border-white/15 text-white/60 hover:border-white/40 hover:text-white'
  }`;
}

function Choice<V extends string>({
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

/** A text cell that saves when it loses focus or on Enter. */
function TextCell({
  value,
  placeholder,
  label,
  onSave,
}: {
  value: string | null;
  placeholder: string;
  label: string;
  onSave: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value ?? '');
  useEffect(() => setDraft(value ?? ''), [value]);
  const commit = () => {
    if (draft.trim() !== (value ?? '').trim()) onSave(draft);
  };
  return (
    <input
      type="text"
      value={draft}
      aria-label={label}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') setDraft(value ?? '');
      }}
      className={`${FIELD} min-w-[10rem]`}
    />
  );
}

/** The DM date: saves when it loses focus or on Enter, not on every keystroke. */
function DateCell({ value, label, onSave }: { value: string | null; label: string; onSave: (v: string | null) => void }) {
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

export default function InstagramArtistsPage() {
  const [rows, setRows] = useState<InstagramArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Required<InstagramArtistFilters>>({
    search: '',
    priority: 'all',
    area: 'all',
    picked: 'all',
    sent: 'all',
    archived: 'active',
  });
  const [saving, setSaving] = useState<Record<string, SaveState>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<InstagramArtistForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchInstagramArtists(supabase).then(({ rows: data, error }) => {
      if (!active) return;
      setRows(data);
      setLoadError(error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const areas = useMemo(() => areasOf(rows), [rows]);
  const stats = useMemo(() => summarize(rows), [rows]);
  const filtered = useMemo(() => filterInstagramArtists(rows, filters), [rows, filters]);
  const table = useTableControls(filtered, COLUMNS, { key: 'priority', direction: 'asc' });

  const setFilter = <K extends keyof InstagramArtistFilters>(key: K, value: Required<InstagramArtistFilters>[K]) =>
    setFilters((f) => ({ ...f, [key]: value }));

  // Saves in flight per row, and the newest save per row and field, so a late
  // answer never undoes a newer edit and a failure puts back only its field.
  const inFlight = useRef<Record<string, number>>({});
  const newest = useRef<Record<string, number>>({});

  function patchRow(id: string, patch: Partial<InstagramArtist>) {
    setRows((current) => current.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function runSave<K extends InlineField | 'archived_at'>(
    row: InstagramArtist,
    field: K,
    value: InstagramArtist[K],
    run: () => Promise<{ row: InstagramArtist | null; error: string | null }>
  ): Promise<boolean> {
    const { id } = row;
    const key = `${id}:${field}`;
    const mine = (newest.current[key] ?? 0) + 1;
    newest.current[key] = mine;
    inFlight.current[id] = (inFlight.current[id] ?? 0) + 1;
    const previous = row[field];
    patchRow(id, { [field]: value } as Partial<InstagramArtist>);
    setSaving((s) => ({ ...s, [id]: { status: 'saving' } }));
    const { row: saved, error } = await run();
    inFlight.current[id] -= 1;
    const stillNewest = newest.current[key] === mine;
    if (saved && stillNewest) patchRow(id, { [field]: saved[field], updated_at: saved.updated_at } as Partial<InstagramArtist>);
    if (!saved && stillNewest) patchRow(id, { [field]: previous } as Partial<InstagramArtist>);
    setSaving((s) => {
      const next = { ...s };
      if (!saved) next[id] = { status: 'error', message: error ?? 'Not saved.' };
      else if (inFlight.current[id] > 0) next[id] = { status: 'saving' };
      else delete next[id];
      return next;
    });
    return Boolean(saved);
  }

  function edit(row: InstagramArtist, field: InlineField, value: string | boolean | null) {
    runSave(row, field, value as InstagramArtist[typeof field], () => saveInlineEdit(supabase, row.id, field, value));
  }

  async function toggleArchive(row: InstagramArtist) {
    const archiving = !row.archived_at;
    const ok = await runSave(row, 'archived_at', archiving ? new Date().toISOString() : null, () =>
      archiving ? archiveInstagramArtist(supabase, row.id) : restoreInstagramArtist(supabase, row.id)
    );
    if (!ok) setNotice(null);
    else setNotice(archiving ? `@${row.instagram_handle} archived. Show Archived to bring it back.` : `@${row.instagram_handle} is back on the list.`);
  }

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormBusy(true);
    setFormError(null);
    const { row, error } = await createInstagramArtist(supabase, form);
    setFormBusy(false);
    if (!row) {
      setFormError(error);
      return;
    }
    setRows((current) => [...current, row]);
    setForm(EMPTY_FORM);
    setAdding(false);
    setNotice(`@${row.instagram_handle} added.`);
  }

  function handleExport() {
    // The BOM tells Excel the file is UTF-8, so names like Muciño read right.
    const blob = new Blob(['\uFEFF', toCsv(table.rows)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `instagram-artists-${todayIso()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const tiles = [
    { label: 'On the list', value: stats.total },
    { label: 'Priority A', value: stats.priorityA },
    { label: 'Picked', value: stats.picked },
    { label: 'DM sent', value: stats.sent },
    { label: 'Answered', value: stats.answered },
  ];

  return (
    <AdminShell active="instagram-artists" title="Instagram Artists">
      {loading ? (
        <p className="text-white/40">Loading…</p>
      ) : (
        <>
          <p className="mb-6 max-w-3xl text-sm text-white/50">
            Tattoo artists to invite from Instagram. Tick <strong className="text-white">Picked</strong> when you choose
            someone, set the date you sent the DM, and note their answer, so nobody gets a second message. Archive
            anyone who shouldn&apos;t be contacted; nothing is deleted.
          </p>

          {loadError && (
            <p role="alert" className="mb-6 rounded-xl border border-white/30 px-4 py-3 text-sm text-white">
              ⚠ {loadError}
            </p>
          )}

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {tiles.map((t) => (
              <div key={t.label} className="rounded-xl border border-white/8 bg-white/[0.03] p-4 text-center">
                <p className="text-2xl font-black text-white">{t.value}</p>
                <p className="mt-1 text-xs text-white/40">{t.label}</p>
              </div>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
              placeholder="Search handle, name, city, shop, styles, notes…"
              aria-label="Search"
              className="w-full max-w-sm rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-white/40 focus:outline-none"
            />
            <label className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/40">
              Area
              <select
                value={filters.area}
                onChange={(e) => setFilter('area', e.target.value)}
                className="rounded-lg border border-white/15 bg-black px-2 py-1.5 text-sm normal-case tracking-normal text-white"
              >
                <option value="all">All areas</option>
                {areas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setAdding((v) => !v);
                  setFormError(null);
                }}
                className={`rounded-xl px-4 py-2 text-sm font-semibold ${WARM}`}
                aria-expanded={adding}
              >
                {adding ? 'Close' : '+ Add artist'}
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={table.rows.length === 0}
                className="rounded-xl border border-white/20 px-4 py-2 text-sm text-white hover:border-white/50 disabled:opacity-40"
              >
                Export CSV
              </button>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap gap-x-6 gap-y-3">
            <Choice
              label="Priority"
              value={filters.priority}
              options={[['all', 'All'], ...PRIORITIES.map((p) => [p, p] as [typeof p, string])]}
              onChange={(v) => setFilter('priority', v)}
            />
            <Choice
              label="Picked"
              value={filters.picked}
              options={[['all', 'All'], ['yes', 'Picked'], ['no', 'Not picked']]}
              onChange={(v) => setFilter('picked', v)}
            />
            <Choice
              label="DM"
              value={filters.sent}
              options={[['all', 'All'], ['yes', 'Sent'], ['no', 'Not sent']]}
              onChange={(v) => setFilter('sent', v)}
            />
            <Choice
              label="Show"
              value={filters.archived}
              options={[['active', 'On the list'], ['archived', `Archived (${stats.archived})`], ['all', 'Both']]}
              onChange={(v) => setFilter('archived', v)}
            />
          </div>

          {notice && (
            <p className="mb-4 text-sm text-white/70" role="status">
              {notice}
            </p>
          )}

          {adding && (
            <form onSubmit={handleAdd} className="mb-8 rounded-xl border border-white/10 bg-white/[0.02] p-5">
              <h2 className="mb-4 text-sm font-semibold text-white">Add an artist</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="text-xs text-white/50">
                  Instagram handle *
                  <input
                    required
                    value={String(form.instagram_handle ?? '')}
                    onChange={(e) => setForm((f) => ({ ...f, instagram_handle: e.target.value }))}
                    placeholder="@handle or profile link"
                    className={`${FIELD} mt-1`}
                  />
                </label>
                <label className="text-xs text-white/50">
                  Priority
                  <select
                    value={String(form.priority ?? 'B')}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                    className={`${FIELD} mt-1`}
                  >
                    <option value="A">A: handle, city and followers confirmed</option>
                    <option value="B">B: handle and city seen</option>
                    <option value="C">C: check they still tattoo</option>
                  </select>
                </label>
                {ADD_FIELDS.map(([key, label, placeholder]) => (
                  <label key={key} className="text-xs text-white/50">
                    {label}
                    <input
                      value={String(form[key] ?? '')}
                      onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                      placeholder={placeholder}
                      list={key === 'area' ? 'instagram-artist-areas' : undefined}
                      className={`${FIELD} mt-1`}
                    />
                  </label>
                ))}
                <label className="text-xs text-white/50 sm:col-span-2">
                  Why they fit
                  <input
                    value={String(form.why_they_fit ?? '')}
                    onChange={(e) => setForm((f) => ({ ...f, why_they_fit: e.target.value }))}
                    className={`${FIELD} mt-1`}
                  />
                </label>
                <label className="text-xs text-white/50 sm:col-span-2">
                  Notes
                  <input
                    value={String(form.notes ?? '')}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    className={`${FIELD} mt-1`}
                  />
                </label>
              </div>
              <datalist id="instagram-artist-areas">
                {areas.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
              {formError && (
                <p role="alert" className="mt-4 text-sm text-white">
                  ⚠ {formError}
                </p>
              )}
              <button
                type="submit"
                disabled={formBusy}
                className={`mt-4 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60 ${WARM}`}
              >
                {formBusy ? 'Adding…' : 'Add to the list'}
              </button>
            </form>
          )}

          {table.rows.length === 0 ? (
            <p className="py-20 text-center text-sm text-white/40">
              {rows.length === 0 ? 'No artists on the list yet.' : 'No artists match these filters.'}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/8">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/8 text-xs uppercase tracking-wider text-white/40">
                    {COLUMNS.map((c) => (
                      <SortableHeader key={c.key} columnKey={c.key} sort={table.sort} onSort={table.toggleSort} className={TH}>
                        {c.label}
                      </SortableHeader>
                    ))}
                    <th className={TH}>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((r) => {
                    const state = saving[r.id];
                    const isOpen = Boolean(open[r.id]);
                    return (
                      <Fragment key={r.id}>
                        <tr className={`border-b border-white/5 align-top hover:bg-white/[0.02] ${r.archived_at ? 'opacity-50' : ''}`}>
                          <td className="px-3 py-3">
                            <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${PRIORITY_BADGE[r.priority] ?? ''}`}>
                              {r.priority}
                            </span>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <a
                              href={profileLink(r)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-white underline-offset-2 hover:underline"
                            >
                              @{r.instagram_handle}
                            </a>
                            {r.name_shown && <div className="mt-0.5 text-xs text-white/50">{r.name_shown}</div>}
                            <div className="-ml-2 mt-1 flex items-center">
                              <button
                                type="button"
                                onClick={() => setOpen((o) => ({ ...o, [r.id]: !isOpen }))}
                                aria-expanded={isOpen}
                                className="rounded-lg px-2 py-1 text-xs text-white/50 hover:bg-white/[0.06] hover:text-white"
                              >
                                {isOpen ? 'Less' : 'More'}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleArchive(r)}
                                className="rounded-lg px-2 py-1 text-xs text-white/50 hover:bg-white/[0.06] hover:text-white"
                              >
                                {r.archived_at ? 'Restore' : 'Archive'}
                              </button>
                            </div>
                            {state?.status === 'saving' && <div className="text-xs text-white/40">Saving…</div>}
                            {state?.status === 'error' && (
                              <div role="alert" className="text-xs text-white">
                                ⚠ {state.message}
                              </div>
                            )}
                          </td>
                          <td className="max-w-[12rem] px-3 py-3 text-white/60">{whereOf(r) || '—'}</td>
                          <td className="max-w-[12rem] px-3 py-3 text-white/60">{r.main_styles || '—'}</td>
                          <td className="px-3 py-3 whitespace-nowrap text-white/60">{r.follower_range || '—'}</td>
                          <td className="px-3 py-3">
                            <input
                              type="checkbox"
                              checked={r.picked}
                              onChange={(e) => edit(r, 'picked', e.target.checked)}
                              aria-label={`Picked @${r.instagram_handle}`}
                              className="h-4 w-4 accent-white"
                            />
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-1.5">
                              <DateCell
                                value={r.dm_sent_on}
                                label={`DM sent on, @${r.instagram_handle}`}
                                onSave={(v) => edit(r, 'dm_sent_on', v)}
                              />
                              {!r.dm_sent_on && (
                                <button
                                  type="button"
                                  onClick={() => edit(r, 'dm_sent_on', todayIso())}
                                  className="rounded-lg border border-white/20 px-2 py-1 text-xs text-white/70 hover:border-white/50 hover:text-white"
                                >
                                  Today
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <TextCell
                              value={r.answer}
                              label={`Answer, @${r.instagram_handle}`}
                              placeholder="Their answer"
                              onSave={(v) => edit(r, 'answer', v)}
                            />
                          </td>
                          <td className="px-3 py-3">
                            <TextCell
                              value={r.notes}
                              label={`Notes, @${r.instagram_handle}`}
                              placeholder="Notes"
                              onSave={(v) => edit(r, 'notes', v)}
                            />
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="border-b border-white/5 bg-white/[0.02]">
                            <td />
                            <td colSpan={COLUMNS.length} className="px-3 py-4">
                              <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                                {DETAIL_FIELDS.map(([key, label]) => {
                                  const value = r[key] as string | null;
                                  const isLink = isHttpsLink(value);
                                  return (
                                    <div key={key}>
                                      <dt className="text-xs uppercase tracking-wider text-white/40">{label}</dt>
                                      <dd className="mt-0.5 break-words text-white/80">
                                        {isLink ? (
                                          <a href={value ?? undefined} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
                                            {value}
                                          </a>
                                        ) : (
                                          value || '—'
                                        )}
                                      </dd>
                                    </div>
                                  );
                                })}
                                <div>
                                  <dt className="text-xs uppercase tracking-wider text-white/40">Added · last changed</dt>
                                  <dd className="mt-0.5 text-white/60">
                                    {new Date(r.created_at).toLocaleDateString()} · {new Date(r.updated_at).toLocaleString()}
                                  </dd>
                                </div>
                              </dl>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-10 text-center text-xs text-white/20">
            {table.rows.length} of {rows.length} artists
          </p>
        </>
      )}
    </AdminShell>
  );
}
