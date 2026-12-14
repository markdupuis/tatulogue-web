'use client';

import { useMemo, useState } from 'react';
import type { WebSignupSourceStat } from '../../lib/admin/types';

// New accounts made in the web app (app.tatulogue.com), counted by the
// tatulogue.com page whose link brought them. Every link from the site into
// the web app carries src=<page>; the web app keeps it in the browser until
// the visitor has an account and records it once on the new account
// (signup_sources). Accounts made in the phone apps, or on the web without
// a tatulogue.com link, are not in this table.

type Range = 'week' | 'four_weeks' | 'all';

const RANGES: { key: Range; label: string }[] = [
  { key: 'week', label: 'This week' },
  { key: 'four_weeks', label: 'Last 4 weeks' },
  { key: 'all', label: 'All time' },
];

const TH = 'px-4 py-3 font-medium';
const TD_NUM = 'px-4 py-3 text-right tabular-nums';

/** Monday of the current week, as YYYY-MM-DD, matching Postgres date_trunc('week'). */
function weekStart(weeksAgo: number): string {
  const now = new Date();
  const day = (now.getUTCDay() + 6) % 7; // Monday = 0
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - day - 7 * weeksAgo));
  return monday.toISOString().slice(0, 10);
}

/** Sign-ups per src in the range, most first. */
export function signupsBySource(rows: WebSignupSourceStat[], since: string | null): { src: string; signups: number }[] {
  const bySrc = new Map<string, number>();
  for (const row of rows) {
    if (since && row.week < since) continue;
    bySrc.set(row.src, (bySrc.get(row.src) ?? 0) + row.signups);
  }
  return [...bySrc.entries()]
    .map(([src, signups]) => ({ src, signups }))
    .sort((a, b) => b.signups - a.signups || a.src.localeCompare(b.src));
}

export default function WebSignupSources({ rows }: { rows: WebSignupSourceStat[] }) {
  const [range, setRange] = useState<Range>('four_weeks');
  const since = range === 'week' ? weekStart(0) : range === 'four_weeks' ? weekStart(3) : null;
  const sources = useMemo(() => signupsBySource(rows, since), [rows, since]);
  const total = sources.reduce((n, s) => n + s.signups, 0);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/40">
          New web app accounts, by the tatulogue.com page whose link brought them. Weeks start on Monday (UTC).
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
        <p className="text-white/40">No web sign-ups from tatulogue.com links in this range yet.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/8">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase text-white/40">
              <tr>
                <th className={TH}>Page (src)</th>
                <th className={`${TH} text-right`}>Sign-ups</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.src} className="border-t border-white/8">
                  <td className="px-4 py-3 font-mono text-xs text-white/80">{s.src}</td>
                  <td className={`${TD_NUM} font-semibold text-white`}>{s.signups}</td>
                </tr>
              ))}
              <tr className="border-t border-white/15 bg-white/[0.03]">
                <td className="px-4 py-3 text-xs font-semibold uppercase text-white/50">All pages</td>
                <td className={`${TD_NUM} font-semibold text-white`}>{total}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
