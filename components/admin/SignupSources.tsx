'use client';

import { Fragment, useMemo, useState } from 'react';
import type { SignupSourceStat } from '../../lib/admin/types';
import { summarizeSignupSources, weekStart, type PlatformCounts } from '../../lib/admin/signupSources';
import RangeButtons, { type Range } from './RangeButtons';

// New accounts by where they came from, split by platform (web app, iPhone,
// Android), from the signup_source_counts view. Website pages, invite links
// and answers to "How did you hear about Tatulogue?" are kept in groups of
// their own; the grouping, names and sums are in lib/admin/signupSources.js.

const TH = 'px-2 py-3 font-medium sm:px-4';
const TD = 'px-2 py-2.5 sm:px-4';
const TD_NUM = `${TD} text-right tabular-nums`;

function Counts({ counts, keys, strong }: { counts: PlatformCounts; keys: string[]; strong?: boolean }) {
  return (
    <>
      {keys.map((key) => (
        <td key={key} className={`${TD_NUM} ${counts[key] ? 'text-white/80' : 'text-white/50'}`}>
          {counts[key]}
        </td>
      ))}
      <td className={`${TD_NUM} font-semibold text-white ${strong ? 'text-base' : ''}`}>{counts.total}</td>
    </>
  );
}

/** rows is null when the counts could not be read. */
export default function SignupSources({ rows }: { rows: SignupSourceStat[] | null }) {
  const [range, setRange] = useState<Range>('four_weeks');
  const since = range === 'week' ? weekStart(0) : range === 'four_weeks' ? weekStart(3) : null;
  const { platforms, groups, totals } = useMemo(() => summarizeSignupSources(rows ?? [], since), [rows, since]);
  const keys = platforms.map((p) => p.key);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-white/60">
          New accounts in the web app, the iPhone app and the Android app, by the link that brought them or, with no
          link, their answer to &ldquo;How did you hear about Tatulogue?&rdquo; Weeks start on Monday (UTC).
        </p>
        <RangeButtons label="Range for sign-ups by source" range={range} onChange={setRange} />
      </div>

      {rows === null ? (
        <p className="text-white/60">The sign-up counts could not be loaded just now. Reload the page to try again.</p>
      ) : groups.length === 0 ? (
        <p className="text-white/60">No sign-ups with a recorded source in this range yet.</p>
      ) : (
        <>
          <p className="mb-2 text-xs uppercase text-white/60">Sign-ups with a recorded source</p>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {platforms.map((p) => (
              <div key={p.key} className="rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3">
                <p className="text-xs uppercase text-white/60">{p.label}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{totals[p.key]}</p>
              </div>
            ))}
            <div className="rounded-xl border border-white/15 bg-[linear-gradient(135deg,#2B5876,#000000)] px-4 py-3">
              <p className="text-xs uppercase text-white/80">All platforms</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{totals.total}</p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/8">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.03] text-xs uppercase text-white/40">
                <tr>
                  <th className={TH}>Source</th>
                  {platforms.map((p) => (
                    <th key={p.key} className={`${TH} text-right`}>
                      {p.label}
                    </th>
                  ))}
                  <th className={`${TH} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((group) => (
                  <Fragment key={group.kind}>
                    <tr className="border-t border-white/15 bg-white/[0.03]">
                      <td colSpan={keys.length + 2} className="px-2 pb-2 pt-4 sm:px-4">
                        <p className="text-xs font-semibold uppercase text-white">{group.title}</p>
                        <p className="mt-0.5 text-xs text-white/60">{group.note}</p>
                      </td>
                    </tr>
                    {group.sources.map((s) => (
                      <tr key={s.src} className="border-t border-white/8">
                        <td
                          className={`${TD} ${group.kind === 'page' || group.kind === 'other' ? 'font-mono text-xs [overflow-wrap:anywhere]' : ''} text-white/80`}
                          title={s.src}
                        >
                          {s.label}
                        </td>
                        <Counts counts={s.counts} keys={keys} />
                      </tr>
                    ))}
                    {group.sources.length > 1 && (
                      <tr className="border-t border-white/8">
                        <td className={`${TD} text-xs uppercase text-white/50`}>{group.totalLabel}</td>
                        <Counts counts={group.subtotal} keys={keys} />
                      </tr>
                    )}
                  </Fragment>
                ))}
                <tr className="border-t border-white/15 bg-white/[0.03]">
                  <td className={`${TD} text-xs font-semibold uppercase text-white/60`}>All sign-ups with a source</td>
                  <Counts counts={totals} keys={keys} strong />
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="mt-3 text-xs text-white/60">
        iPhone sign-ups only show answers: the App Store passes on no link. Accounts that recorded nothing (no link,
        and never shown the question) are not counted here; those who skipped or closed the question are, under
        Skipped. Each account counts once, for the first source it recorded.
      </p>
    </div>
  );
}
