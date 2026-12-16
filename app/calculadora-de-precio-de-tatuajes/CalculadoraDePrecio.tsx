'use client';

// The interactive part of /calculadora-de-precio-de-tatuajes. All numbers and
// the formula live in lib/costEstimator.js (estimate with region 'mx', the same
// one the English calculator's México button uses) and the Spanish words in
// lib/costEstimatorEs.js; this file only lets the reader pick and shows each
// step of the sum, so nothing here can drift from the sources.

import { useState } from 'react';
import { MEXICO } from '@/lib/costEstimator';
import {
  DETAILS_ES,
  FLOOR_ES,
  FUENTES,
  PLACEMENTS_ES,
  SIZES_ES,
  STYLES_ES,
  estimar,
  pesos,
  rango,
} from '@/lib/costEstimatorEs';

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

function Choice({
  active,
  onClick,
  children,
  sub,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  sub?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
        active
          ? 'border-white bg-white/10 text-white'
          : 'border-white/10 bg-white/[0.03] text-white/70 hover:border-white/30 hover:text-white'
      }`}
    >
      <span className="block font-semibold">{children}</span>
      {sub ? <span className="block text-xs text-white/45 mt-0.5">{sub}</span> : null}
    </button>
  );
}

const LABEL_CLASS = 'block text-xs uppercase tracking-[0.2em] text-white/45 mb-2.5';

// A <label> for a select; for a row of buttons, a plain heading whose id the
// row's role="group" names itself by, so screen readers say what the buttons pick.
function Label({ children, htmlFor, id }: { children: React.ReactNode; htmlFor?: string; id?: string }) {
  if (htmlFor) {
    return (
      <label htmlFor={htmlFor} className={LABEL_CLASS}>
        {children}
      </label>
    );
  }
  return (
    <p id={id} className={LABEL_CLASS}>
      {children}
    </p>
  );
}

function Fuente({ id }: { id: string }) {
  const s = FUENTES[id];
  return (
    <a href={s.href} target="_blank" rel="noopener" className={ACCENT}>
      {s.name}
    </a>
  );
}

export default function CalculadoraDePrecio({ appHref }: { appHref: string }) {
  const [size, setSize] = useState('small');
  const [placement, setPlacement] = useState('arm');
  const [style, setStyle] = useState('fine-line');
  const [detail, setDetail] = useState('simple');
  const [colour, setColour] = useState(false);

  const result = estimar({ size, placement, detail, colour });
  const tier = SIZES_ES.find(s => s.id === size)!;
  const place = PLACEMENTS_ES.find(p => p.id === placement)!;
  const styleLabel = STYLES_ES.find(s => s.id === style)?.label ?? '';
  const styleWords = style === 'other' ? 'otro estilo' : `estilo ${styleLabel}`;
  const quotes = result.quotes!;
  const crono = quotes.find(q => q.source === 'cronoshare')!;
  const finan = quotes.find(q => q.source === 'finan')!;

  function pickStyle(id: string) {
    setStyle(id);
    const suggested = STYLES_ES.find(s => s.id === id)?.detail;
    if (suggested) setDetail(suggested);
  }

  const inkWords = crono.ink === 'colour' ? ' a color' : crono.ink === 'bw' ? ' en negro y gris' : '';
  const stepText: Record<string, string> = {
    base: `Punto medio entre Cronoshare (“${crono.as}”${inkWords}) y Finan.mx (“${finan.as}”), es decir, el promedio de sus precios más bajos y el de sus precios más altos`,
    detail:
      detail === 'simple'
        ? 'Trabajo sencillo: la mitad baja de ese rango'
        : detail === 'detailed'
          ? 'Trabajo detallado: la mitad alta de ese rango'
          : 'Detalle normal: el rango completo',
    minimum: result.floorSource
      ? `Nunca menos de ${pesos(result.floor ?? MEXICO.minimum)}, lo que Cronoshare da para ${FLOOR_ES[placement]}`
      : `Nunca menos de ${pesos(MEXICO.minimum)}, el precio más bajo de Cronoshare`,
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] items-start">
      {/* Opciones */}
      <div className="space-y-7">
        <div>
          <Label id="cp-tamano">Tamaño</Label>
          <div role="group" aria-labelledby="cp-tamano" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SIZES_ES.map(s => (
              <Choice key={s.id} active={size === s.id} onClick={() => setSize(s.id)} sub={s.cm}>
                {s.label}
              </Choice>
            ))}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor="cp-zona">Zona del cuerpo</Label>
            <select
              id="cp-zona"
              value={placement}
              onChange={e => setPlacement(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0c0c14] px-3.5 py-3 text-sm text-white"
            >
              {PLACEMENTS_ES.map(p => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="cp-estilo">Estilo</Label>
            <select
              id="cp-estilo"
              value={style}
              onChange={e => pickStyle(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0c0c14] px-3.5 py-3 text-sm text-white"
            >
              {STYLES_ES.map(s => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <Label id="cp-tinta">Tinta</Label>
          <div role="group" aria-labelledby="cp-tinta" className="flex flex-wrap gap-2">
            <Choice active={!colour} onClick={() => setColour(false)}>
              Negro y gris
            </Choice>
            <Choice active={colour} onClick={() => setColour(true)}>
              A color
            </Choice>
          </div>
        </div>

        <div>
          <Label id="cp-detalle">Detalle</Label>
          <div role="group" aria-labelledby="cp-detalle" className="grid grid-cols-3 gap-2">
            {DETAILS_ES.map(d => (
              <Choice key={d.id} active={detail === d.id} onClick={() => setDetail(d.id)} sub={d.hint}>
                {d.label}
              </Choice>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-white/45 leading-relaxed">
            El estilo solo te sugiere un nivel de detalle; cámbialo si tu diseño es más sencillo o más cargado. Ninguna
            fuente mexicana que leímos da un precio distinto por estilo, así que el estilo por sí solo no mueve el número.
          </p>
        </div>
      </div>

      {/* Resultado */}
      <div className="lg:sticky lg:top-24 rounded-2xl border border-white/[0.1] bg-white/[0.03] p-6 sm:p-7">
        <div aria-live="polite">
          <p className="text-xs uppercase tracking-[0.2em] text-white/45">Rango de precio típico, en pesos</p>
          <p className="font-display text-4xl sm:text-5xl font-black tracking-tight mt-2" data-cost-result="">
            {result.low === result.high ? `Desde ${pesos(result.low)}` : `${pesos(result.low)}–${pesos(result.high)}`}
            {result.openEnded ? ' o más' : ''}
          </p>
          <p className="text-sm text-white/55 mt-2">
            {tier.label} ({tier.cm}), {styleWords}, {colour ? 'a color' : 'negro y gris'},{' '}
            {place.label.toLowerCase()}. Sin propina.
          </p>
        </div>

        <ol className="mt-5 space-y-2.5 text-sm">
          {result.steps.map((s, i) => (
            <li key={s.id} className="flex gap-3">
              <span className="tl-text-warm tabular-nums">{i + 1}.</span>
              <span className="text-white/65 leading-snug">
                {stepText[s.id]}:{' '}
                <span className="text-white whitespace-nowrap tabular-nums">{rango(s.range.low, s.range.high)}</span>
              </span>
            </li>
          ))}
          <li className="flex gap-3">
            <span className="tl-text-warm tabular-nums">{result.steps.length + 1}.</span>
            <span className="text-white/65 leading-snug">Redondeado de $50 en $50.</span>
          </li>
        </ol>

        {colour && crono.ink !== 'colour' ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            Para esta pieza ninguna de las dos guías da un precio aparte a color, así que el rango es el mismo con o sin color.
          </p>
        ) : null}
        {result.colourOnly ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            Cronoshare solo da su precio de espalda completa a color, no en negro y gris, así que aquí se usa ese. Su guía
            dice que el color cuesta más que la tinta negra.
          </p>
        ) : null}
        {result.low === result.high ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            El mínimo para esta zona queda arriba del rango de este tamaño y detalle, así que el precio arranca en el mínimo.
          </p>
        ) : null}
        {placement === 'ribs' || placement === 'joints' ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            Ninguna fuente mexicana que leímos da una cifra aparte para {placement === 'ribs' ? 'las costillas' : 'codos y rodillas'},
            así que el rango no cambia.
          </p>
        ) : null}
        {placement === 'head' ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            Cronoshare da su cifra para cara y cuello; no da una aparte para el resto de la cabeza, así que aquí se usa la
            misma.
          </p>
        ) : null}
        {result.openEnded ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            Finan.mx da su precio para este tamaño como “o más”, sin tope, y por eso el rango dice “o más”.
          </p>
        ) : null}

        <a
          href={appHref}
          data-app-cta="es_calculadora_resultado"
          className="tl-btn-energy mt-6 inline-flex w-full justify-center rounded-full px-6 py-3.5 text-sm font-semibold text-black shadow-[0_0_40px_-8px_rgba(244,141,23,0.8)]"
        >
          {style === 'other' ? 'Busca un tatuador' : `Busca un tatuador de estilo ${styleLabel}`} y pide cotización &rarr;
        </a>
        <p className="mt-2.5 text-xs text-white/45 text-center">
          Gratis en iPhone y Android, y en español. Necesitas una cuenta gratis (18+) para ver los perfiles.
        </p>

        {/* Lo que dice cada fuente para este tamaño */}
        <details className="mt-6 group">
          <summary className="cursor-pointer text-sm font-semibold text-white/80 hover:text-white">
            Lo que dice cada guía para este tamaño
          </summary>
          <div className="mt-3 text-sm space-y-3">
            <ul className="space-y-1.5">
              {quotes.map(q => (
                <li key={q.source} className="flex justify-between gap-4">
                  <span className="text-white/60">
                    <Fuente id={q.source} />
                    <span className="text-white/40">
                      {' '}
                      · {q.as}
                      {q.ink === 'colour' ? ', a color' : ''}
                    </span>
                  </span>
                  <span className="tabular-nums whitespace-nowrap text-white/80">
                    {rango(q.low, q.high)}
                    {q.plus ? ' o más' : ''}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-white/45 leading-relaxed">
              Las dos guías no siempre coinciden, sobre todo en piezas grandes: por eso la calculadora usa el punto medio y
              aquí ves las dos. Cronoshare no da medidas en centímetros, y su fila “Tatuaje pequeño” sirve para mini y
              pequeño. Finan.mx no separa el color; su fila de 6 a 15 cm sirve para pequeño y mediano, y la de 16 a 30 cm,
              que pone la media manga entre sus ejemplos, para grande y medio brazo. En la espalda se usan los precios de
              espalda de Cronoshare en lugar de su tabla, menos en una pieza grande o de medio brazo, para las que no da precio de espalda.
            </p>
          </div>
        </details>
      </div>
    </div>
  );
}
