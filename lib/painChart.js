// The tattoo pain chart at /tattoo-pain-chart.
//
// Plain JavaScript so tests/painChart.test.mjs can import it with Node.
//
// Every rating here was read on READ_ON from the public page named beside it,
// and is written down as the page prints it: a number out of 10 where the page
// prints one, else the group the page puts the spot in. Nothing is invented.
// The chart only sorts each rating into a lower, middle or higher vote and
// takes the middle (median) of the votes for a spot. To update: re-read the
// pages, change the ratings and READ_ON together, and run `npm test`.

import { PAIN_PAINTS } from './chartColours.js';

export const READ_ON = '2026-12-14';

/** Where each rating or fact comes from. `kind` is how the page reads to a visitor. */
export const SOURCES = {
  healthline: {
    name: 'Healthline',
    title: 'Tattoo Pain Chart: Pain Level by Location and Why',
    kind: 'health publisher, medically reviewed',
    dated: 'updated December 23, 2024',
    scale: 'two groups: "high to severe" and "low to moderate"',
    href: 'https://www.healthline.com/health/body-modification/pain-tattoos-chart',
  },
  mnt: {
    name: 'Medical News Today',
    title: 'Do tattoos hurt? What it feels like, areas, pain relief, and more',
    kind: 'health publisher, medically reviewed',
    dated: 'updated February 14, 2023',
    scale: 'two groups: "may be more painful" and "seem to hurt less"',
    href: 'https://www.medicalnewstoday.com/articles/do-tattoos-hurt',
  },
  removery: {
    name: 'Removery',
    title: 'Tattoo Pain Chart: Pain Level of Tattoo by Body Part',
    kind: 'tattoo removal company, medically reviewed',
    dated: 'updated April 8, 2024',
    scale: 'a pain level out of 10',
    href: 'https://removery.com/blog/tattoo-pain-chart/',
  },
  zensa: {
    name: 'Zensa',
    title: 'Tattoo Pain Chart & Guide To The Least & Most Painful Tattoo Spots',
    kind: 'numbing cream maker',
    dated: 'June 18, 2026',
    scale: 'a score or range out of 10',
    href: 'https://www.zensaskincare.com/en-us/blogs/news/tattoo-pain-scale-least-to-most-painful-spots',
  },
  kingpin: {
    name: 'Kingpin Tattoo Supply',
    title: 'Tattoo Pain Chart: Understanding Pain Levels, Pain Management, and Placement',
    kind: 'tattoo supplier',
    dated: 'July 19, 2024',
    scale: 'three groups: least, moderately and most painful',
    href: 'https://kingpintattoosupply.com/blogs/news/the-tattoo-pain-chart',
  },
  witkos: {
    name: 'Witkoś and Hartman-Petrycka (2020)',
    title: 'Gender Differences in Subjective Pain Perception during and after Tattooing',
    kind: 'peer-reviewed study, Int. J. Environ. Res. Public Health',
    dated: 'December 17, 2020',
    scale: 'survey of 1,092 tattooed adults in Poland, pain scored 0 to 10',
    href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7767267/',
  },
};

/** The sources that rate body spots (the study does not). */
export const RATING_SOURCES = ['healthline', 'mnt', 'removery', 'zensa', 'kingpin'];

/**
 * How a printed rating becomes a vote:
 * - a number out of 10 (a range counts by its middle): under 5 is lower,
 *   5 to 7 is middle, 7.5 and up is higher;
 * - a page's own groups: its least painful group is lower, its most painful
 *   group is higher, and a group in between is middle.
 */
export const VOTE_RULE = { middleFrom: 5, higherFrom: 7.5 };

export const VOTES = { lower: 1, middle: 2, higher: 3 };

/**
 * The five levels a spot can land on: the median of 1-3 votes, in half steps.
 * paint is the level's colour on the map, the key and the badge: the brand
 * blue, lighter at each level, then white, then the orange-to-red gradient for
 * high (lib/chartColours.js, where each value comes from). It can be a CSS
 * gradient, so draw it with paintStyle() or svgFill(), never as a plain colour.
 */
export const LEVELS = [
  { median: 1, n: 1, id: 'low', label: 'Low', paint: PAIN_PAINTS.low },
  { median: 1.5, n: 2, id: 'low-moderate', label: 'Low to moderate', paint: PAIN_PAINTS['low-moderate'] },
  { median: 2, n: 3, id: 'moderate', label: 'Moderate', paint: PAIN_PAINTS.moderate },
  { median: 2.5, n: 4, id: 'moderate-high', label: 'Moderate to high', paint: PAIN_PAINTS['moderate-high'] },
  { median: 3, n: 5, id: 'high', label: 'High', paint: PAIN_PAINTS.high },
];

/** The reasons the sources give, as short tags. */
export const REASONS = {
  bone: 'Bone close under the skin',
  nerves: 'Lots of nerve endings',
  thin: 'Thin skin',
  padding: 'Fat or muscle padding',
  fewerNerves: 'Fewer nerve endings',
  thick: 'Thicker skin',
};

// Shorthands for a page's groups, as each page prints them.
const H_HIGH = { source: 'healthline', group: 'higher', as: '"high to severe" group' };
const H_LOW = { source: 'healthline', group: 'lower', as: '"low to moderate" group' };
const M_HIGH = { source: 'mnt', group: 'higher', as: '"may be more painful"' };
const M_LOW = { source: 'mnt', group: 'lower', as: '"seem to hurt less"' };
const K_LOW = { source: 'kingpin', group: 'lower', as: '"Least Painful Areas"' };
const K_MID = { source: 'kingpin', group: 'middle', as: '"Moderately Painful Areas"' };
const K_HIGH = { source: 'kingpin', group: 'higher', as: '"Most Painful Areas"' };
const r = (score, heading) => ({ source: 'removery', score, as: `${heading}: Pain Level ${score}` });
const z = (score, heading) => ({
  source: 'zensa',
  score,
  as: `${heading}: ${Array.isArray(score) ? score.join('-') : score}/10`,
});

/**
 * Body spots. `views` says where the spot is drawn on the body map; `area`
 * groups the list on phones. `why` says, in our words, what the sources give
 * as the reason, and names them; `reasons` are the tags for it.
 */
export const SPOTS = [
  {
    id: 'head',
    label: 'Head and face',
    area: 'Head and neck',
    views: ['front', 'back'],
    ratings: [{ ...H_HIGH, as: '"high to severe" group, as "skull"' }, { ...M_HIGH, as: '"may be more painful", as "the head, neck, and face"' }],
    reasons: ['nerves', 'thin', 'bone'],
    why: 'Healthline lists the skull, and Medical News Today the head, neck and face, in their more painful groups. Neither gives a reason for this spot alone: their reasons for the whole group are nerve endings, bone with little fat over it, or thin skin.',
  },
  {
    id: 'neck',
    label: 'Neck',
    area: 'Head and neck',
    views: ['front', 'back'],
    ratings: [{ ...H_HIGH, as: '"high to severe" group, as "neck"' }, { ...M_HIGH, as: '"may be more painful", as "the head, neck, and face"' }],
    reasons: ['nerves', 'thin'],
    why: 'Healthline and Medical News Today both put the neck in their more painful group, for the same group reasons: nerve endings and thin skin with little fat.',
  },
  {
    id: 'collarbone',
    label: 'Collarbone',
    area: 'Chest and stomach',
    views: ['front'],
    ratings: [z([9, 10], 'Collarbone & Shoulder Blade')],
    reasons: ['bone'],
    why: 'Zensa puts the collarbone near the very top when the work sits right over the bone, where there is little to no fat. Removery also singles out the collarbone area as sensitive in its chest section.',
  },
  {
    id: 'chest',
    label: 'Chest',
    area: 'Chest and stomach',
    views: ['front'],
    ratings: [{ ...H_LOW, as: '"low to moderate" group, as "chest"' }, r(10, 'Chest'), { ...K_MID, as: '"Moderately Painful Areas", as "Chest"' }],
    reasons: ['padding', 'bone'],
    why: 'The sources disagree. Healthline puts the chest in its less painful group; Kingpin calls it quite painful for people with less muscle or fat there; Removery rates it 10 and points to the collarbone area.',
  },
  {
    id: 'sternum',
    label: 'Sternum',
    area: 'Chest and stomach',
    views: ['front'],
    ratings: [r(8, 'Sternum'), z([7, 8], 'Sternum (& Underboob)')],
    reasons: ['bone', 'thin'],
    why: 'The sternum is the breastbone. Zensa says the skin is thin, with little to no fat or muscle to cushion it, and Removery says some people find it a sensitive area.',
  },
  {
    id: 'ribs',
    label: 'Ribs',
    area: 'Chest and stomach',
    views: ['front'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "rib cage"' },
      { ...M_HIGH, as: '"may be more painful", as "the rib cage"' },
      r(10, 'Ribcage'),
      z(9, 'Ribcage'),
      { ...K_HIGH, as: '"Most Painful Areas", as "Ribcage"' },
    ],
    reasons: ['bone', 'thin', 'nerves'],
    why: 'One of three spots, with the hands and feet, that all five sources put at the top. Removery says the bones lie just under the surface with nerves close to the skin; Zensa and Kingpin point to thin skin over bone with little fat or muscle to cushion it.',
  },
  {
    id: 'armpit',
    label: 'Armpit',
    area: 'Arms and hands',
    views: ['front'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "armpit and inner bicep"' },
      { ...M_HIGH, as: '"may be more painful", as "the armpits"' },
      z([9, 10], 'Armpit'),
    ],
    reasons: ['nerves', 'thin'],
    why: 'Zensa says the armpit combines delicate skin with a high volume of nerve endings, and both health publishers put it in their more painful group.',
  },
  {
    id: 'stomach',
    label: 'Stomach',
    area: 'Chest and stomach',
    views: ['front'],
    ratings: [{ ...H_HIGH, as: '"high to severe" group, as "stomach"' }, r(6, 'Stomach'), z([5, 7], 'Stomach')],
    reasons: ['padding'],
    why: 'Removery says the stomach has more cushioning from fat or muscle than many other spots, and Zensa that it has no bony areas. Healthline still puts it in its more painful group.',
  },
  {
    id: 'hip',
    label: 'Hip',
    area: 'Hips and legs',
    views: ['front'],
    ratings: [z([7, 8], 'Hip')],
    reasons: ['bone', 'nerves'],
    why: 'Zensa says hip tattoos sit over bone in an area rich with nerve endings.',
  },
  {
    id: 'groin',
    label: 'Groin',
    area: 'Hips and legs',
    views: ['front'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "groin and inner thigh"' },
      { ...M_HIGH, as: '"may be more painful", as "the groin"' },
      z([9, 10], 'Groin & Private Area'),
    ],
    reasons: ['nerves', 'thin'],
    why: 'Zensa says the groin combines delicate skin with a high concentration of nerve endings, and both health publishers put it in their more painful group.',
  },
  {
    id: 'shoulder',
    label: 'Shoulder',
    area: 'Arms and hands',
    views: ['front', 'back'],
    ratings: [
      { ...H_LOW, as: '"low to moderate" group, as "upper arm and shoulder"' },
      { ...M_LOW, as: '"seem to hurt less", as "the shoulders"' },
      r(5, 'Shoulder'),
      z([3, 4], 'Outer Arm / Upper Bicep or Shoulder'),
      { ...K_MID, as: '"Moderately Painful Areas", as "Shoulders and Back"' },
    ],
    reasons: ['padding', 'fewerNerves'],
    why: 'Removery says the shoulder has more cushioning and fewer nerve endings than most spots, and Zensa that the outer arm and shoulder carry some fat or muscle.',
  },
  {
    id: 'shoulder-blade',
    label: 'Shoulder blade',
    area: 'Back',
    views: ['back'],
    ratings: [z([9, 10], 'Collarbone & Shoulder Blade')],
    reasons: ['bone'],
    why: 'Zensa rates the shoulder blade near the very top when the work sits right over the bone, where there is little to no fat. The rest of the upper back rates much lower.',
  },
  {
    id: 'upper-arm',
    label: 'Outer upper arm',
    area: 'Arms and hands',
    views: ['front', 'back'],
    ratings: [
      { ...H_LOW, as: '"low to moderate" group, as "upper arm and shoulder"' },
      r(6.5, 'Outer Bicep'),
      z([3, 4], 'Outer Arm / Upper Bicep or Shoulder'),
      { ...K_LOW, as: '"Least Painful Areas", as "Upper Arm"' },
    ],
    reasons: ['padding'],
    why: 'Removery says the outer bicep has a fair amount of cushioning over the bone, and Zensa that the outer upper arm carries some fat or muscle that helps.',
  },
  {
    id: 'inner-arm',
    label: 'Inner bicep',
    area: 'Arms and hands',
    views: ['front'],
    ratings: [{ ...H_HIGH, as: '"high to severe" group, as "armpit and inner bicep"' }, z(6, 'Inner Bicep')],
    reasons: ['thin', 'nerves'],
    why: 'Zensa says the inner arm has thinner skin, more nerve endings and less muscle than the outer bicep right next to it.',
  },
  {
    id: 'elbow',
    label: 'Elbow and inner elbow',
    area: 'Arms and hands',
    views: ['front', 'back'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "inner or outer elbow"' },
      r(10, 'Elbow'),
      z([7, 8], 'Elbow'),
    ],
    reasons: ['bone', 'thin'],
    why: 'Removery says the bone lies directly beneath the skin at the elbow, and Zensa that it is bony, with very little flesh and thin skin.',
  },
  {
    id: 'forearm',
    label: 'Forearm',
    area: 'Arms and hands',
    views: ['front', 'back'],
    ratings: [
      { ...H_LOW, as: '"low to moderate" group, as "forearm"' },
      { ...M_LOW, as: '"seem to hurt less", as "the forearms"' },
      r(7, 'Forearms'),
      z([2, 3], 'Forearm'),
      { ...K_MID, as: '"Moderately Painful Areas", as "Forearms"' },
    ],
    reasons: ['padding', 'fewerNerves'],
    why: 'Zensa calls the forearm fairly fleshy, with little bone or nerve endings beneath it. Removery disagrees and rates it 7, saying it can be surprisingly painful because of the radial nerve that runs through it.',
  },
  {
    id: 'wrist',
    label: 'Wrist',
    area: 'Arms and hands',
    views: ['front', 'back'],
    ratings: [{ ...H_HIGH, as: '"high to severe" group, as "wrist, palm, and finger"' }, z(6, 'Wrist')],
    reasons: ['nerves', 'thin'],
    why: 'Zensa says the outer wrist is more comfortable than the inner wrist, where nerve endings are dense and the skin is thin.',
  },
  {
    id: 'hands',
    label: 'Hands and fingers',
    area: 'Arms and hands',
    views: ['front', 'back'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "wrist, palm, and finger"' },
      { ...M_HIGH, as: '"may be more painful", as "the fingers, hands, toes, and feet"' },
      r(10, 'Hands and Feet'),
      z(8, 'Hand & Finger'),
      { ...K_HIGH, as: '"Most Painful Areas", as "Hands and Feet"' },
    ],
    reasons: ['bone', 'thin'],
    why: 'Removery says the hands have a lot of fine bones close to the skin, and Zensa points to thin skin over a bony structure.',
  },
  {
    id: 'spine',
    label: 'Spine',
    area: 'Back',
    views: ['back'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "skull, neck, and spine"' },
      { ...M_HIGH, as: '"may be more painful", as "the spine"' },
      z(9, 'Spine'),
      { ...K_HIGH, as: '"Most Painful Areas", as "Spine"' },
    ],
    reasons: ['bone', 'nerves'],
    why: 'Kingpin says the spine is directly over the bone and packed with nerve endings, and Zensa that it is bony and full of nerve endings.',
  },
  {
    id: 'upper-back',
    label: 'Upper back',
    area: 'Back',
    views: ['back'],
    ratings: [
      { ...H_LOW, as: '"low to moderate" group, as "back"' },
      { ...M_LOW, as: '"seem to hurt less", as "the back"' },
      r(4, 'Upper and Lower Back'),
      z(5, 'Upper or Lower Back'),
      { ...K_MID, as: '"Moderately Painful Areas", as "Shoulders and Back"' },
    ],
    reasons: ['fewerNerves', 'thick'],
    why: 'Removery and Zensa both say the back has fewer nerve endings and thicker skin than most spots. The spine and shoulder blades are the exceptions.',
  },
  {
    id: 'lower-back',
    label: 'Lower back',
    area: 'Back',
    views: ['back'],
    ratings: [
      { ...H_LOW, as: '"low to moderate" group, as "back"' },
      { ...M_LOW, as: '"seem to hurt less", as "the back"' },
      r(4, 'Upper and Lower Back'),
      z(5, 'Upper or Lower Back'),
      { ...K_MID, as: '"Moderately Painful Areas", as "Shoulders and Back"' },
    ],
    reasons: ['fewerNerves', 'thick'],
    why: 'The same sources rate the upper and lower back together: fewer nerve endings and fairly thick skin, say Removery and Zensa.',
  },
  {
    id: 'buttocks',
    label: 'Buttocks',
    area: 'Hips and legs',
    views: ['back'],
    ratings: [{ ...M_LOW, as: '"seem to hurt less", as "the buttocks"' }, z(8, 'Buttocks')],
    reasons: ['padding', 'nerves'],
    why: 'The sources disagree. Medical News Today lists the buttocks among spots that seem to hurt less; Zensa rates them 8, saying they hold a high concentration of nerve endings.',
  },
  {
    id: 'outer-thigh',
    label: 'Outer thigh',
    area: 'Hips and legs',
    views: ['front'],
    ratings: [
      { ...H_LOW, as: '"low to moderate" group, as "outer thigh"' },
      { ...M_LOW, as: '"seem to hurt less", as "the outer and upper thighs"' },
      r(2, 'Upper Outer Thigh'),
      z([4, 5], 'Outer Thigh'),
      { ...K_LOW, as: '"Least Painful Areas", as "Thighs"' },
    ],
    reasons: ['padding', 'fewerNerves'],
    why: 'The lowest score any source prints. Removery says the upper outer thigh has few nerve endings and a lot of padding from fat, and every source puts it in its least painful group.',
  },
  {
    id: 'inner-thigh',
    label: 'Inner thigh',
    area: 'Hips and legs',
    views: ['front'],
    ratings: [{ ...H_HIGH, as: '"high to severe" group, as "groin and inner thigh"' }],
    reasons: ['thin', 'nerves'],
    why: 'Healthline puts the inner thigh with the groin in its more painful group, and Zensa says a piece on the inner thigh hurts more than one over the quad muscles.',
  },
  {
    id: 'knee',
    label: 'Knee',
    area: 'Hips and legs',
    views: ['front'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "kneecap or behind the knees"' },
      { ...M_HIGH, as: '"may be more painful", as "the knees"' },
      r(8, 'Knees'),
      z(9, 'Knee / Knee Ditch'),
    ],
    reasons: ['thin'],
    why: 'All four sources that rate the knee put it in their more painful group. Zensa points to the thin skin there, and Healthline names the kneecap and the back of the knee alike.',
  },
  {
    id: 'back-of-knee',
    label: 'Back of the knee',
    area: 'Hips and legs',
    views: ['back'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "kneecap or behind the knees"' },
      r(8, 'Knees'),
      z(9, 'Knee / Knee Ditch'),
    ],
    reasons: ['nerves', 'thin'],
    why: 'Removery says the back of the knee is highly sensitive because it has more nerve endings, and Zensa points to the thin skin of the knee ditch.',
  },
  {
    id: 'calf',
    label: 'Calf',
    area: 'Hips and legs',
    views: ['back'],
    ratings: [
      { ...H_LOW, as: '"low to moderate" group, as "calf"' },
      r(10, 'Calves'),
      z(6, 'Calf'),
      { ...K_LOW, as: '"Least Painful Areas", as "Calves"' },
    ],
    reasons: ['padding', 'nerves'],
    why: 'The sources disagree most here. Kingpin says the calf has a decent amount of muscle to cushion the needle; Removery rates it 10 and says the back of the calf is much more painful than the side, with many more nerve endings.',
  },
  {
    id: 'shin',
    label: 'Shin',
    area: 'Hips and legs',
    views: ['front'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "shin"' },
      { ...M_HIGH, as: '"may be more painful", as "the ankles and shins"' },
      r(10, 'Ankles and Shins'),
      z(9, 'Shin, Ankle & Foot'),
    ],
    reasons: ['bone', 'thin'],
    why: 'Zensa says the shins are very bony, with ultra-thin skin and almost no fat over the bone.',
  },
  {
    id: 'ankle',
    label: 'Ankle',
    area: 'Hips and legs',
    views: ['front', 'back'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "ankle, foot, and toe"' },
      { ...M_HIGH, as: '"may be more painful", as "the ankles and shins"' },
      r(10, 'Ankles and Shins'),
      z(9, 'Shin, Ankle & Foot'),
    ],
    reasons: ['bone', 'thin', 'nerves'],
    why: 'Zensa says the ankles are very bony, with ultra-thin skin, several nerve endings and almost no fat over the bone.',
  },
  {
    id: 'feet',
    label: 'Feet and toes',
    area: 'Hips and legs',
    views: ['front', 'back'],
    ratings: [
      { ...H_HIGH, as: '"high to severe" group, as "ankle, foot, and toe"' },
      { ...M_HIGH, as: '"may be more painful", as "the fingers, hands, toes, and feet"' },
      r(10, 'Hands and Feet'),
      z(9, 'Shin, Ankle & Foot'),
      { ...K_HIGH, as: '"Most Painful Areas", as "Hands and Feet"' },
    ],
    reasons: ['bone', 'thin', 'nerves'],
    why: 'Removery says the feet have a lot of fine bones close to the skin, and Zensa adds ultra-thin skin, several nerve endings and almost no fat over the bone.',
  },
];

export const AREAS = ['Head and neck', 'Chest and stomach', 'Arms and hands', 'Back', 'Hips and legs'];

export function getSpot(id) {
  return SPOTS.find(s => s.id === id) || null;
}

/** A printed rating as a lower (1), middle (2) or higher (3) vote. */
export function vote(rating) {
  if (rating.group) return VOTES[rating.group];
  const n = Array.isArray(rating.score) ? (rating.score[0] + rating.score[1]) / 2 : rating.score;
  if (n >= VOTE_RULE.higherFrom) return VOTES.higher;
  if (n >= VOTE_RULE.middleFrom) return VOTES.middle;
  return VOTES.lower;
}

export function median(nums) {
  const xs = nums.filter(n => typeof n === 'number').sort((a, b) => a - b);
  if (xs.length === 0) return null;
  const mid = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2;
}

/** The spot's level: the median of its votes, as one of LEVELS. */
export function levelOf(spot) {
  const m = median(spot.ratings.map(vote));
  return LEVELS.find(l => l.median === m) || null;
}

/** Lowest and highest number out of 10 that any source prints for the spot. */
export function scoreSpread(spot) {
  const nums = spot.ratings.flatMap(rt => (rt.score === undefined ? [] : [].concat(rt.score)));
  if (nums.length === 0) return null;
  return { low: Math.min(...nums), high: Math.max(...nums) };
}

/** True when the sources that rate a spot don't all give the same vote. */
export function disagree(spot) {
  return new Set(spot.ratings.map(vote)).size > 1;
}

/** Spots from most to least painful; ties keep the order of SPOTS. */
export function rankedSpots() {
  return SPOTS.map((s, i) => ({ s, i, m: levelOf(s).median }))
    .sort((a, b) => b.m - a.m || b.s.ratings.length - a.s.ratings.length || a.i - b.i)
    .map(x => x.s);
}

/** Every source that rates the spot puts it in the same group. */
export function unanimous(spot, group) {
  return spot.ratings.length >= 3 && spot.ratings.every(rt => vote(rt) === VOTES[group]);
}

function readOnWords() {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${READ_ON}T00:00:00Z`),
  );
}

function listWords(items) {
  if (items.length <= 1) return items.join('');
  // A serial comma when an item has its own "and" (hands and fingers).
  const comma = items.length > 2 && items.some(i => / and /.test(i)) ? ',' : '';
  return `${items.slice(0, -1).join(', ')}${comma} and ${items[items.length - 1]}`;
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// ---------------------------------------------------------------------------
// FAQ: shown on the page and in its FAQPage JSON-LD from this one list, so the
// two always match word for word. Spot names and numbers come from the data.

export function painFaq() {
  const allFive = SPOTS.filter(s => s.ratings.length === RATING_SOURCES.length && unanimous(s, 'higher'));
  const alsoTop = SPOTS.filter(s => unanimous(s, 'higher') && !allFive.includes(s));
  const bottom = SPOTS.filter(s => unanimous(s, 'lower'));
  const low = SPOTS.filter(s => levelOf(s).id === 'low' && !bottom.includes(s));
  const words = list => listWords(list.map(s => `the ${s.label.toLowerCase()}`));
  const nums = SPOTS.flatMap(s => {
    const sp = scoreSpread(s);
    return sp ? [sp.low, sp.high] : [];
  });
  const lowest = Math.min(...nums);
  const highest = Math.max(...nums);
  const at = n => SPOTS.filter(s => scoreSpread(s)?.low === n || scoreSpread(s)?.high === n);
  return [
    {
      q: 'What is the most painful place to get a tattoo?',
      a: `All five pain charts we read put the same ${WORDS[allFive.length]} spots in their most painful group: ${words(allFive)}. Every chart that rates them also puts ${words(alsoTop)} in its more painful group. The reasons the sources give are bone close under the skin, thin skin and lots of nerve endings.`,
    },
    {
      q: 'What is the least painful place to get a tattoo?',
      a: `${words(bottom).replace(/^t/, 'T')} is the one spot every source puts in its least painful group, and Removery gives it the lowest number any source prints: 2 out of 10. The other spots that come out low on this chart are ${words(low)}. The sources point to fat or muscle padding, fewer nerve endings or thicker skin there.`,
    },
    {
      q: 'How bad does a tattoo hurt on a scale of 1 to 10?',
      a: `It depends on the spot and on you. The two sources we read that print numbers go from ${lowest} out of 10, for ${words(at(lowest))}, to ${highest} out of 10, for spots like ${words(at(highest).filter(s => allFive.includes(s)))}. In a 2020 study of 1,092 tattooed adults in Poland, who scored their own pain from 0 to 10, the factors that increased it during tattooing were a higher level of education, time, stress and pain medication taken before the session. The authors count bleeding too, though that result was borderline (p = 0.052).`,
    },
    {
      q: 'Do tattoos hurt more for women than for men?',
      a: 'Not during the tattoo, in the one study we found that asked. A 2020 study by Witkoś and Hartman-Petrycka of 1,092 tattooed adults found no difference between women and men in pain during tattooing. Women did report more pain after it.',
    },
    {
      q: 'How long does tattoo pain last?',
      a: 'Medical News Today says the pain is worst while the needle is going, and that soreness, bruising and swelling can last up to a week, longer if the tattoo gets infected. If the pain lasts or gets worse, see a doctor.',
    },
    {
      q: 'Can I make a tattoo hurt less?',
      a: 'Zensa says to arrive after a full night of sleep and eat a substantial meal; Removery says to eat well and take breaks in a long session; Removery, Zensa and Kingpin all say to skip alcohol: Removery and Zensa because it can thin the blood, Kingpin because it can increase bleeding. Healthline adds that being distracted helps. Kingpin notes that some shops offer numbing creams to put on the skin before tattooing. Our advice: ask your artist before you use any. And if you are nervous, start somewhere with padding.',
    },
    {
      q: 'How is this tattoo pain chart made?',
      a: `No AI and no survey of our own. We read five published tattoo pain charts on ${readOnWords()} and wrote down how each rates every spot. A number under 5 out of 10 counts as a lower vote, 5 to 7 as middle and 7.5 or more as higher; a page that only sorts spots into groups gives the vote of its group. A spot's level is the middle of its votes. Every rating and source is shown on the page.`,
    },
  ];
}
