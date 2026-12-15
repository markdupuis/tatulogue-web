'use client';

// The interactive part of /donde-duele-mas-tatuarse, the Spanish (Mexico) pain
// chart: the English chart's front and back body map (same shapes, imported
// from app/tattoo-pain-chart/PainChart.tsx), a list of zones, and a panel that
// shows the picked zone's level, why it hurts and what each source prints, in
// Spanish. All ratings and the rule that turns them into a level live in
// lib/painChart.js; lib/painChartEs.js gives them their Spanish words.

import { useRef, useState, type KeyboardEvent } from 'react';
import {
  AREAS,
  LEVELS,
  REASONS,
  SOURCES,
  SPOTS,
  VOTE_WORDS,
  disagree,
  getSpot,
  levelOf,
  vote,
} from '@/lib/painChartEs';
import type { BodyView } from '@/lib/painChart';
import { BACK, FRONT, OUTLINE, SKIN, ShapeEl, WarmDefs } from '../tattoo-pain-chart/PainChart';
import { SVG_WARM_ID, paintStyle, svgFill } from '@/lib/chartColours';

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

function MapaCuerpo({
  view,
  picked,
  onPick,
}: {
  view: BodyView;
  picked: string;
  onPick: (id: string) => void;
}) {
  const shapes = view === 'front' ? FRONT : BACK;
  // One focusable button per zone, covering both sides of the body; the picked
  // zone's outline is drawn as an overlay on top (as in the English chart).
  const ids = Array.from(new Set(shapes.map(s => s.spot as string)));
  // Zones drawn on both views get one tab stop, on the front view, and are
  // announced once; they still work with a mouse or a tap on the back view.
  const tabbable = (id: string) => view === 'front' || !FRONT.some(s => s.spot === id);
  return (
    <figure className="m-0">
      <svg
        viewBox="110 48 280 662"
        className="w-full h-auto"
        role="group"
        aria-label={view === 'front' ? 'Mapa del cuerpo, de frente' : 'Mapa del cuerpo, de espalda'}
      >
        <WarmDefs id={`${SVG_WARM_ID}-${view}`} />
        {OUTLINE.map((s, i) => (
          <ShapeEl key={`o${i}`} s={s} fill={SKIN} stroke="#07070d" strokeWidth={1.5} />
        ))}
        {ids.map(id => {
          const spot = getSpot(id);
          if (!spot) return null;
          const level = levelOf(spot);
          const on = id === picked;
          const pick = () => onPick(id);
          const onKey = (e: KeyboardEvent<SVGGElement>) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              pick();
            }
          };
          return (
            <g
              key={id}
              role="button"
              tabIndex={tabbable(id) ? 0 : -1}
              aria-hidden={tabbable(id) ? undefined : true}
              aria-pressed={on}
              aria-label={`${spot.label}: ${level.label}`}
              onClick={pick}
              onKeyDown={onKey}
              className="cursor-pointer outline-none [&:focus-visible>*]:stroke-white [&:focus-visible>*]:[stroke-width:4]"
            >
              <title>{`${spot.label}: ${level.label}`}</title>
              {shapes
                .filter(s => s.spot === id)
                .map((s, i) => (
                  <ShapeEl
                    key={i}
                    s={s}
                    fill={svgFill(level.paint, `${SVG_WARM_ID}-${view}`)}
                    stroke="#07070d"
                    strokeWidth={1.5}
                    opacity={on ? 1 : 0.82}
                  />
                ))}
            </g>
          );
        })}
        <g aria-hidden pointerEvents="none">
          {shapes
            .filter(s => s.spot === picked)
            .map((s, i) => (
              <ShapeEl key={i} s={s} fill="none" stroke="#ffffff" strokeWidth={3} />
            ))}
        </g>
      </svg>
      <figcaption className="text-center text-[11px] tracking-[0.3em] font-medium text-white/45 mt-2">
        {view === 'front' ? 'FRENTE' : 'ESPALDA'}
      </figcaption>
    </figure>
  );
}

function Escala({ n }: { n: number }) {
  return (
    <div className="flex gap-1.5" aria-hidden>
      {LEVELS.map(l => (
        <span
          key={l.id}
          className="h-2 flex-1 rounded-full"
          style={l.n <= n ? paintStyle(l.paint) : { backgroundColor: 'rgba(255,255,255,0.08)' }}
        />
      ))}
    </div>
  );
}

export default function MapaDelDolor({ appHref }: { appHref: string }) {
  const [picked, setPicked] = useState('ribs');
  const panelRef = useRef<HTMLDivElement>(null);
  const spot = getSpot(picked) ?? SPOTS[0];
  const level = levelOf(spot);
  const split = disagree(spot);

  function pick(id: string) {
    setPicked(id);
    // On a phone the panel sits below the map and above the list: bring it into view.
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] items-start">
      {/* Map */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0c0c14] p-4 sm:p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-white/45 mb-4">Toca una zona del cuerpo</p>
        <div className="grid grid-cols-2 gap-3 sm:gap-6 max-w-md mx-auto">
          <MapaCuerpo view="front" picked={picked} onPick={pick} />
          <MapaCuerpo view="back" picked={picked} onPick={pick} />
        </div>
        <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-white/60" aria-label="Niveles de dolor">
          {LEVELS.map(l => (
            <li key={l.id} className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-sm" style={paintStyle(l.paint)} aria-hidden />
              {l.label}
            </li>
          ))}
        </ul>
      </div>

      {/* Result */}
      <div ref={panelRef} className="scroll-mt-24">
        <p className="sr-only" aria-live="polite">
          {`${spot.label}: ${level.label}, nivel ${level.n} de 5.`}
        </p>
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-white/45 mb-2">Cuánto duele tatuarse en esta zona</p>
          <h2 className="font-display text-3xl font-black tracking-tight mb-4">{spot.label}</h2>
          <div className="flex items-center gap-3 mb-3">
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold text-[#07070d]"
              style={paintStyle(level.paint)}
            >
              {level.label}
            </span>
            <span className="text-sm text-white/55">Nivel {level.n} de 5</span>
          </div>
          <Escala n={level.n} />

          <p className="mt-5 text-white/75 leading-relaxed">{spot.why}</p>

          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Lo que señalan las fuentes">
            {spot.reasons.map(r => (
              <li key={r} className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/65">
                {REASONS[r]}
              </li>
            ))}
          </ul>

          <h3 className="mt-6 mb-2 text-xs uppercase tracking-[0.2em] text-white/45">Qué dice cada fuente (citas en inglés)</h3>
          <ul className="space-y-2 text-sm">
            {spot.ratings.map(rt => (
              <li key={rt.source} className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-white/[0.06] pt-2">
                <a href={SOURCES[rt.source].href} hrefLang="en" target="_blank" rel="noopener" className={ACCENT}>
                  {SOURCES[rt.source].name}
                </a>
                <span className="text-white/60 sm:text-right">
                  {rt.as} <span className="text-white/35">· voto {VOTE_WORDS[vote(rt)]}</span>
                </span>
              </li>
            ))}
          </ul>
          {spot.ratings.length === 1 ? (
            <p className="mt-3 text-xs text-white/45 leading-relaxed">
              Solo una de las fuentes que leímos califica esta zona por separado, así que toma este nivel como aproximado.
            </p>
          ) : split ? (
            <p className="mt-3 text-xs text-white/45 leading-relaxed">
              Las fuentes no coinciden en esta zona. El nivel es el punto medio de sus calificaciones.
            </p>
          ) : null}

          <p className="mt-5 text-xs text-white/45 leading-relaxed">
            El dolor cambia de persona a persona. Esto es una guía hecha con tablas publicadas, no un consejo médico.
          </p>

          <a
            href={appHref}
            data-app-cta="es_dolor_resultado"
            className="mt-5 inline-block rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 text-sm font-semibold hover:bg-white/10 transition-colors"
          >
            ¿Piensas tatuarte {spot.en}? Busca a tu tatuador en la app de Tatulogue &rarr;
          </a>
        </div>
      </div>

      {/* List, for phones and for anyone who would rather pick by name */}
      <div className="lg:col-span-2">
        <p className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">O elige una zona de la lista</p>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {AREAS.map(area => (
            <div key={area}>
              <p className="text-sm font-semibold text-white/80 mb-2">{area}</p>
              <ul className="flex flex-wrap gap-2">
                {SPOTS.filter(s => s.area === area).map(s => {
                  const l = levelOf(s);
                  const on = s.id === picked;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => pick(s.id)}
                        aria-pressed={on}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                          on
                            ? 'border-white bg-white/10 text-white'
                            : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-white/30 hover:text-white'
                        }`}
                      >
                        <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={paintStyle(l.paint)} aria-hidden />
                        {s.label}
                        <span className="sr-only">: {l.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
