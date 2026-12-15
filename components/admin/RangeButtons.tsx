'use client';

// The week-range switch on the admin Analytics panels. The chosen range is the
// brand's orange-to-red gradient with black text (black reads at 5.0:1 or more
// on it; white would not), the others white on black.

export type Range = 'week' | 'four_weeks' | 'all';

export const RANGES: { key: Range; label: string }[] = [
  { key: 'week', label: 'This week' },
  { key: 'four_weeks', label: 'Last 4 weeks' },
  { key: 'all', label: 'All time' },
];

const ACTIVE = 'bg-[linear-gradient(135deg,#F48D17,#F12711)] text-black';
const IDLE = 'text-white/50 hover:text-white';

export default function RangeButtons({
  label,
  range,
  onChange,
}: {
  label: string;
  range: Range;
  onChange: (range: Range) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-lg border border-white/8 bg-white/[0.02] p-1">
      {RANGES.map((r) => (
        <button
          key={r.key}
          type="button"
          aria-pressed={range === r.key}
          onClick={() => onChange(r.key)}
          className={`rounded-md px-3 py-1 text-xs font-medium ${range === r.key ? ACTIVE : IDLE}`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}
