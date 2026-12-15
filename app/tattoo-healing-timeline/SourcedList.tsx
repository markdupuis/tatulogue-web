// A list of lines from lib/healingTimeline.js, each followed by small links
// to the pages it rests on. Pure markup: used by the server-rendered page and
// by the interactive timeline alike.

import { SOURCES, type SourcedLine } from '@/lib/healingTimeline';
import { STAGE_PAINTS, paintStyle } from '@/lib/chartColours';

/**
 * One paint per stage, from the warm orange-to-red gradient on day 0 to the
 * calm brand blue once healed (lib/chartColours.js, where each comes from).
 * The first is a CSS gradient: draw these with paintStyle(), not as a colour.
 */
export const STAGE_COLOURS = STAGE_PAINTS;

export function SourceLinks({ src }: { src: SourcedLine['src'] }) {
  return (
    <span className="ml-1 inline-flex flex-wrap gap-x-1.5 align-baseline text-[11px] leading-5">
      {src.map(id => (
        <a
          key={id}
          href={SOURCES[id].href}
          target="_blank"
          rel="noopener"
          className="text-white/80 underline decoration-white/15 underline-offset-2 hover:text-white"
        >
          {SOURCES[id].short}
        </a>
      ))}
    </span>
  );
}

export default function SourcedList({
  lines,
  marker,
  className = '',
}: {
  lines: SourcedLine[];
  /** Paint of the bullet: a colour or a CSS gradient. */
  marker: string;
  className?: string;
}) {
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {lines.map(l => (
        <li key={l.text} className="flex gap-2.5 leading-relaxed">
          <span className="mt-[0.55em] inline-block w-1.5 h-1.5 rounded-full shrink-0" style={paintStyle(marker)} aria-hidden />
          <span>
            {l.text}
            <SourceLinks src={l.src} />
          </span>
        </li>
      ))}
    </ul>
  );
}
