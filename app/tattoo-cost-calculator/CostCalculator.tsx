'use client';

// The interactive part of /tattoo-cost-calculator. All numbers and the formula
// live in lib/costEstimator.js; this file only lets the reader pick and shows
// each step of the sum, so nothing here can drift from the sources.

import { useEffect, useState } from 'react';
import {
  COLOUR,
  DETAILS,
  MEXICO,
  MINIMUMS,
  PLACEMENTS,
  SIZES,
  SOURCES,
  STYLES,
  estimate,
  fullSpread,
  money,
  rangeText,
  regionFromQuery,
} from '@/lib/costEstimator';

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

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs uppercase tracking-[0.2em] text-white/45 mb-2.5">
      {children}
    </label>
  );
}

function SourceLink({ id }: { id: string }) {
  const s = SOURCES[id];
  return (
    <a href={s.href} target="_blank" rel="noopener" className={ACCENT}>
      {s.name}
    </a>
  );
}

export default function CostCalculator({ appHref }: { appHref: string }) {
  const [region, setRegion] = useState<'us' | 'mx'>('us');
  const [size, setSize] = useState('small');
  const [placement, setPlacement] = useState('arm');
  const [style, setStyle] = useState('fine-line');
  const [detail, setDetail] = useState('simple');
  const [colour, setColour] = useState(false);

  // A link with ?region=mx (the Spanish cost post) opens on México. Read after
  // the first render: the page is static, so the server has no query string.
  useEffect(() => {
    const fromLink = regionFromQuery(window.location.search);
    if (fromLink) setRegion(fromLink);
  }, []);

  const result = estimate({ size, placement, detail, colour, region });
  const cur = result.currency;
  const tier = result.size;
  const place = result.placement;
  const styleLabel = STYLES.find(s => s.id === style)?.label ?? '';
  const spread = fullSpread(tier);

  function pickStyle(id: string) {
    setStyle(id);
    const suggested = STYLES.find(s => s.id === id)?.detail;
    if (suggested) setDetail(suggested);
  }

  const stepText: Record<string, string> = {
    base:
      region === 'us'
        ? `Middle of what the guides print for a ${tier.label.toLowerCase()} tattoo: the median low end to the median high end`
        : `Middle of Cronoshare's "${result.sourceTier}"${
            result.ink === 'colour' ? ' in colour' : result.ink === 'bw' ? ' in black and grey' : ''
          } and Finan.mx's "${MEXICO.finan[tier.id].as}": halfway between their low ends and between their high ends`,
    detail:
      detail === 'simple'
        ? 'Simple work: the lower half of that range'
        : detail === 'detailed'
          ? 'Detailed work: the upper half of that range'
          : 'Typical detail: the whole range',
    colour: `Colour: low end +${COLOUR.lowPct}%, high end +${COLOUR.highPct}%`,
    minimum:
      region === 'us'
        ? `Never under the ${money(result.floor ?? MINIMUMS.standard)} shop minimum${place.hard ? ' for this spot' : ''}`
        : result.floorSource
          ? `Never under ${money(result.floor ?? MEXICO.minimum, 'MXN')}, Cronoshare's figure for ${result.floorSource.as}`
          : `Never under ${money(MEXICO.minimum, 'MXN')}, Cronoshare's lowest price`,
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] items-start">
      {/* Inputs */}
      <div className="space-y-7">
        <div>
          <Label>Where you&apos;re getting it</Label>
          <div className="flex flex-wrap gap-2">
            <Choice active={region === 'us'} onClick={() => setRegion('us')}>
              United States (USD)
            </Choice>
            <Choice active={region === 'mx'} onClick={() => setRegion('mx')}>
              México (MXN)
            </Choice>
          </div>
        </div>

        <div>
          <Label>Size</Label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SIZES.map(s => (
              <Choice key={s.id} active={size === s.id} onClick={() => setSize(s.id)} sub={s.inches}>
                {s.label}
              </Choice>
            ))}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Label htmlFor="cc-placement">Placement</Label>
            <select
              id="cc-placement"
              value={placement}
              onChange={e => setPlacement(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0c0c14] px-3.5 py-3 text-sm text-white"
            >
              {PLACEMENTS.map(p => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="cc-style">Style</Label>
            <select
              id="cc-style"
              value={style}
              onChange={e => pickStyle(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0c0c14] px-3.5 py-3 text-sm text-white"
            >
              {STYLES.map(s => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <Label>Ink</Label>
          <div className="flex flex-wrap gap-2">
            <Choice active={!colour} onClick={() => setColour(false)}>
              Black and grey
            </Choice>
            <Choice active={colour} onClick={() => setColour(true)}>
              Colour
            </Choice>
          </div>
        </div>

        <div>
          <Label>Detail</Label>
          <div className="grid grid-cols-3 gap-2">
            {DETAILS.map(d => (
              <Choice key={d.id} active={detail === d.id} onClick={() => setDetail(d.id)} sub={d.hint}>
                {d.label}
              </Choice>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-white/45 leading-relaxed">
            Picking a style only suggests a detail level; change it if your design is simpler or busier. No source we
            read prints a price change per style, so style itself doesn&apos;t move the number.
          </p>
        </div>
      </div>

      {/* Result */}
      <div className="lg:sticky lg:top-24 rounded-2xl border border-white/[0.1] bg-white/[0.03] p-6 sm:p-7" aria-live="polite">
        <p className="text-xs uppercase tracking-[0.2em] text-white/45">Typical price range</p>
        <p className="font-display text-4xl sm:text-5xl font-black tracking-tight mt-2" data-cost-result="">
          {result.low === result.high ? `From ${money(result.low, cur)}` : `${money(result.low, cur)}–${money(result.high, cur)}`}
        </p>
        <p className="text-sm text-white/55 mt-2">
          {tier.label} ({tier.inches}), {styleLabel.toLowerCase()}, {colour ? 'colour' : 'black and grey'},{' '}
          {place.label.toLowerCase()}. Before tip.
        </p>

        <ol className="mt-5 space-y-2.5 text-sm">
          {result.steps.map((s, i) => (
            <li key={s.id} className="flex gap-3">
              <span className="tl-text-warm tabular-nums">{i + 1}.</span>
              <span className="text-white/65 leading-snug">
                {stepText[s.id]}:{' '}
                <span className="text-white whitespace-nowrap tabular-nums">{rangeText(s.range.low, s.range.high, cur)}</span>
              </span>
            </li>
          ))}
          <li className="flex gap-3">
            <span className="tl-text-warm tabular-nums">{result.steps.length + 1}.</span>
            <span className="text-white/65 leading-snug">Rounded to the nearest {cur === 'MXN' ? 'MX$50' : '$10'}.</span>
          </li>
        </ol>

        {region === 'mx' && result.ink === 'any' ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            Neither guide splits this price by colour, so the range is the same for both.
          </p>
        ) : null}
        {result.colourOnly ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            Cronoshare prints its whole-back price for colour work only and gives none for black and grey, so this is the
            colour range. Its guide says colour work costs more than black ink.
          </p>
        ) : null}
        {result.low === result.high ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            The minimum for this spot is above the range for this size and detail, so the price starts at the minimum.
          </p>
        ) : null}
        {place.note && region === 'us' ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">{place.note}</p>
        ) : null}
        {region === 'us' && place.hard ? (
          <p className="mt-4 text-xs text-white/50 leading-relaxed">
            Hands, fingers, feet, neck, face, elbows and knees: Fatty&apos;s Tattoos &amp; Piercings lists a $150 minimum
            there against its $100 base, and the calculator uses that $150 as the floor.
          </p>
        ) : null}

        <a
          href={appHref}
          data-app-cta="tool_cost_result"
          className="tl-btn-energy mt-6 inline-flex w-full justify-center rounded-full px-6 py-3.5 text-sm font-semibold text-black shadow-[0_0_40px_-8px_rgba(244,141,23,0.8)]"
        >
          Find a {styleLabel === 'Something else' ? '' : `${styleLabel.toLowerCase()} `}artist and ask for a quote &rarr;
        </a>
        <p className="mt-2.5 text-xs text-white/45 text-center">
          Free on iPhone and Android. A free account (18+) is needed to browse.
        </p>

        {/* What each source prints for this size */}
        <details className="mt-6 group">
          <summary className="cursor-pointer text-sm font-semibold text-white/80 hover:text-white">
            What the sources print for this size
          </summary>
          {region === 'us' ? (
            <div className="mt-3 text-sm">
              <ul className="space-y-1.5">
                {tier.quotes.map(q => (
                  <li key={q.source} className="flex justify-between gap-4">
                    <span className="text-white/60">
                      <SourceLink id={q.source} />
                      <span className="text-white/40"> · {q.as}</span>
                    </span>
                    <span className="tabular-nums whitespace-nowrap text-white/80">
                      {q.high === null ? `from ${money(q.low)}` : `${rangeText(q.low, q.high)}${q.plus ? '+' : ''}`}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-white/45 leading-relaxed">
                They disagree: printed ranges for this size run from {money(spread.low)} to {money(spread.high)}
                {spread.openEnded ? ' and beyond' : ''}. The calculator uses the middle, not the extremes.
                {tier.time.length ? ' How long it takes: ' : ''}
                {tier.time.map((t, i) => (
                  <span key={t.source}>
                    {i > 0 ? '; ' : ''}
                    {t.text} ({SOURCES[t.source].name})
                  </span>
                ))}
                {tier.time.length ? '.' : ''}
              </p>
            </div>
          ) : (
            <div className="mt-3 text-sm space-y-3">
              <ul className="space-y-1.5">
                {result.quotes!.map(q => (
                  <li key={q.source} className="flex justify-between gap-4">
                    <span className="text-white/60">
                      <SourceLink id={q.source} />
                      <span className="text-white/40">
                        {' '}
                        · {q.as}
                        {q.ink === 'colour' ? ', in colour' : ''}
                      </span>
                    </span>
                    <span className="tabular-nums whitespace-nowrap text-white/80">
                      {rangeText(q.low, q.high, 'MXN')}
                      {q.plus ? '+' : ''}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-white/60">
                <SourceLink id="cronoshare" /> (from quotes sent through its site, January 2026):{' '}
                {result.mxTier!.as}
                {result.mxTier!.bw ? (
                  <>
                    , black and grey{' '}
                    <span className="text-white/85 tabular-nums whitespace-nowrap">
                      {rangeText(result.mxTier!.bw[0], result.mxTier!.bw[1], 'MXN')}
                    </span>
                  </>
                ) : null}
                {result.mxTier!.colour ? (
                  <>
                    {result.mxTier!.bw ? ';' : ','} in colour{' '}
                    <span className="text-white/85 tabular-nums whitespace-nowrap">
                      {rangeText(result.mxTier!.colour[0], result.mxTier!.colour[1], 'MXN')}
                    </span>
                  </>
                ) : null}
                {result.mxTier!.any ? (
                  <>
                    {' '}
                    <span className="text-white/85 tabular-nums whitespace-nowrap">
                      {rangeText(result.mxTier!.any[0], result.mxTier!.any[1], 'MXN')}
                    </span>
                  </>
                ) : null}
                .
              </p>
              <p className="text-white/60">
                By placement, Cronoshare prints {MEXICO.placements.map(p => `${p.as} ${p.text}`).join('; ')}.
              </p>
              <p className="text-white/60">
                One shop for comparison, <SourceLink id="poramoralarte" />:{' '}
                {MEXICO.shop.map(p => `${p.as} ${p.text}`).join('; ')}.
              </p>
              <p className="text-xs text-white/45 leading-relaxed">
                The two guides disagree most on big work: Finan.mx puts a sleeve or whole back at MX$15,000 to
                MX$35,000 and more, two to seven times Cronoshare&apos;s figures, so the calculator shows the middle and both
                ranges. Finan.mx gives one range per size with no colour split; its 6 to 15 cm row is used for small and
                medium, and its 16 to 30 cm row, which names a half sleeve among its examples, for large and half sleeve.
                Cronoshare&apos;s table has one row, &ldquo;pequeño&rdquo;, for both tiny and small work. Its back
                prices stand apart from the table: the calculator uses them when you pick Back, and it prints none for a
                large back piece, so that size uses the table. It prints no figure for ribs, elbows or knees, or for the
                head beyond face and neck, which the calculator uses for the whole of that choice. We found few Mexican
                shops that post prices on their own sites, so treat this as a rough guide.
              </p>
            </div>
          )}
        </details>
      </div>
    </div>
  );
}
