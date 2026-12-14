// A list of lines from lib/healingTimeline.js, each followed by small links
// to the pages it rests on. Pure markup: used by the server-rendered page and
// by the interactive timeline alike.

import { SOURCES, type SourcedLine } from '@/lib/healingTimeline';

/** One colour per stage, from angry red on day 0 to calm blue once healed. */
export const STAGE_COLOURS = ['#f12711', '#f5641a', '#F5AF19', '#c9c46a', '#7fb39a', '#9db8d4'];

export function SourceLinks({ src }: { src: SourcedLine['src'] }) {
  return (
    <span className="ml-1 inline-flex flex-wrap gap-x-1.5 align-baseline text-[11px] leading-5">
      {src.map(id => (
        <a
          key={id}
          href={SOURCES[id].href}
          target="_blank"
          rel="noopener"
          className="text-[#9db8d4]/80 underline decoration-white/15 underline-offset-2 hover:text-white"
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
  /** Colour of the bullet. */
  marker: string;
  className?: string;
}) {
  return (
    <ul className={`space-y-2.5 ${className}`}>
      {lines.map(l => (
        <li key={l.text} className="flex gap-2.5 leading-relaxed">
          <span className="mt-[0.55em] inline-block w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: marker }} aria-hidden />
          <span>
            {l.text}
            <SourceLinks src={l.src} />
          </span>
        </li>
      ))}
    </ul>
  );
}
