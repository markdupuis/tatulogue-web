// A list of lines from lib/healingTimelineEs.js, each followed by small links
// to the pages it rests on; a page in English is marked EN. Pure markup:
// used by the server-rendered page and by the interactive timeline alike.
// The Spanish twin of app/tattoo-healing-timeline/SourcedList.tsx.

import { SOURCES, type SourcedLineEs } from '@/lib/healingTimelineEs';
import { paintStyle } from '@/lib/chartColours';

export { STAGE_COLOURS } from '../tattoo-healing-timeline/SourcedList';

export function SourceLinks({ src }: { src: SourcedLineEs['src'] }) {
  return (
    <span className="ml-1 inline-flex flex-wrap gap-x-1.5 align-baseline text-[11px] leading-5">
      {src.map(id => (
        <a
          key={id}
          href={SOURCES[id].href}
          hrefLang={SOURCES[id].lang}
          title={SOURCES[id].lang === 'en' ? 'Página en inglés' : undefined}
          target="_blank"
          rel="noopener"
          className="text-white/80 underline decoration-white/15 underline-offset-2 hover:text-white"
        >
          {SOURCES[id].short}
          {SOURCES[id].lang === 'en' && (
            <span className="ml-0.5 align-super text-[9px] text-white/40" aria-label="(en inglés)">
              EN
            </span>
          )}
        </a>
      ))}
    </span>
  );
}

export default function ListaConFuentes({
  lines,
  marker,
  className = '',
}: {
  lines: SourcedLineEs[];
  /** Colour of the bullet. */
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
