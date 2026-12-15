'use client';

import { useMemo, useState } from 'react';
import type { AppLinkVisitStat } from '../../lib/admin/types';
import { filterNote, sweepsLeftOut } from '../../lib/admin/appLinkSweepNote';

// Visits to tatulogue.com/app?src=… and tatulogue.com/get/<code>, counted by
// the Cloudflare Worker before it sends the phone to its store. One row per
// source (the QR code, merch item or page link), split by device type.
// Bots and crawler sweeps (one machine opening many pages' app buttons within
// minutes) are left out; the sweeps are counted in a line under the table. If
// the page had to fall back to the older view, sweeps are included and the
// note says so (lib/admin/appLinkSweepNote.js).
// Once the store column exists (20261214210000_app_link_visit_store.sql), two
// more columns show how many of the visits were sent to the App Store and to
// Google Play; on a computer, an App Store badge tap counts there, while a
// plain app button click ends on the QR page and counts in neither.

type Range = 'week' | 'four_weeks' | 'all';

const RANGES: { key: Range; label: string }[] = [
  { key: 'week', label: 'This week' },
  { key: 'four_weeks', label: 'Last 4 weeks' },
  { key: 'all', label: 'All time' },
];

const TH = 'px-4 py-3 font-medium';
const TD_NUM = 'px-4 py-3 text-right tabular-nums';

interface SourceRow {
  key: string;
  label: string;
  ios: number;
  android: number;
  desktop: number;
  qr: number;
  total: number;
  appStore: number;
  play: number;
}

/** Monday of the current week, as YYYY-MM-DD, matching Postgres date_trunc('week'). */
function weekStart(weeksAgo: number): string {
  const now = new Date();
  const day = (now.getUTCDay() + 6) % 7; // Monday = 0
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - day - 7 * weeksAgo));
  return monday.toISOString().slice(0, 10);
}

export function sourceLabel(row: Pick<AppLinkVisitStat, 'link' | 'code' | 'src'>): string {
  if (row.link === 'get') {
    return row.src && row.src !== 'direct' ? `/get/${row.code}?src=${row.src}` : `/get/${row.code}`;
  }
  return row.src === 'direct' ? '/app' : `/app?src=${row.src}`;
}

export function summarize(rows: AppLinkVisitStat[], since: string | null): SourceRow[] {
  const bySource = new Map<string, SourceRow>();
  for (const row of rows) {
    if (since && row.week < since) continue;
    if (row.visits === 0) continue; // this source only had sweeps
    const label = sourceLabel(row);
    const entry =
      bySource.get(label) ?? { key: label, label, ios: 0, android: 0, desktop: 0, qr: 0, total: 0, appStore: 0, play: 0 };
    entry[row.platform] += row.visits;
    entry.qr += row.qr_page_scans;
    entry.total += row.visits;
    entry.appStore += row.to_app_store ?? 0;
    entry.play += row.to_google_play ?? 0;
    bySource.set(label, entry);
  }
  return [...bySource.values()].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
}

export default function AppLinkVisits({ rows }: { rows: AppLinkVisitStat[] }) {
  const [range, setRange] = useState<Range>('four_weeks');

  const since = range === 'week' ? weekStart(0) : range === 'four_weeks' ? weekStart(3) : null;
  const sources = useMemo(() => summarize(rows, since), [rows, since]);
  const sweeps = useMemo(
    () => rows.reduce((n, row) => (since && row.week < since ? n : n + (row.sweep_visits ?? 0)), 0),
    [rows, since],
  );

  const leftOut = sweepsLeftOut(rows);
  // The view has the store counts once the store migration is applied.
  const hasStore = rows.some((row) => row.to_app_store !== undefined);

  const totals = sources.reduce(
    (t, s) => ({
      ios: t.ios + s.ios,
      android: t.android + s.android,
      desktop: t.desktop + s.desktop,
      qr: t.qr + s.qr,
      total: t.total + s.total,
      appStore: t.appStore + s.appStore,
      play: t.play + s.play,
    }),
    { ios: 0, android: 0, desktop: 0, qr: 0, total: 0, appStore: 0, play: 0 },
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/40">
          Visits to the app links before they go to the App Store or Google Play. Weeks start on Monday (UTC). {filterNote(leftOut)}
        </p>
        <div className="flex gap-1 rounded-lg border border-white/8 bg-white/[0.02] p-1">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRange(r.key)}
              className={`rounded-md px-3 py-1 text-xs font-medium ${
                range === r.key ? 'bg-violet-600 text-white' : 'text-white/50 hover:text-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {sources.length === 0 ? (
        <p className="text-white/40">No app link visits in this range yet.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/8">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase text-white/40">
              <tr>
                <th className={TH}>Source</th>
                <th className={`${TH} text-right`}>iPhone</th>
                <th className={`${TH} text-right`}>Android</th>
                <th className={`${TH} text-right`}>Computer</th>
                <th className={`${TH} text-right`}>Total</th>
                <th className={`${TH} text-right`} title="Phone visits that came from scanning the QR code on our own computer page">
                  From our QR page
                </th>
                {hasStore && (
                  <>
                    <th className={`${TH} text-right`} title="Visits sent straight to the App Store: iPhones, and App Store badge taps on any device. Visits before the store was recorded count in neither store column.">
                      To App Store
                    </th>
                    <th className={`${TH} text-right`} title="Visits sent straight to Google Play: Android phones, and Google Play links with store=android on any device.">
                      To Google Play
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.key} className="border-t border-white/8">
                  <td className="px-4 py-3 font-mono text-xs text-white/80">{s.label}</td>
                  <td className={`${TD_NUM} text-white/80`}>{s.ios}</td>
                  <td className={`${TD_NUM} text-white/80`}>{s.android}</td>
                  <td className={`${TD_NUM} text-white/80`}>{s.desktop}</td>
                  <td className={`${TD_NUM} font-semibold text-white`}>{s.total}</td>
                  <td className={`${TD_NUM} text-white/40`}>{s.qr}</td>
                  {hasStore && (
                    <>
                      <td className={`${TD_NUM} text-white/80`}>{s.appStore}</td>
                      <td className={`${TD_NUM} text-white/80`}>{s.play}</td>
                    </>
                  )}
                </tr>
              ))}
              <tr className="border-t border-white/15 bg-white/[0.03]">
                <td className="px-4 py-3 text-xs font-semibold uppercase text-white/50">All sources</td>
                <td className={`${TD_NUM} text-white`}>{totals.ios}</td>
                <td className={`${TD_NUM} text-white`}>{totals.android}</td>
                <td className={`${TD_NUM} text-white`}>{totals.desktop}</td>
                <td className={`${TD_NUM} font-semibold text-white`}>{totals.total}</td>
                <td className={`${TD_NUM} text-white/40`}>{totals.qr}</td>
                {hasStore && (
                  <>
                    <td className={`${TD_NUM} text-white`}>{totals.appStore}</td>
                    <td className={`${TD_NUM} text-white`}>{totals.play}</td>
                  </>
                )}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {sweeps > 0 && (
        <p className="mt-3 text-xs text-white/40">
          {sweeps} more {sweeps === 1 ? 'visit' : 'visits'} in this range came from crawler sweeps: computer visits that hit 3 or more
          different pages&apos; app buttons within 3 minutes. They are kept in the log but not counted above.
        </p>
      )}
    </div>
  );
}
