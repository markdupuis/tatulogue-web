'use client';

// The interactive part of /tattoo-pain-chart: a front and back body map and a
// list of spots, and a panel that shows the picked spot's level, why it hurts
// and what each source prints. All ratings and the rule that turns them into
// a level live in lib/painChart.js; this file only draws and picks.

import { useRef, useState, type KeyboardEvent } from 'react';
import {
  AREAS,
  LEVELS,
  REASONS,
  SOURCES,
  SPOTS,
  disagree,
  getSpot,
  levelOf,
  vote,
  type BodyView,
} from '@/lib/painChart';
import { BRAND, SVG_WARM_ID, paintStyle, svgFill } from '@/lib/chartColours';

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';
export const SKIN = '#2a2a3a';

/**
 * The owner's orange-to-red gradient as an SVG paint, for the spots at the
 * "High" level (lib/chartColours.js). Each body map has its own id.
 */
export function WarmDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={BRAND.orange} />
        <stop offset="1" stopColor={BRAND.red} />
      </linearGradient>
    </defs>
  );
}
const VOTE_WORD: Record<number, string> = { 1: 'lower', 2: 'middle', 3: 'higher' };

export type Shape =
  | { spot?: string; e: [number, number, number, number] }
  | { spot?: string; p: string };

// One body outline, used for both views (the Spanish chart,
// app/donde-duele-mas-tatuarse, draws the same shapes); the back view is the front one's
// outline with the back's spots on it. Coordinates: x 110-390, y 50-710.
export const OUTLINE: Shape[] = [
  { e: [250, 95, 34, 38] },
  { p: '238,130 262,130 262,150 238,150' },
  { p: '188,150 312,150 302,330 288,382 212,382 198,330' },
  { p: '188,152 154,165 138,300 132,430 158,432 170,305 188,200' },
  { p: '312,152 346,165 362,300 368,430 342,432 330,305 312,200' },
  { p: '247,382 210,382 206,535 214,660 240,660 242,535' },
  { p: '253,382 290,382 294,535 286,660 260,660 258,535' },
  { e: [226, 689, 24, 11] },
  { e: [274, 689, 24, 11] },
];

// Shapes a spot has on both sides of the body, drawn the same in both views.
const LIMBS: Shape[] = [
  { spot: 'head', e: [250, 95, 34, 38] },
  { spot: 'neck', p: '238,130 262,130 262,150 238,150' },
  { spot: 'shoulder', e: [172, 175, 17, 15] },
  { spot: 'shoulder', e: [328, 175, 17, 15] },
  { spot: 'forearm', p: '166,318 140,318 135,402 158,402' },
  { spot: 'forearm', p: '334,318 360,318 365,402 342,402' },
  { spot: 'wrist', e: [146, 414, 12, 6] },
  { spot: 'wrist', e: [354, 414, 12, 6] },
  { spot: 'hands', e: [146, 440, 14, 15] },
  { spot: 'hands', e: [354, 440, 14, 15] },
  { spot: 'ankle', e: [226, 652, 12, 8] },
  { spot: 'ankle', e: [274, 652, 12, 8] },
  { spot: 'feet', e: [226, 689, 24, 11] },
  { spot: 'feet', e: [274, 689, 24, 11] },
];

export const FRONT: Shape[] = [
  ...LIMBS,
  { spot: 'collarbone', p: '192,152 236,152 236,163 196,163' },
  { spot: 'collarbone', p: '264,152 308,152 304,163 264,163' },
  { spot: 'chest', p: '196,166 236,166 236,192 206,192' },
  { spot: 'chest', p: '264,166 304,166 294,192 264,192' },
  { spot: 'sternum', p: '239,166 261,166 261,255 239,255' },
  { spot: 'ribs', p: '234,195 208,195 206,305 232,305' },
  { spot: 'ribs', p: '266,195 292,195 294,305 268,305' },
  { spot: 'armpit', e: [196, 203, 7, 9] },
  { spot: 'armpit', e: [304, 203, 7, 9] },
  { spot: 'stomach', p: '222,312 278,312 276,370 224,370' },
  { spot: 'hip', p: '202,332 220,318 222,374 212,380' },
  { spot: 'hip', p: '298,332 280,318 278,374 288,380' },
  { spot: 'groin', e: [250, 390, 12, 9] },
  { spot: 'upper-arm', p: '168,192 154,192 142,292 152,292' },
  { spot: 'upper-arm', p: '332,192 346,192 358,292 348,292' },
  { spot: 'inner-arm', p: '186,212 170,212 160,292 174,292' },
  { spot: 'inner-arm', p: '314,212 330,212 340,292 326,292' },
  { spot: 'elbow', e: [162, 305, 13, 9] },
  { spot: 'elbow', e: [338, 305, 13, 9] },
  { spot: 'inner-thigh', p: '246,398 230,396 226,470 244,470' },
  { spot: 'inner-thigh', p: '254,398 270,396 274,470 256,470' },
  { spot: 'outer-thigh', p: '226,402 210,402 208,498 222,498' },
  { spot: 'outer-thigh', p: '274,402 290,402 292,498 278,498' },
  { spot: 'knee', e: [226, 536, 16, 14] },
  { spot: 'knee', e: [274, 536, 16, 14] },
  { spot: 'shin', p: '238,558 216,558 218,636 236,636' },
  { spot: 'shin', p: '262,558 284,558 282,636 264,636' },
];

export const BACK: Shape[] = [
  ...LIMBS,
  { spot: 'upper-back', p: '198,156 302,156 298,256 202,256' },
  { spot: 'shoulder-blade', e: [222, 198, 19, 26] },
  { spot: 'shoulder-blade', e: [278, 198, 19, 26] },
  { spot: 'lower-back', p: '202,260 298,260 290,340 210,340' },
  { spot: 'buttocks', e: [230, 368, 19, 15] },
  { spot: 'buttocks', e: [270, 368, 19, 15] },
  { spot: 'spine', p: '244,150 256,150 256,352 244,352' },
  { spot: 'upper-arm', p: '172,192 152,192 140,295 160,295' },
  { spot: 'upper-arm', p: '328,192 348,192 360,295 340,295' },
  { spot: 'elbow', e: [154, 305, 13, 9] },
  { spot: 'elbow', e: [346, 305, 13, 9] },
  { spot: 'back-of-knee', e: [226, 536, 16, 12] },
  { spot: 'back-of-knee', e: [274, 536, 16, 12] },
  { spot: 'calf', p: '238,558 214,558 216,638 236,638' },
  { spot: 'calf', p: '262,558 286,558 284,638 264,638' },
];

export function ShapeEl({ s, fill, stroke, strokeWidth, opacity }: { s: Shape; fill: string; stroke: string; strokeWidth: number; opacity?: number }) {
  const common = { fill, stroke, strokeWidth, opacity, strokeLinejoin: 'round' as const };
  if ('e' in s) return <ellipse cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} {...common} />;
  return <polygon points={s.p} {...common} />;
}

function BodyMap({
  view,
  picked,
  onPick,
}: {
  view: BodyView;
  picked: string;
  onPick: (id: string) => void;
}) {
  const shapes = view === 'front' ? FRONT : BACK;
  // Group each spot's shapes so one focusable button covers both sides. The
  // order stays fixed (moving a focused node would drop keyboard focus); the
  // picked spot's outline is drawn as a separate overlay on top instead.
  const ids = Array.from(new Set(shapes.map(s => s.spot as string)));
  // Spots drawn on both views get one tab stop, on the front view.
  // On the back view those duplicates are also hidden from screen readers, so
  // each spot is announced once; they still work with a mouse or a tap.
  const tabbable = (id: string) => view === 'front' || !FRONT.some(s => s.spot === id);
  return (
    <figure className="m-0">
      <svg
        viewBox="110 48 280 662"
        className="w-full h-auto"
        role="group"
        aria-label={view === 'front' ? 'Body map, front' : 'Body map, back'}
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
        {/* The picked spot's outline, on top of everything, letting clicks through. */}
        <g aria-hidden pointerEvents="none">
          {shapes
            .filter(s => s.spot === picked)
            .map((s, i) => (
              <ShapeEl key={i} s={s} fill="none" stroke="#ffffff" strokeWidth={3} />
            ))}
        </g>
      </svg>
      <figcaption className="text-center text-[11px] tracking-[0.3em] font-medium text-white/45 mt-2">
        {view === 'front' ? 'FRONT' : 'BACK'}
      </figcaption>
    </figure>
  );
}

function LevelScale({ n }: { n: number }) {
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

export default function PainChart({ appHref }: { appHref: string }) {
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
        <p className="text-xs uppercase tracking-[0.2em] text-white/45 mb-4">Tap a spot on the body</p>
        <div className="grid grid-cols-2 gap-3 sm:gap-6 max-w-md mx-auto">
          <BodyMap view="front" picked={picked} onPick={pick} />
          <BodyMap view="back" picked={picked} onPick={pick} />
        </div>
        <ul className="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-white/60" aria-label="Pain levels">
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
          {`${spot.label}: ${level.label}, level ${level.n} of 5.`}
        </p>
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-white/45 mb-2">Tattoo pain on the</p>
          <h2 className="font-display text-3xl font-black tracking-tight mb-4">{spot.label}</h2>
          <div className="flex items-center gap-3 mb-3">
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold text-[#07070d]"
              style={paintStyle(level.paint)}
            >
              {level.label}
            </span>
            <span className="text-sm text-white/55">Level {level.n} of 5</span>
          </div>
          <LevelScale n={level.n} />

          <p className="mt-5 text-white/75 leading-relaxed">{spot.why}</p>

          <ul className="mt-4 flex flex-wrap gap-2" aria-label="What the sources point to">
            {spot.reasons.map(r => (
              <li key={r} className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/65">
                {REASONS[r]}
              </li>
            ))}
          </ul>

          <h3 className="mt-6 mb-2 text-xs uppercase tracking-[0.2em] text-white/45">What each source says</h3>
          <ul className="space-y-2 text-sm">
            {spot.ratings.map(rt => (
              <li key={rt.source} className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-white/[0.06] pt-2">
                <a href={SOURCES[rt.source].href} target="_blank" rel="noopener" className={ACCENT}>
                  {SOURCES[rt.source].name}
                </a>
                <span className="text-white/60 sm:text-right">
                  {rt.as} <span className="text-white/35">· {VOTE_WORD[vote(rt)]}</span>
                </span>
              </li>
            ))}
          </ul>
          {spot.ratings.length === 1 ? (
            <p className="mt-3 text-xs text-white/45 leading-relaxed">
              Only one of the sources we read rates this spot on its own, so take this level as rough.
            </p>
          ) : split ? (
            <p className="mt-3 text-xs text-white/45 leading-relaxed">
              The sources don&apos;t agree on this spot. The level is the middle of their ratings.
            </p>
          ) : null}

          <p className="mt-5 text-xs text-white/45 leading-relaxed">
            Pain varies from person to person. This is a guide from published charts, not medical advice.
          </p>

          <a
            href={appHref}
            data-app-cta="tool_pain_result"
            className="mt-5 inline-block rounded-xl bg-white/[0.06] border border-white/10 px-4 py-3 text-sm font-semibold hover:bg-white/10 transition-colors"
          >
            Planning a tattoo on the {spot.label.toLowerCase()}? Find your artist in the Tatulogue app &rarr;
          </a>
        </div>
      </div>

      {/* List, for phones and for anyone who would rather pick by name */}
      <div className="lg:col-span-2">
        <p className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Or pick a spot from the list</p>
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
