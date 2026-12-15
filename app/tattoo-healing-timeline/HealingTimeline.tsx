'use client';

// The interactive part of /tattoo-healing-timeline: pick the day you got
// tattooed (or type how many days ago), and see the stage you are in, what is
// normal, what to do and what to avoid, with the emergency and infection
// signs on the same card. Every line and the stage rules live in
// lib/healingTimeline.js; this file only picks and draws.

import { useEffect, useState } from 'react';
import { STAGES, WARNINGS, dateDaysBefore, dayLabel, daysSince, localToday, stageFor } from '@/lib/healingTimeline';
import SourcedList, { STAGE_COLOURS, SourceLinks } from './SourcedList';
import { BRAND, MARKERS, WARM_TINT, isGradient, paintStyle, solidOf } from '@/lib/chartColours';

const QUICK: { label: string; days: number }[] = [
  { label: 'Today', days: 0 },
  { label: '3 days ago', days: 3 },
  { label: '1 week ago', days: 7 },
  { label: '2 weeks ago', days: 14 },
  { label: '1 month ago', days: 30 },
  { label: '2 months ago', days: 60 },
];

const MAX_DAYS = 3650;

const FIELD =
  'w-full rounded-xl border border-white/15 bg-[#07070d] px-4 py-3 text-base text-white focus:border-white focus:outline-none disabled:opacity-50 [color-scheme:dark]';

export default function HealingTimeline({ appHref }: { appHref: string }) {
  // The visitor's own today, known only in the browser; null while the page
  // is server-rendered, so the first paint matches the static HTML. The
  // fields stay disabled until then, so nothing typed before React starts is
  // lost.
  const [today, setToday] = useState<string | null>(null);
  const [date, setDate] = useState('');
  const [daysText, setDaysText] = useState('');

  useEffect(() => {
    setToday(localToday());
    // A page left open past midnight moves on to the new day.
    const refresh = () => setToday(localToday());
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const day = today && date ? daysSince(date, today) : null;
  const future = day !== null && day < 0;
  const tooOld = day !== null && day > MAX_DAYS;
  const stage = day !== null && !future && !tooOld ? stageFor(day) : null;
  const stageIndex = stage ? STAGES.indexOf(stage) : -1;
  const paint = stageIndex >= 0 ? STAGE_COLOURS[stageIndex] : BRAND.white;
  const warm = isGradient(paint);
  const emergency = WARNINGS.find(w => w.level === 'now');
  const urgent = WARNINGS.find(w => w.level === 'doctor');

  function pickDate(value: string) {
    setDate(value);
    const now = localToday();
    setToday(now);
    const d = value ? daysSince(value, now) : null;
    setDaysText(d === null || d < 0 ? '' : String(d));
  }

  function pickDays(value: string) {
    setDaysText(value);
    const now = localToday();
    setToday(now);
    const n = Number(value);
    if (value.trim() === '' || !Number.isInteger(n) || n < 0 || n > 100 * 365) return setDate('');
    setDate(dateDaysBefore(now, n) ?? '');
  }

  const announce = future
    ? 'That date is in the future.'
    : tooOld
      ? 'That is more than ten years ago.'
      : stage && day !== null
        ? `${dayLabel(day)}: ${stage.name}, ${stage.label}.`
        : '';

  return (
    <div className="space-y-6">
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>

      {/* Picker */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0c14] p-5 sm:p-7">
        <div className="grid gap-5 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <label className="block">
            <span className="block text-xs uppercase tracking-[0.2em] text-white/45 mb-2">The day you got tattooed</span>
            <input
              type="date"
              value={date}
              max={today ?? undefined}
              disabled={!today}
              onChange={e => pickDate(e.target.value)}
              className={FIELD}
            />
          </label>
          <span className="hidden sm:block pb-3 text-sm text-white/40">or</span>
          <label className="block">
            <span className="block text-xs uppercase tracking-[0.2em] text-white/45 mb-2">Days since</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_DAYS}
              placeholder="e.g. 5"
              value={daysText}
              disabled={!today}
              onChange={e => pickDays(e.target.value)}
              className={FIELD}
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Quick picks">
          {QUICK.map(q => (
            <button
              key={q.label}
              type="button"
              onClick={() => pickDays(String(q.days))}
              disabled={!today}
              aria-pressed={day === q.days}
              className={`rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-40 ${
                day === q.days
                  ? 'border-white bg-white/10 text-white'
                  : 'border-white/10 bg-white/[0.03] text-white/70 hover:border-white/30 hover:text-white'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>

        {/* Stage bar */}
        <ol className="mt-6 grid grid-cols-6 gap-1.5" aria-label="Healing stages">
          {STAGES.map((s, i) => {
            const on = i === stageIndex;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => pickDays(String(s.from))}
                  disabled={!today}
                  aria-current={on ? 'step' : undefined}
                  aria-label={`${s.label}: ${s.name}`}
                  className="group block w-full text-left disabled:cursor-default"
                >
                  <span
                    className={`block h-2 rounded-full transition-opacity ${on ? 'opacity-100' : stageIndex >= 0 && i < stageIndex ? 'opacity-60' : 'opacity-25 group-hover:opacity-50'}`}
                    style={paintStyle(STAGE_COLOURS[i])}
                    aria-hidden
                  />
                  <span className={`mt-2 block text-[10px] sm:text-xs leading-tight ${on ? 'text-white font-semibold' : 'text-white/45'}`} aria-hidden>
                    {s.label.replace('Days ', '').replace('Day ', '')}
                    <span className="hidden sm:inline"> · {s.name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[11px] text-white/35">
          Days since the tattoo; day 0 is the day you got it. The ranges are a rough guide: every tattoo heals on its own
          clock.
        </p>
      </div>

      {/* Result */}
      <div>
        {future ? (
          <p className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 text-white/70">
            That date is in the future. Pick the day you got tattooed.
          </p>
        ) : tooOld ? (
          <p className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 text-white/70">
            That is more than ten years ago. Check the date, or see the last stage below.
          </p>
        ) : stage && day !== null ? (
          <div className="rounded-2xl border bg-white/[0.03] p-6 sm:p-8" style={{ borderColor: `${solidOf(paint)}55` }}>
            <p className={`text-xs uppercase tracking-[0.2em] mb-2 ${warm ? 'tl-text-warm' : ''}`} style={warm ? undefined : { color: paint }}>
              {dayLabel(day)}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight mb-2">{stage.name}</h2>
            <p className="text-white/55 text-sm mb-1">{stage.label}, a rough guide</p>
            <p className="text-white/75 leading-relaxed mb-7">{stage.summary}</p>

            <div className="grid gap-7 md:grid-cols-3 text-sm text-white/75">
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Normal at this stage</h3>
                <SourcedList lines={stage.normal} marker={paint} />
              </div>
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">What to do</h3>
                <SourcedList lines={stage.todo} marker={MARKERS.todo} />
              </div>
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">What to avoid</h3>
                <SourcedList lines={stage.avoid} marker={MARKERS.avoid} />
              </div>
            </div>

            {emergency && urgent && (
              <div className="mt-8 rounded-xl border border-[#F48D17]/40 p-5 text-sm" style={{ backgroundImage: WARM_TINT }}>
                <p className="font-semibold text-white mb-2">Not normal at any stage</p>
                <p className="text-white/80 leading-relaxed mb-4">
                  <strong className="text-white">{emergency.title}</strong> if you see a reaction in your tattoo and have
                  any of these: {emergency.items[0].text.replace(/^./, c => c.toLowerCase())}
                  <SourceLinks src={emergency.items[0].src} />
                </p>
                {emergency.more?.map(g => (
                  <div key={g.lead} className="mb-4">
                    <p className="text-white/80 leading-relaxed mb-2">
                      <strong className="text-white">Call 999 or go to A&amp;E</strong>, the NHS says, if you have
                      cellulitis, an infection of the deeper layers of the skin, with any of these. In the US, call
                      911 or go to the emergency room:
                      <SourceLinks src={g.leadSrc} />
                    </p>
                    <SourcedList lines={g.items} marker={MARKERS.now} className="text-white/75" />
                  </div>
                ))}
                <p className="text-white/80 leading-relaxed mb-2">
                  <strong className="text-white">{urgent.title}</strong> for any sign of infection:
                  <SourceLinks src={urgent.leadSrc} />
                </p>
                <SourcedList lines={urgent.items} marker={MARKERS.doctor} className="text-white/75" />
                <p className="mt-4">
                  <a href="#warnings" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white underline underline-offset-2">
                    All the warning signs, and when to call your artist
                  </a>
                </p>
              </div>
            )}

            <p className="mt-6 text-xs text-white/45 leading-relaxed">
              Your artist&apos;s instructions come first. This is a guide from published health sources, not medical
              advice, and it can&apos;t tell you whether something is wrong. If you&apos;re worried, ask a doctor.
            </p>

            <a
              href={appHref}
              data-app-cta="tool_heal_result"
              className="mt-5 inline-block rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              Planning your next piece? Find your artist in the Tatulogue app &rarr;
            </a>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-6 text-white/55">
            Pick the date, type the number of days, or tap a stage above to see what is normal at that point, what to do
            and what to avoid.
          </p>
        )}
      </div>
    </div>
  );
}
