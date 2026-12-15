// The colours of the site's two data charts: the pain chart's five levels
// (lib/painChart.js, both languages) and the healing timeline's six stages
// (app/tattoo-healing-timeline/SourcedList.tsx, both languages).
//
// They keep to the owner's brand rules (15 Dec 2026, in the project's
// brand/colors.md): "we dont use that hards a red we use a gradient orange to
// red, and a gradient blue with black and white". So every value here is one
// of the brand's own colours, the warm gradient itself, or the brand blue
// mixed with the brand white. No other hue, no amber or violet, and never a
// flat red: red only ever shows as the end of the orange-to-red gradient.
//
// Where each value comes from:
//   orange #F48D17, red #F12711, blue #2B5876, white #FFFFFF: brand/colors.md,
//     taken from the app (lib/theme.dart lines 8, 19 and 22).
//   WARM_GRADIENT: brand/colors.md's warm gradient, the site's .tl-btn-energy.
//   BLUE_TINTS: the brand blue mixed with the brand white, the share of white
//     given beside each (blueTint() below works them out; the tests check it).
//
// How the levels stay apart: cool means calm, warm means sore. Each scale
// runs through the brand blue, lighter at each step, to white, and ends on
// the orange-to-red gradient. The blues differ in lightness, which colour
// blindness doesn't take away, and blue against the warm gradient is the
// pair that stays apart for the common red-green kinds. Every step is light
// enough to read as text, or under dark text, on the site's near-black ground
// (4.5:1 or better). tests/brandColors.test.mjs checks both, with simulated
// colour blindness.

export const BRAND = {
  orange: '#F48D17',
  red: '#F12711',
  blue: '#2B5876',
  white: '#FFFFFF',
};

/** The owner's warm gradient, orange to red. The only place red appears. */
export const WARM_GRADIENT = 'linear-gradient(135deg, #F48D17, #F12711)';

/** The brand blue mixed with white: { share of white: hex }. */
export const BLUE_TINTS = {
  0.24: '#5E8097',
  0.42: '#849EB0',
  0.6: '#AABCC8',
  0.8: '#D5DEE4',
};

/** The brand blue mixed with the brand white, t = share of white (0 to 1). */
export function blueTint(t) {
  const from = [0x2b, 0x58, 0x76];
  return (
    '#' +
    from
      .map(c => Math.round(c + (255 - c) * t))
      .map(c => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * The pain chart's five levels, low to high, by level id: the brand blue,
 * lighter at each step, then white, then the warm gradient for "High". Flat
 * orange is left out on purpose: beside the gradient, which starts orange, it
 * would look the same to a reader with red-green colour blindness.
 */
export const PAIN_PAINTS = {
  low: BLUE_TINTS[0.24],
  'low-moderate': BLUE_TINTS[0.42],
  moderate: BLUE_TINTS[0.6],
  'moderate-high': BRAND.white,
  high: WARM_GRADIENT,
};

/**
 * The healing timeline's six stages, fresh (sore) to healed (calm): the warm
 * gradient on day 0, then white, then the brand blue, deeper at each stage.
 */
export const STAGE_PAINTS = [
  WARM_GRADIENT,
  BRAND.white,
  BLUE_TINTS[0.8],
  BLUE_TINTS[0.6],
  BLUE_TINTS[0.42],
  BLUE_TINTS[0.24],
];

/** True for a CSS gradient, false for a plain colour. */
export function isGradient(paint) {
  return /gradient\(/.test(paint);
}

/**
 * One plain colour for a paint, for what can't take a gradient: a faint
 * border or a glow. The warm gradient gives its orange start, never the red.
 */
export function solidOf(paint) {
  return isGradient(paint) ? BRAND.orange : paint;
}

/** The CSS for a swatch, dot or bar of this paint (a gradient or a colour). */
export function paintStyle(paint) {
  return isGradient(paint) ? { backgroundImage: paint } : { backgroundColor: paint };
}

/** The id of the SVG gradient that draws the warm gradient inside a body map. */
export const SVG_WARM_ID = 'tl-chart-warm';

/** The SVG fill for a paint: the warm gradient by reference, else the colour. */
export function svgFill(paint, warmId = SVG_WARM_ID) {
  return isGradient(paint) ? `url(#${warmId})` : paint;
}

/**
 * A faint wash of the warm gradient (its two ends at 8% over the dark page),
 * for a warning box's ground: red shows only as the end of a gradient, never
 * as a flat red block.
 */
export const WARM_TINT = 'linear-gradient(135deg, rgba(244,141,23,0.08), rgba(241,39,17,0.08))';
/** The same wash, stronger, for the box that says to get help now. */
export const WARM_TINT_STRONG = 'linear-gradient(135deg, rgba(244,141,23,0.12), rgba(241,39,17,0.12))';

/** Bullets in the healing lists: what to do, what to avoid, warning signs. */
export const MARKERS = {
  todo: BRAND.white,
  avoid: WARM_GRADIENT,
  now: WARM_GRADIENT,
  doctor: BRAND.orange,
  check: BRAND.white,
};
