// The "Which tattoo style suits you?" quiz at /tattoo-style-quiz.
//
// Plain JavaScript so tests/styleQuiz.test.mjs can import it with Node.
//
// Every result is one of the styles that has its own page under
// /tattoo-styles (content/styles/styles.json), and nothing else: the result
// screen links that page. Each answer gives points to the styles it fits; the
// style with the most points wins, and a tie goes to the style that comes
// first in TIE_ORDER. The test walks every possible set of answers and checks
// each one lands on a style with a page, and that every style can be reached.
//
// Each result has its own address (/tattoo-style-quiz/<slug>) with its own
// share title, description and card (public/images/share/quiz/<slug>.jpg,
// made from text, the brand colours and the site's own logo by
// scripts/quiz-share-cards.mjs), so a shared result shows its style.

export const SITE_URL = 'https://tatulogue.com';
export const QUIZ_PATH = '/tattoo-style-quiz';
export const QUIZ_URL = `${SITE_URL}${QUIZ_PATH}`;

/** The /app smart link's src for every app link on the quiz and its results (src/worker.js logs it). */
export const QUIZ_SRC = 'tool_quiz';

export const SHARE_CARD = { width: 1200, height: 630 };

/**
 * The words for each result. `blurb` is the plain description on the result
 * screen; it says no more than the style's own page and its sources do.
 */
export const RESULTS = {
  traditional: {
    name: 'Traditional (Old School)',
    short: 'Traditional',
    tagline: 'Bold lines, a short palette, built to last.',
    blurb:
      'Thick black outlines, a few strong colours and classic images: eagles, roses, swallows, daggers. Simple shapes that still read from across the room twenty years on.',
  },
  'neo-traditional': {
    name: 'Neo-traditional',
    short: 'Neo Traditional',
    tagline: 'Old school structure, richer colour and detail.',
    blurb:
      'The bold outline of traditional work, with finer lines inside it, colour blends and layered shading. Stylised animals, ornate objects and mythic subjects are its home ground.',
  },
  'black-and-grey': {
    name: 'Black & Grey',
    short: 'Black and Grey',
    tagline: 'Soft shading in tones of black.',
    blurb:
      'Shaded in black ink and its greys, from soft and moody to photo-real. It grew out of prison and Chicano tattooing in Los Angeles, and many photo-real portraits are done this way.',
  },
  realism: {
    name: 'Realism',
    short: 'Realism',
    tagline: 'Tattoos that look like real life.',
    blurb:
      'Built from shadow, highlight and contrast so it reads like a photo, in black and grey or in colour. It needs size, time and an artist who has trained in it.',
  },
  portrait: {
    name: 'Portrait',
    short: 'Portrait',
    tagline: 'A face, on skin, done right.',
    blurb:
      'A tattoo of a person, or someone you love, hyper-real or looser and more artsy depending on the artist. A face has nowhere to hide, so the artist’s healed portraits matter most.',
  },
  illustrative: {
    name: 'Illustrative',
    short: 'Illustrative',
    tagline: 'The tattoo that looks drawn, not photographed.',
    blurb:
      'A hand-drawn feel, close to an etching or a print: linework, hatching, stippling and dotwork. Mythical creatures, skulls and storybook scenes all live here.',
  },
  blackwork: {
    name: 'Blackwork',
    short: 'Blackwork',
    tagline: 'Solid black, bold shapes, bare skin on purpose.',
    blurb:
      'Done only in black ink: thick outlines and solid black set against the bare skin between them. Graphic and dark, in black, the most stable tattoo ink there is.',
  },
  'fine-line': {
    name: 'Fine Line',
    short: 'Fine Line',
    tagline: 'Delicate lines, small and personal.',
    blurb:
      'Very fine lines from a single needle or a few small ones: script, botanicals, small line drawings. Subtle and personal, with some sun care and the odd touch-up to keep it crisp.',
  },
};

/** Order for ties: the first of the tied styles wins. */
export const TIE_ORDER = [
  'portrait',
  'fine-line',
  'blackwork',
  'traditional',
  'neo-traditional',
  'illustrative',
  'realism',
  'black-and-grey',
];

/**
 * The questions. Each option's `points` gives points to the styles it fits.
 * Keep option ids stable: they are what a quiz's answers are made of.
 */
export const QUESTIONS = [
  {
    id: 'wall',
    q: 'Which of these would you hang on your wall?',
    options: [
      { id: 'flash', label: 'A flash sheet: eagles, roses, daggers', points: { traditional: 3, 'neo-traditional': 1 } },
      { id: 'photo', label: 'A photograph that looks almost real', points: { realism: 3, portrait: 1, 'black-and-grey': 1 } },
      { id: 'etching', label: 'An old etching or a storybook drawing', points: { illustrative: 3, 'neo-traditional': 1 } },
      { id: 'print', label: 'A bold black graphic print', points: { blackwork: 3 } },
      { id: 'sketch', label: 'A few delicate pencil lines', points: { 'fine-line': 3, illustrative: 1 } },
    ],
  },
  {
    id: 'colour',
    q: 'Colour or no colour?',
    options: [
      { id: 'bright', label: 'Bright and bold: red, yellow, green', points: { traditional: 3, 'neo-traditional': 1 } },
      { id: 'blends', label: 'Rich colour that blends and glows', points: { 'neo-traditional': 3, realism: 2 } },
      { id: 'grey', label: 'Shades of grey', points: { 'black-and-grey': 3, portrait: 1 } },
      { id: 'black', label: 'Black ink only', points: { blackwork: 2, 'fine-line': 1, illustrative: 1 } },
    ],
  },
  {
    id: 'lines',
    q: 'What kind of lines?',
    options: [
      { id: 'thick', label: 'Thick and bold', points: { traditional: 2, blackwork: 2, 'neo-traditional': 1 } },
      { id: 'thin', label: 'Thin and delicate', points: { 'fine-line': 3, illustrative: 1 } },
      { id: 'none', label: 'Hardly any: soft shading instead', points: { realism: 2, 'black-and-grey': 2, portrait: 1 } },
      { id: 'mix', label: 'A bold outline with fine detail inside', points: { 'neo-traditional': 2, illustrative: 2 } },
    ],
  },
  {
    id: 'subject',
    q: 'What do you want it to be of?',
    options: [
      { id: 'face', label: 'A face: someone you love, or an icon', points: { portrait: 6, realism: 1 } },
      { id: 'classic', label: 'A classic symbol: anchor, swallow, heart', points: { traditional: 3 } },
      { id: 'nature', label: 'Animals, flowers, nature', points: { 'neo-traditional': 2, realism: 1, 'black-and-grey': 1 } },
      { id: 'myth', label: 'Something mythical, strange or from a story', points: { illustrative: 3, 'neo-traditional': 1 } },
      { id: 'pattern', label: 'Patterns, shapes, ornament', points: { blackwork: 3 } },
      { id: 'small', label: 'A word, a date or a tiny symbol', points: { 'fine-line': 3 } },
    ],
  },
  {
    id: 'size',
    q: 'How big are you thinking?',
    options: [
      { id: 'tiny', label: 'Tiny: wrist, ankle, behind the ear', points: { 'fine-line': 3 } },
      { id: 'palm', label: 'Palm-sized, on an arm or leg', points: { traditional: 2, illustrative: 1, 'neo-traditional': 1 } },
      { id: 'big', label: 'Big: half sleeve, thigh or back', points: { realism: 2, 'black-and-grey': 2, 'neo-traditional': 1, portrait: 1 } },
      { id: 'cover', label: 'Big and dark: a lot of solid ink', points: { blackwork: 3 } },
    ],
  },
  {
    id: 'vibe',
    q: 'Pick a vibe.',
    options: [
      { id: 'timeless', label: 'Timeless: reads from across the room', points: { traditional: 2, blackwork: 1 } },
      { id: 'moody', label: 'Soft and moody', points: { 'black-and-grey': 3, realism: 1, portrait: 1 } },
      { id: 'dark', label: 'Dark and graphic', points: { blackwork: 3 } },
      { id: 'subtle', label: 'Subtle and personal', points: { 'fine-line': 3 } },
      { id: 'storybook', label: 'Storybook, a little strange', points: { illustrative: 3 } },
      { id: 'lush', label: 'Lush and ornate', points: { 'neo-traditional': 3 } },
    ],
  },
  {
    id: 'sitting',
    q: 'How long will you sit for it?',
    options: [
      { id: 'quick', label: 'In and out, one short session', points: { 'fine-line': 1, traditional: 2 } },
      { id: 'afternoon', label: 'An afternoon is fine', points: { 'neo-traditional': 1, illustrative: 1, blackwork: 1 } },
      { id: 'sessions', label: 'Several long sessions, if that’s what it takes', points: { realism: 2, portrait: 2, 'black-and-grey': 1, blackwork: 1 } },
    ],
  },
];

export const RESULT_SLUGS = Object.keys(RESULTS);

/** Points per style for a list of option ids, one per question, in question order. */
export function scoreAnswers(answers) {
  const scores = Object.fromEntries(RESULT_SLUGS.map(s => [s, 0]));
  QUESTIONS.forEach((question, i) => {
    const option = question.options.find(o => o.id === answers[i]);
    if (!option) return;
    for (const [slug, pts] of Object.entries(option.points)) scores[slug] += pts;
  });
  return scores;
}

/** The style a list of answers lands on: most points, ties to TIE_ORDER. */
export function resultFor(answers) {
  const scores = scoreAnswers(answers);
  let best = TIE_ORDER[0];
  for (const slug of TIE_ORDER) if (scores[slug] > scores[best]) best = slug;
  return best;
}

export function resultPath(slug) {
  return `${QUIZ_PATH}/${slug}`;
}

export function resultUrl(slug) {
  return `${SITE_URL}${resultPath(slug)}`;
}

/** The share card for a result, served from public/. */
export function shareImagePath(slug) {
  return `/images/share/quiz/${slug}.jpg`;
}

/** The quiz page's own share card. */
export const QUIZ_SHARE_IMAGE = '/images/share/quiz/quiz.jpg';

/** The /app src for a result's own page, so app visits from shared results count apart. */
export function resultSrc(slug) {
  return `${QUIZ_SRC}_${slug.replace(/-/g, '_')}`;
}

/** Title, description and share card for a result's own page. */
export function resultMeta(slug) {
  const r = RESULTS[slug];
  if (!r) return null;
  return {
    title: `My tattoo style is ${r.short} | Which Tattoo Style Suits You? | Tatulogue`,
    ogTitle: `My tattoo style is ${r.short}. What’s yours?`,
    description: `${r.tagline} ${r.blurb.split('. ')[0].replace(/\.$/, '')}. Take the free 7-question tattoo style quiz and find your style.`,
    url: resultUrl(slug),
    image: `${SITE_URL}${shareImagePath(slug)}`,
    imageAlt: `Tatulogue tattoo style quiz result: ${r.short}. ${r.tagline}`,
  };
}
