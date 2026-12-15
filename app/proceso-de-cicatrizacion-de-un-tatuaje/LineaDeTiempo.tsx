'use client';

// The interactive part of /proceso-de-cicatrizacion-de-un-tatuaje: pick the
// day you got tattooed (or type how many days ago), and see the stage you are
// in, what is normal, what to do and what to avoid, with the emergency and
// infection signs on the same card. Every line and the stage rules live in
// lib/healingTimelineEs.js; this file only picks and draws. The Spanish twin
// of app/tattoo-healing-timeline/HealingTimeline.tsx.

import { useEffect, useState } from 'react';
import {
  EMERGENCY_NUMBER,
  STAGES,
  WARNINGS,
  dateDaysBefore,
  dayLabel,
  daysSince,
  localToday,
  stageFor,
} from '@/lib/healingTimelineEs';
import ListaConFuentes, { STAGE_COLOURS, SourceLinks } from './ListaConFuentes';
import { BRAND, MARKERS, WARM_TINT, isGradient, paintStyle, solidOf } from '@/lib/chartColours';

const QUICK: { label: string; days: number }[] = [
  { label: 'Hoy', days: 0 },
  { label: 'Hace 3 días', days: 3 },
  { label: 'Hace 1 semana', days: 7 },
  { label: 'Hace 2 semanas', days: 14 },
  { label: 'Hace 1 mes', days: 30 },
  { label: 'Hace 2 meses', days: 60 },
];

const MAX_DAYS = 3650;

const FIELD =
  'w-full rounded-xl border border-white/15 bg-[#07070d] px-4 py-3 text-base text-white focus:border-white focus:outline-none disabled:opacity-50 [color-scheme:dark]';

export default function LineaDeTiempo({ appHref }: { appHref: string }) {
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
    ? 'Esa fecha todavía no llega.'
    : tooOld
      ? 'Eso fue hace más de diez años.'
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
            <span className="block text-xs uppercase tracking-[0.2em] text-white/45 mb-2">El día que te tatuaste</span>
            <input
              type="date"
              value={date}
              max={today ?? undefined}
              disabled={!today}
              onChange={e => pickDate(e.target.value)}
              className={FIELD}
            />
          </label>
          <span className="hidden sm:block pb-3 text-sm text-white/40">o</span>
          <label className="block">
            <span className="block text-xs uppercase tracking-[0.2em] text-white/45 mb-2">Días desde entonces</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_DAYS}
              placeholder="p. ej. 5"
              value={daysText}
              disabled={!today}
              onChange={e => pickDays(e.target.value)}
              className={FIELD}
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Atajos">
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
        <ol className="mt-6 grid grid-cols-6 gap-1.5" aria-label="Etapas de cicatrización">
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
                    {s.label.replace('Días ', '').replace('Día ', '')}
                    <span className="hidden sm:inline"> · {s.name}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-[11px] text-white/35">
          Días desde el tatuaje; el día 0 es el día que te lo hiciste. Los rangos son una guía aproximada: cada tatuaje
          sana a su ritmo.
        </p>
      </div>

      {/* Result */}
      <div>
        {future ? (
          <p className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 text-white/70">
            Esa fecha todavía no llega. Elige el día que te tatuaste.
          </p>
        ) : tooOld ? (
          <p className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 text-white/70">
            Eso fue hace más de diez años. Revisa la fecha, o mira la última etapa más abajo.
          </p>
        ) : stage && day !== null ? (
          <div className="rounded-2xl border bg-white/[0.03] p-6 sm:p-8" style={{ borderColor: `${solidOf(paint)}55` }}>
            <p className={`text-xs uppercase tracking-[0.2em] mb-2 ${warm ? 'tl-text-warm' : ''}`} style={warm ? undefined : { color: paint }}>
              {dayLabel(day)}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-black tracking-tight mb-2">{stage.name}</h2>
            <p className="text-white/55 text-sm mb-1">{stage.label}, una guía aproximada</p>
            <p className="text-white/75 leading-relaxed mb-7">{stage.summary}</p>

            <div className="grid gap-7 md:grid-cols-3 text-sm text-white/75">
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Normal en esta etapa</h3>
                <ListaConFuentes lines={stage.normal} marker={paint} />
              </div>
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Qué hacer</h3>
                <ListaConFuentes lines={stage.todo} marker={MARKERS.todo} />
              </div>
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Qué evitar</h3>
                <ListaConFuentes lines={stage.avoid} marker={MARKERS.avoid} />
              </div>
            </div>

            {emergency && urgent && (
              <div className="mt-8 rounded-xl border border-[#F48D17]/40 p-5 text-sm" style={{ backgroundImage: WARM_TINT }}>
                <p className="font-semibold text-white mb-2">No es normal en ninguna etapa</p>
                <p className="text-white/80 leading-relaxed mb-4">
                  <strong className="text-white">{emergency.title}</strong> si ves una reacción en tu tatuaje y tienes
                  cualquiera de estos: {emergency.items[0].text.replace(/^./, c => c.toLowerCase())}
                  <SourceLinks src={emergency.items[0].src} />
                </p>
                {emergency.more?.map(g => (
                  <div key={g.lead} className="mb-4">
                    <p className="text-white/80 leading-relaxed mb-2">
                      <strong className="text-white">Llama al {EMERGENCY_NUMBER} o ve a urgencias</strong> si tienes
                      celulitis, una infección de las capas profundas de la piel, con cualquiera de estos. Los signos y
                      el consejo de pedir ayuda de emergencia son del NHS, el servicio de salud del Reino Unido:
                      <SourceLinks src={g.leadSrc} />
                    </p>
                    {g.local && (
                      <p className="text-white/70 leading-relaxed mb-2">
                        {g.local.text}
                        <SourceLinks src={g.local.src} />
                      </p>
                    )}
                    <ListaConFuentes lines={g.items} marker={MARKERS.now} className="text-white/75" />
                  </div>
                ))}
                <p className="text-white/80 leading-relaxed mb-2">
                  <strong className="text-white">{urgent.title}</strong> ante cualquier signo de infección:
                  <SourceLinks src={urgent.leadSrc} />
                </p>
                <ListaConFuentes lines={urgent.items} marker={MARKERS.doctor} className="text-white/75" />
                <p className="mt-4">
                  <a href="#senales" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white underline underline-offset-2">
                    Todas las señales de alerta, y cuándo llamar a tu tatuador
                  </a>
                </p>
              </div>
            )}

            <p className="mt-6 text-xs text-white/45 leading-relaxed">
              Lo que te diga tu tatuador va primero. Esto es una guía hecha con fuentes de salud publicadas, no un
              consejo médico, y no puede decirte si algo anda mal. Si te preocupa algo, pregúntale a un médico.
            </p>

            <a
              href={appHref}
              data-app-cta="es_cicatrizacion_resultado"
              className="mt-5 inline-block rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              ¿Pensando en tu próxima pieza? Busca a tu tatuador en la app de Tatulogue &rarr;
            </a>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 p-6 text-white/55">
            Elige la fecha, escribe el número de días o toca una etapa arriba para ver qué es normal en ese momento, qué
            hacer y qué evitar.
          </p>
        )}
      </div>
    </div>
  );
}
