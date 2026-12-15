// The tattoo cost calculator at /tattoo-cost-calculator.
//
// Plain JavaScript so tests/costEstimator.test.mjs can import it with Node.
//
// Every price here was read on READ_ON from the public page named beside it,
// and is written down as the page prints it. The calculator never invents a
// number: it only takes the middle (median) of what the sources print for a
// size, then applies the few changes that a source prints a number for
// (colour, a higher minimum on hard-to-tattoo areas). Factors no source puts a
// number on (style, ribs) are explained in words and leave the range alone.
// To update: re-read the pages, change the figures and READ_ON together, and
// run `npm test`.

export const READ_ON = '2026-12-13';

/**
 * The Mexico sources (Cronoshare, Finan.mx, Por Amor al Arte) were read again,
 * twice, on this date, and Finan.mx added. Each one carries `readOn`.
 */
export const MX_READ_ON = '2026-12-15';

/** Where each figure comes from. `kind` is how the page reads to a visitor. */
export const SOURCES = {
  cherrybomb: {
    name: 'Cherry Bomb Studio',
    where: 'New York, NY',
    kind: 'shop price guide',
    dated: 'July 4, 2025',
    href: 'https://www.cherrybomb.studio/blog/du92wxqmx6zy4astfb0sjww68dai9c',
  },
  artcollector: {
    name: 'Art Collector Tattoo',
    where: 'Culver City, CA',
    kind: 'shop price guide',
    dated: 'October 1, 2026',
    href: 'https://artcollectortattoo.com/how-much-should-tattoos-cost-by-size/',
  },
  airtasker: {
    name: 'Airtasker',
    where: 'US',
    kind: 'marketplace cost guide',
    dated: 'updated October 1, 2026',
    href: 'https://www.airtasker.com/us/tattoo-artists/price/tattoo-cost',
  },
  fash: {
    name: 'Fash',
    where: 'US',
    kind: 'cost guide',
    dated: 'April 14, 2026',
    href: 'https://fash.com/costs/how-much-do-tattoos-cost',
  },
  thepricer: {
    name: 'ThePricer',
    where: 'US',
    kind: 'cost guide',
    dated: 'updated July 1, 2026',
    href: 'https://www.thepricer.org/how-much-does-a-tattoo-cost/',
  },
  tommys: {
    name: "Tommy's Supplies",
    where: 'US',
    kind: 'tattoo supplier guide',
    dated: 'May 12, 2026',
    href: 'https://www.tommyssupplies.com/blogs/news/tattoo-prices-by-size-style-and-placement-a-clients-guide-to-what-to-expect',
  },
  fattys: {
    name: "Fatty's Tattoos & Piercings",
    where: 'Washington, DC and Silver Spring, MD',
    kind: 'shop price page',
    dated: 'no date shown',
    href: 'https://www.fattystattoos.com/tattoo-pricing',
  },
  aloha: {
    name: 'Aloha Tattoos',
    where: 'Murray, UT',
    kind: 'shop price page',
    dated: 'no date shown',
    href: 'https://aloha-tattoos.tattoonow.com/studio/tattoo-pricing',
  },
  darksister: {
    name: 'Dark Sister Tattoos',
    where: 'St. George, UT',
    kind: 'shop booking page',
    dated: 'no date shown',
    href: 'https://book.heygoldie.com/DarkSisterTattoos',
  },
  studio28: {
    name: 'Studio 28 Tattoo',
    where: 'New York, NY',
    kind: 'shop FAQ',
    dated: 'no date shown',
    href: 'https://www.studio28nyc.com/tattoo-faq',
  },
  sellwood: {
    name: 'Sellwood Tattoo',
    where: 'Portland, OR',
    kind: 'shop FAQ',
    dated: '© 2023',
    href: 'https://www.sellwoodtattoo.com/faq',
  },
  studiocity: {
    name: 'Studio City Tattoo',
    where: 'Studio City, CA',
    kind: 'shop price page',
    dated: 'no date shown',
    href: 'https://www.studiocitytattoo.com/tattoo-deposit-page/',
  },
  tattoolicious: {
    name: 'Tattoolicious',
    where: 'Honolulu, HI',
    kind: 'shop price page',
    dated: 'no date shown',
    href: 'https://www.tattoolicious.com/how-much-do-tattoos-cost',
  },
  cronoshare: {
    name: 'Cronoshare',
    where: 'Mexico',
    kind: 'quote marketplace guide',
    dated: 'January 9, 2026',
    href: 'https://www.cronoshare.com.mx/cuanto-cuesta/tatuaje',
    readOn: MX_READ_ON,
  },
  finan: {
    name: 'Finan.mx',
    where: 'Mexico',
    kind: 'personal finance guide',
    dated: 'September 5, 2026, updated October 22, 2026',
    href: 'https://finan.mx/blog/educacion-financiera/cuanto-cuesta-un-tatuaje/',
    readOn: MX_READ_ON,
  },
  poramoralarte: {
    name: 'Por Amor al Arte',
    where: 'San Nicolás de los Garza, NL',
    kind: 'shop booking listing',
    dated: 'no date shown',
    href: 'https://agendapro.com/mp/mx/tatuaje-mediano-nuevo-leon',
    readOn: MX_READ_ON,
  },
};

// ---------------------------------------------------------------------------
// Size tiers, US dollars. Each quote is one source's range as printed: `as` is
// the tier's name on that page, `high` is null where the page gives only a
// starting price, and `plus` marks an open-ended top: a printed "+", or
// "or more" (Tommy's full sleeve, "$1,500 to $6,000 or more").

export const SIZES = [
  {
    id: 'tiny',
    label: 'Tiny',
    inches: 'under 2 in',
    examples: 'a word, a symbol, a small outline',
    quotes: [
      { source: 'cherrybomb', as: 'Tiny', low: 100, high: 250 },
      { source: 'artcollector', as: 'Tiny Tattoos (Under 2 inches)', low: 100, high: 200 },
      { source: 'airtasker', as: 'Tiny, under 2 inches', low: 70, high: 150, plus: true },
      { source: 'fash', as: 'Tiny (Under 2 in)', low: 50, high: 100 },
      { source: 'thepricer', as: 'Tiny tattoo or simple symbol', low: 100, high: 250 },
      { source: 'tommys', as: 'Under 2 inches (shop minimums)', low: 80, high: 200 },
    ],
    time: [
      { source: 'cherrybomb', text: 'Half an hour to an hour' },
    ],
  },
  {
    id: 'small',
    label: 'Small',
    inches: '2 to 4 in, about palm-size',
    examples: 'a small flower, a dagger, a short script',
    quotes: [
      { source: 'cherrybomb', as: 'Palm-size', low: 250, high: 500 },
      { source: 'airtasker', as: 'Small, 2 to 3 inches', low: 70, high: 200, plus: true },
      { source: 'fash', as: 'Small (2-4 in)', low: 50, high: 250 },
      { source: 'thepricer', as: 'Small tattoo', low: 150, high: 500 },
      { source: 'tommys', as: '2 to 4 inches', low: 150, high: 400 },
    ],
    time: [
      { source: 'cherrybomb', text: 'One to two hours (palm-size)' },
      { source: 'airtasker', text: 'About 30 minutes to 2 hours' },
    ],
  },
  {
    id: 'medium',
    label: 'Medium',
    inches: '4 to 6 in, about hand-size',
    examples: 'a portrait, a detailed animal, a forearm piece',
    quotes: [
      { source: 'cherrybomb', as: 'Hand-size', low: 500, high: 900 },
      { source: 'artcollector', as: 'Medium Tattoos (3-6 inches)', low: 350, high: 850 },
      { source: 'airtasker', as: 'Medium, 3 to 6 inches', low: 80, high: 450, plus: true },
      { source: 'fash', as: 'Medium (4-6 in)', low: 150, high: 450 },
      { source: 'thepricer', as: 'Medium tattoo', low: 300, high: 700 },
      { source: 'tommys', as: '4 to 6 inches', low: 300, high: 1000 },
    ],
    time: [
      { source: 'cherrybomb', text: 'Three to five hours (hand-size)' },
      { source: 'airtasker', text: '2 to 6 hours' },
    ],
  },
  {
    id: 'large',
    label: 'Large',
    inches: '6 to 10 in',
    examples: 'a thigh piece, a large chest or back panel',
    quotes: [
      { source: 'artcollector', as: 'Large Tattoos (7-9 inches)', low: 1000, high: 1900 },
      { source: 'airtasker', as: 'Large, 7 to 9 inches', low: 500, high: 1500, plus: true },
      { source: 'fash', as: 'Large (6+ in)', low: 500, high: 5000, plus: true },
      { source: 'thepricer', as: 'Large custom tattoo', low: 800, high: 3000, plus: true },
      { source: 'tommys', as: '6 inches and above', low: 500, high: 2000 },
    ],
    time: [{ source: 'airtasker', text: 'Large pieces often take 10 to 40+ hours, over several sessions' }],
  },
  {
    id: 'half-sleeve',
    label: 'Half sleeve',
    inches: 'shoulder to elbow, or elbow to wrist',
    examples: 'a half sleeve or a thigh panel',
    quotes: [
      { source: 'cherrybomb', as: 'Half-sleeve or thigh panel', low: 900, high: 1800 },
      { source: 'airtasker', as: 'Half-sleeve tattoo', low: 500, high: 1000, plus: true },
      { source: 'thepricer', as: 'Half sleeve', low: 1500, high: 4000, plus: true },
      { source: 'tommys', as: 'Half sleeve', low: 600, high: 3000 },
    ],
    time: [{ source: 'cherrybomb', text: 'Two half-day sessions' }],
  },
  {
    id: 'full-sleeve',
    label: 'Full sleeve or back piece',
    inches: 'shoulder to wrist, or most of the back',
    examples: 'a full sleeve or a back piece',
    quotes: [
      { source: 'cherrybomb', as: 'Full sleeve or back piece (starts around)', low: 2000, high: null },
      { source: 'artcollector', as: 'XXL / Sleeve Tattoos', low: 3500, high: 12000, plus: true },
      { source: 'airtasker', as: 'Sleeve tattoo', low: 1500, high: 2500, plus: true },
      { source: 'thepricer', as: 'Full sleeve or full back', low: 3000, high: 8000, plus: true },
      { source: 'tommys', as: 'Full sleeve', low: 1500, high: 6000, plus: true },
    ],
    time: [{ source: 'cherrybomb', text: 'Several full-day sittings' }],
  },
];

// ---------------------------------------------------------------------------
// The changes a source prints a number for.

/** Colour over black and grey, as printed: Tommy's 15 to 30%, Fash 20% to 30%. */
export const COLOUR = {
  quotes: [
    { source: 'tommys', low: 15, high: 30, as: 'The premium for color over black and grey ... typically runs 15 to 30 percent' },
    { source: 'fash', low: 20, high: 30, as: 'Color adds 20%-30% to total cost' },
  ],
  // The calculator raises the low end by the smallest printed premium and the
  // high end by the largest.
  lowPct: 15,
  highPct: 30,
};

/** Shop minimums. The calculator never shows a price under the minimum for the spot. */
export const MINIMUMS = {
  standard: 100,
  hard: 150,
  quotes: [
    { source: 'fattys', text: '$100 base minimum; $150 for the head, face, neck, elbows, knees, hands, fingers and feet' },
    { source: 'aloha', text: '$100 minimum for most tattoos; $120 to $150 for certain areas that are harder to tattoo (the same page also shows a "$200 Minimum" heading)' },
    { source: 'cherrybomb', text: '$100 shop minimum' },
    { source: 'studio28', text: '$100 minimum for any tattoo' },
    { source: 'sellwood', text: '$100 shop minimum' },
    { source: 'studiocity', text: '$120 shop minimum' },
    { source: 'tattoolicious', text: '$100 to $150, depending on the artist' },
  ],
};

export const PLACEMENTS = [
  { id: 'arm', label: 'Arm, leg or shoulder', hard: false },
  { id: 'torso', label: 'Chest or stomach', hard: false },
  { id: 'back', label: 'Back', hard: false },
  {
    id: 'ribs',
    label: 'Ribs or side',
    hard: false,
    note: "Fatty's says spots like the ribs may cost more, and Tattoolicious says they add session time, but neither prints a number, so the range doesn't change. Expect the top half.",
  },
  { id: 'hands', label: 'Hands or fingers', hard: true },
  { id: 'feet', label: 'Feet', hard: true },
  { id: 'head', label: 'Neck, face or head', hard: true },
  { id: 'joints', label: 'Elbows or knees', hard: true },
];

export const DETAILS = [
  { id: 'simple', label: 'Simple', hint: 'Clean linework, little shading', part: 'low' },
  { id: 'typical', label: 'Typical', hint: 'Some shading or fill', part: 'all' },
  { id: 'detailed', label: 'Detailed', hint: 'Dense shading, realism, lots of colour blending', part: 'high' },
];

// Style tags as the Tatulogue app names them. Style moves the price through
// detail and time, which the detail choice already covers: no source we read
// prints a per-style price change, so style never changes the numbers.
export const STYLES = [
  { id: 'fine-line', label: 'Fine line', detail: 'simple' },
  { id: 'traditional', label: 'Traditional (Old School)', detail: 'typical' },
  { id: 'neo-traditional', label: 'Neo-traditional', detail: 'detailed' },
  { id: 'blackwork', label: 'Blackwork', detail: 'typical' },
  { id: 'black-grey', label: 'Black & Grey', detail: 'typical' },
  { id: 'realism', label: 'Realism', detail: 'detailed' },
  { id: 'micro-realism', label: 'Micro-realism', detail: 'detailed' },
  { id: 'lettering', label: 'Lettering', detail: 'simple' },
  { id: 'minimalist', label: 'Minimalist', detail: 'simple' },
  { id: 'japanese', label: 'Irezumi (Japanese)', detail: 'detailed' },
  { id: 'watercolor', label: 'Watercolor', detail: 'typical' },
  { id: 'geometric', label: 'Geometric', detail: 'typical' },
  { id: 'other', label: 'Something else', detail: 'typical' },
];

/** US shop pages read on READ_ON: what each prints for an hour and a day. */
export const SHOP_RATES = [
  { source: 'aloha', hourly: '$160 shop rate; artists $140 to $250', day: 'half-day and full-day flat rates, no figure printed' },
  { source: 'darksister', hourly: 'not listed; small tattoo (2 h 30 min) $80 to $300', day: 'full day (6 h 30 min) $800 to $1,000; half day $350 to $750' },
  { source: 'studio28', hourly: '$200', day: 'not listed' },
  { source: 'studiocity', hourly: '$200', day: '6 hours $1,000' },
  { source: 'sellwood', hourly: '$150', day: 'not listed' },
  { source: 'tattoolicious', hourly: '$200 standard average', day: '$1,000 to $2,000' },
  { source: 'fattys', hourly: 'at least $200 an hour for tattoos of 7 hours or more', day: 'not listed' },
];

// ---------------------------------------------------------------------------
// Mexico, pesos. Two national guides, read on MX_READ_ON, as the US side uses
// several: the calculator takes the middle of the two (the median of their low
// ends to the median of their high ends; with two guides, halfway between).
//
// Cronoshare (`sizes`, `back`, `floors`) prints a plain range and an "a color"
// range per size, so nothing is computed for colour here. Its arm and
// small-or-medium back prices have no colour split (`any`); its whole-back
// price is printed for colour only. It gives no size in centimetres.
//
// Finan.mx (`finan`) prints one range per size in centimetres with no colour
// split: "Mini / Micro (2 a 5 cm)" $800 – $1,800, "Mediano (6 a 15 cm)"
// $2,000 – $5,000, "Grande (16 a 30 cm)" $6,000 – $12,000 (its examples
// include "Media manga"), and "Proyecto Extenso (Manga / Espalda)"
// $15,000 – $35,000+. Its 6 to 15 cm row covers both our small and medium
// sizes, and its 16 to 30 cm row both large and half sleeve.
//
// Por Amor al Arte is one shop's "from" prices, shown for comparison.

export const MEXICO = {
  // Cronoshare's lowest price, and the low end of Finan.mx's "tarifa mínima que
  // ronda entre los $700 y $1,000 pesos".
  minimum: 700,
  finan: {
    tiny: { as: 'Mini / Micro (2 a 5 cm)', any: [800, 1800] },
    small: { as: 'Mediano (6 a 15 cm)', any: [2000, 5000] },
    medium: { as: 'Mediano (6 a 15 cm)', any: [2000, 5000] },
    large: { as: 'Grande (16 a 30 cm)', any: [6000, 12000] },
    'half-sleeve': { as: 'Grande (16 a 30 cm)', any: [6000, 12000] },
    'full-sleeve': { as: 'Proyecto Extenso (Manga / Espalda)', any: [15000, 35000], plus: true },
  },
  sizes: {
    tiny: { as: 'Tatuaje pequeño', bw: [700, 3000], colour: [900, 3500] },
    small: { as: 'Tatuaje pequeño', bw: [700, 3000], colour: [900, 3500] },
    medium: { as: 'Tatuaje mediano', bw: [1400, 5600], colour: [1600, 7000] },
    large: { as: 'Tatuaje grande', bw: [2500, 8000], colour: [3000, 9000] },
    'half-sleeve': { as: 'Medio brazo', any: [4000, 6000] },
    'full-sleeve': { as: 'Todo el brazo', any: [7000, 9500] },
  },
  // Cronoshare's back prices, used in place of the size table when the
  // placement is the back. It prints none for a large back piece, so that
  // size keeps the table's "Tatuaje grande", and a half sleeve keeps "Medio brazo".
  back: {
    tiny: { as: 'Espalda, tatuaje pequeño o mediano', any: [800, 1600] },
    small: { as: 'Espalda, tatuaje pequeño o mediano', any: [800, 1600] },
    medium: { as: 'Espalda, tatuaje pequeño o mediano', any: [800, 1600] },
    'full-sleeve': { as: 'Toda la espalda', colour: [2000, 5000] },
  },
  // Placement prices that Cronoshare prints. The calculator never shows less
  // than the figure for the spot. It prints nothing for elbows, knees, ribs or
  // the head beyond face and neck.
  floors: {
    hands: { as: 'Manos y dedos (hands and fingers)', min: 800, text: '$800 MXN' },
    feet: { as: 'Pies (feet)', min: 1200, text: 'from $1,200 MXN' },
    head: { as: 'Cara y cuello (face and neck)', min: 2500, text: 'from $2,500 MXN' },
  },
  placements: [
    { as: 'Toda la espalda (whole back), in colour', text: '$2,000 to $5,000 MXN' },
    { as: 'a small or medium back piece', text: 'about $800 to $1,600 MXN' },
    { as: 'Hombro (shoulder), in colour', text: 'up to about $4,000 MXN' },
    { as: 'Manos y dedos (hands and fingers)', text: '$800 MXN' },
    { as: 'Pies (feet)', text: 'from $1,200 MXN' },
    { as: 'Cara y cuello (face and neck)', text: 'from $2,500 MXN' },
  ],
  shop: [
    { as: 'Tatuaje Mini', text: 'from $1,000 MXN (30 min)' },
    { as: 'Tatuaje Mediano', text: 'from $2,000 MXN (180 min)' },
    { as: 'Tatuaje Grande', text: 'from $5,000 MXN (240 min)' },
  ],
};

/** The Cronoshare figures used for a size and placement in Mexico. */
export function mexicoTier(sizeId, placementId) {
  if (placementId === 'back' && MEXICO.back[sizeId]) return MEXICO.back[sizeId];
  return MEXICO.sizes[sizeId];
}

// ---------------------------------------------------------------------------
// The formula.

export function median(values) {
  const v = values.filter(n => typeof n === 'number').sort((a, b) => a - b);
  if (v.length === 0) return null;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

export function getSize(id) {
  return SIZES.find(s => s.id === id);
}

/** The middle of what the sources print for a size: median low to median high. */
export function typicalRange(size) {
  return {
    low: median(size.quotes.map(q => q.low)),
    high: median(size.quotes.map(q => q.high)),
  };
}

/** Lowest low and highest high that any source prints for a size. */
export function fullSpread(size) {
  const highs = size.quotes.map(q => q.high).filter(n => typeof n === 'number');
  return {
    low: Math.min(...size.quotes.map(q => q.low)),
    high: Math.max(...highs),
    openEnded: size.quotes.some(q => q.plus || q.high === null),
  };
}

function roundTo(n, step) {
  return Math.round(n / step) * step;
}

function detailPart(range, detailId) {
  const part = (DETAILS.find(d => d.id === detailId) || DETAILS[1]).part;
  const mid = (range.low + range.high) / 2;
  if (part === 'low') return { low: range.low, high: mid };
  if (part === 'high') return { low: mid, high: range.high };
  return { ...range };
}

/**
 * The calculator. Steps, in order, each one shown to the reader:
 * 1. the size's typical range (median of the sources' lows and highs; in
 *    Mexico, of Cronoshare's figure for the ink and spot and Finan.mx's);
 * 2. detail: simple keeps the lower half, detailed the upper half;
 * 3. colour: low end +15%, high end +30% (US only; in Mexico, Cronoshare's
 *    own colour range is used, and Finan.mx prints no colour split);
 * 4. never under the shop minimum for the spot (in Mexico, Cronoshare's
 *    lowest price or its printed figure for the spot, whichever is higher);
 * 5. rounded to the nearest $10 (MX$50).
 */
export function estimate({ size: sizeId, placement: placementId, detail = 'typical', colour = false, region = 'us' }) {
  const size = getSize(sizeId) || SIZES[1];
  const placement = PLACEMENTS.find(p => p.id === placementId) || PLACEMENTS[0];
  const steps = [];

  if (region === 'mx') {
    const mx = mexicoTier(size.id, placement.id);
    // Which of Cronoshare's figures is used: the one for the ink picked, else
    // its figure with no colour split, else the only one it prints.
    const ink = colour
      ? (mx.colour ? 'colour' : mx.any ? 'any' : 'bw')
      : (mx.bw ? 'bw' : mx.any ? 'any' : 'colour');
    const fin = MEXICO.finan[size.id];
    const quotes = [
      { source: 'cronoshare', as: mx.as, low: mx[ink][0], high: mx[ink][1], ink },
      { source: 'finan', as: fin.as, low: fin.any[0], high: fin.any[1], ink: 'any', plus: Boolean(fin.plus) },
    ];
    const base = { low: median(quotes.map(q => q.low)), high: median(quotes.map(q => q.high)) };
    steps.push({ id: 'base', range: { ...base } });
    const detailed = detailPart(base, detail);
    steps.push({ id: 'detail', range: { ...detailed } });
    const spot = MEXICO.floors[placement.id] || null;
    const floor = Math.max(MEXICO.minimum, spot ? spot.min : 0);
    let low = Math.max(detailed.low, floor);
    let high = Math.max(detailed.high, floor);
    steps.push({ id: 'minimum', range: { low, high }, floor });
    low = roundTo(low, 50);
    high = roundTo(high, 50);
    return {
      region: 'mx',
      currency: 'MXN',
      size,
      placement,
      low,
      high,
      steps,
      floor,
      floorSource: spot,
      ink,
      colourApplied: ink === 'colour',
      colourMissing: Boolean(colour && !mx.colour),
      colourOnly: !colour && ink === 'colour',
      sourceTier: mx.as,
      mxTier: mx,
      quotes,
      openEnded: quotes.some(q => q.plus),
    };
  }

  const base = typicalRange(size);
  steps.push({ id: 'base', range: { ...base } });
  let r = detailPart(base, detail);
  steps.push({ id: 'detail', range: { ...r } });
  if (colour) {
    r = { low: r.low * (1 + COLOUR.lowPct / 100), high: r.high * (1 + COLOUR.highPct / 100) };
    steps.push({ id: 'colour', range: { ...r } });
  }
  const floor = placement.hard ? MINIMUMS.hard : MINIMUMS.standard;
  r = { low: Math.max(r.low, floor), high: Math.max(r.high, floor) };
  steps.push({ id: 'minimum', range: { ...r }, floor });
  return {
    region: 'us',
    currency: 'USD',
    size,
    placement,
    low: roundTo(r.low, 10),
    high: roundTo(r.high, 10),
    steps,
    floor,
    colourApplied: Boolean(colour),
    colourMissing: false,
  };
}

/**
 * The region a link asks the calculator to open in: "?region=mx" (or "MX")
 * opens it on México (MXN), so the Spanish cost post can link straight to
 * peso prices. Anything else, or nothing, leaves the default (null).
 */
export function regionFromQuery(search) {
  const value = new URLSearchParams(search || '').get('region');
  const region = (value || '').toLowerCase();
  return region === 'mx' || region === 'us' ? region : null;
}

export function money(n, currency = 'USD') {
  const s = Math.round(n).toLocaleString('en-US');
  return currency === 'MXN' ? `MX$${s}` : `$${s}`;
}

export function rangeText(low, high, currency = 'USD') {
  return `${money(low, currency)} to ${money(high, currency)}`;
}

// ---------------------------------------------------------------------------
// FAQ: shown on the page and in its FAQPage JSON-LD from this one list, so the
// two always match word for word. Numbers come from the data above.

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

export function costFaq() {
  const t = id => typicalRange(getSize(id));
  const tiny = estimate({ size: 'tiny', placement: 'arm' });
  const tinyMid = t('tiny');
  const small = t('small');
  const sleeve = t('full-sleeve');
  const sleeveSpread = fullSpread(getSize('full-sleeve'));
  const half = t('half-sleeve');
  const n = new Set(SIZES.flatMap(s => s.quotes.map(q => q.source))).size;
  return [
    {
      q: 'How much does a small tattoo cost?',
      a: `For a tiny tattoo under 2 inches, the calculator shows ${rangeText(tiny.low, tiny.high)}: the middle of the US guides' printed ranges is ${rangeText(tinyMid.low, tinyMid.high)}, and the low end is lifted to the usual $100 shop minimum. For a small one of 2 to 4 inches, the middle is ${rangeText(small.low, small.high)}. Shop minimums are $100 at five of the seven shops whose minimum we read, and some ask more for hard spots, like $150 at Fatty's Tattoos & Piercings for hands, fingers, feet, neck, face, elbows and knees.`,
    },
    {
      q: 'How much does a full sleeve tattoo cost?',
      a: `The middle of the printed ranges is ${rangeText(sleeve.low, sleeve.high)} for a full sleeve or back piece, and ${rangeText(half.low, half.high)} for a half sleeve. The guides disagree a lot here: their low ends start at ${money(sleeveSpread.low)}, and the highest top end printed is ${money(sleeveSpread.high)} or more. Big pieces are usually done over several sessions, often at a day rate; the shop pages we read list full days from $800 to $2,000.`,
    },
    {
      q: 'Does a colour tattoo cost more than black and grey?',
      a: `Usually, because colour takes longer to pack and blend. Two guides put the extra at ${COLOUR.quotes[0].low} to ${COLOUR.quotes[0].high} percent and ${COLOUR.quotes[1].low} to ${COLOUR.quotes[1].high} percent, so the calculator adds ${COLOUR.lowPct}% to the low end and ${COLOUR.highPct}% to the high end when you pick colour. Airtasker's guide prints a wider gap in hourly terms: $100 to $200 an hour for black and grey against $150 to $300 for colour.`,
    },
    {
      q: 'Do hand, finger, neck or face tattoos cost more?',
      a: `They often carry a higher minimum. Fatty's Tattoos & Piercings lists $150 for the head, face, neck, elbows, knees, hands, fingers and feet against a $100 base, and Aloha Tattoos in Murray, Utah lists $120 to $150 for harder areas. The calculator uses $150 as the floor for those spots. We found no source that prints a percentage for placement, so above the minimum the range is the same.`,
    },
    {
      q: 'How does this tattoo cost calculator work?',
      a: `It uses no AI and no made-up averages. For each size it takes the price ranges printed by ${WORDS[n] || n} US price guides we read on December 13, 2026, and shows the middle of them: the median of the low ends to the median of the high ends. Simple work keeps the lower half and detailed work the upper half. Colour adds 15% to the low end and 30% to the high end. The result never drops below the shop minimum. Every source is linked on the page.`,
    },
    {
      q: 'Is this the price I will pay?',
      a: 'No. It is a range to budget with, not a quote. Your artist sets the price from your design, size, placement and their own rate, and shops such as Studio 28 and Studio City take a deposit to book. In the Tatulogue app you can search artists by style and location, go through their portfolios and message them to ask for a quote.',
    },
  ];
}
