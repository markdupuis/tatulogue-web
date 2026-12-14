// The tattoo healing timeline at /tattoo-healing-timeline.
//
// Plain JavaScript so tests/healingTimeline.test.mjs can import it with Node.
//
// Every line a visitor reads here names the public health pages it rests on,
// read on READ_ON. The wording is ours; the facts are theirs, and where the
// sources differ (how often to moisturize, how long to keep the bandage on)
// the line says so instead of picking one. Nothing here diagnoses anything or
// promises a healing date. To update: re-read the pages, change the lines and
// READ_ON together, and run `npm test`.

export const READ_ON = '2026-12-14';

/**
 * Where each line comes from. `short` is how a line cites it; `kind` is how
 * the page reads to a visitor; `dated` is the date the page itself shows.
 */
export const SOURCES = {
  cleveland: {
    short: 'Cleveland Clinic',
    name: 'Cleveland Clinic',
    title: 'Tattoo aftercare (Health Essentials, with a dermatologist)',
    kind: 'hospital health site',
    dated: 'March 20, 2026',
    href: 'https://health.clevelandclinic.org/tattoo-aftercare',
  },
  clevelandInfection: {
    short: 'Cleveland Clinic, infection',
    name: 'Cleveland Clinic',
    title: 'Tattoo infection',
    kind: 'hospital health library, medically reviewed',
    dated: 'last updated June 20, 2022',
    href: 'https://my.clevelandclinic.org/health/diseases/23295-tattoo-infection',
  },
  aadCare: {
    short: 'AAD',
    name: 'American Academy of Dermatology',
    title: 'Caring for tattooed skin',
    kind: 'dermatologists’ association',
    dated: 'no date shown',
    href: 'https://www.aad.org/public/everyday-care/skin-care-basics/tattoos/caring-for-tattooed-skin',
  },
  aadReactions: {
    short: 'AAD, skin reactions',
    name: 'American Academy of Dermatology',
    title: 'Tattoos: 7 unexpected skin reactions and what to do about them',
    kind: 'dermatologists’ association',
    dated: 'no date shown',
    href: 'https://www.aad.org/public/everyday-care/skin-care-basics/tattoos/tattoo-skin-reactions',
  },
  fda: {
    short: 'FDA',
    name: 'U.S. Food and Drug Administration',
    title: 'Think Before You Ink: Tattoo Safety',
    kind: 'U.S. government',
    dated: 'content current as of December 17, 2024',
    href: 'https://www.fda.gov/consumers/consumer-updates/think-you-ink-tattoo-safety',
  },
  mayo: {
    short: 'Mayo Clinic',
    name: 'Mayo Clinic',
    title: 'Tattoos: Understand risks and precautions',
    kind: 'hospital health site',
    dated: 'March 2, 2024',
    href: 'https://www.mayoclinic.org/healthy-lifestyle/adult-health/in-depth/tattoos-and-piercings/art-20045067',
  },
  kidshealth: {
    short: 'KidsHealth',
    name: 'Nemours KidsHealth',
    title: 'Tattoos (for teens)',
    kind: 'children’s health system, medically reviewed',
    dated: 'reviewed January 2022',
    href: 'https://kidshealth.org/en/teens/tattoos.html',
  },
  nhs: {
    short: 'NHS',
    name: 'NHS (UK National Health Service)',
    title: 'Cellulitis',
    kind: 'UK government health service',
    dated: 'last reviewed April 18, 2024',
    href: 'https://www.nhs.uk/conditions/cellulitis/',
  },
};

/**
 * The stages, in order. `from` and `to` are days since the tattoo, where day
 * 0 is the day you got it; the last stage has no end. Each line has `text`
 * and `src`, the ids of the SOURCES it rests on.
 */
export const STAGES = [
  {
    id: 'first-day',
    from: 0,
    to: 1,
    label: 'Days 0 to 1',
    name: 'Fresh',
    summary: 'Covered at first, and sore. The first wash happens now.',
    normal: [
      { text: 'Some redness and swelling, and maybe some warmth of the skin.', src: ['aadReactions', 'fda'] },
      { text: 'Soreness, and clear fluid oozing from the tattoo.', src: ['aadReactions'] },
    ],
    todo: [
      {
        text: 'Leave the bandage on as long as your artist says. Cleveland Clinic says you may need to leave it on for at least three hours or more, depending on the size of the tattoo; KidsHealth says 24 hours, or as directed.',
        src: ['cleveland', 'kidshealth'],
      },
      { text: 'Wash your hands first. Soak the bandage in warm water to soften it, then peel it off gently.', src: ['cleveland'] },
      {
        text: 'Wash the tattoo gently with mild, fragrance-free soap and warm, not hot, water. Pat it dry with a clean paper towel.',
        src: ['cleveland', 'kidshealth'],
      },
      { text: 'Put on a simple moisturizer or a recommended ointment. Ask your artist which.', src: ['cleveland'] },
    ],
    avoid: [
      { text: 'Scrubbing or rubbing it.', src: ['cleveland', 'kidshealth'] },
      {
        text: 'Petroleum jelly. Cleveland Clinic says it can block pores; the AAD says petroleum-based products can make the ink fade.',
        src: ['cleveland', 'aadCare', 'kidshealth'],
      },
      { text: 'Soaking it: no baths, pools or hot tubs. Showers are fine.', src: ['kidshealth', 'cleveland', 'mayo'] },
    ],
  },
  {
    id: 'first-week',
    from: 2,
    to: 6,
    label: 'Days 2 to 6',
    name: 'The first week',
    summary: 'Wash it, moisturize it, and keep it out of the sun and out of the water.',
    normal: [
      {
        text: 'It may still be red, a bit swollen and sore. Bigger tattoos can stay red and swollen for longer.',
        src: ['aadReactions', 'cleveland'],
      },
    ],
    todo: [
      { text: 'Wash it twice a day, gently, and pat it dry.', src: ['cleveland', 'mayo'] },
      {
        text: 'Moisturize. How often differs: Cleveland Clinic says twice a day, KidsHealth 2 to 3 times a day for the first week, Mayo Clinic several times a day. Ask your artist which.',
        src: ['cleveland', 'kidshealth', 'mayo'],
      },
      { text: 'Wear loose, breathable clothes over it.', src: ['cleveland'] },
    ],
    avoid: [
      { text: 'Sun on the tattoo, and sunscreen on it, until it has healed.', src: ['mayo', 'kidshealth', 'cleveland'] },
      { text: 'Swimming: pools, hot tubs, rivers, lakes and other open water.', src: ['mayo', 'cleveland'] },
      { text: 'Pointing the shower stream straight at it.', src: ['mayo'] },
      { text: 'Tight clothes, or anything that might stick to it.', src: ['cleveland', 'mayo'] },
    ],
  },
  {
    id: 'week-two',
    from: 7,
    to: 14,
    label: 'Days 7 to 14',
    name: 'Itch and flakes',
    summary: 'Itching and flaking may start. Leave it alone and keep up the routine.',
    normal: [
      {
        text: 'Itching and flaking in and around the tattoo, and scabs may form. Cleveland Clinic calls this normal; the AAD says skin can itch and flake as it heals.',
        src: ['cleveland', 'aadReactions'],
      },
      { text: 'The tattoo may ooze a little, a mix of blood and ink, and may feel sore and look red.', src: ['cleveland'] },
      {
        text: 'Mayo Clinic and KidsHealth say most tattoos take about two weeks to heal; Cleveland Clinic says the top layer typically heals by about two months, and deeper layers can take several more months.',
        src: ['mayo', 'kidshealth', 'cleveland'],
      },
    ],
    todo: [
      { text: 'Keep washing twice a day, and moisturize twice a day: Cleveland Clinic says that helps ease the itch.', src: ['cleveland'] },
      { text: 'Let scabs fall off on their own.', src: ['cleveland'] },
    ],
    avoid: [
      {
        text: 'Picking, scratching or pulling off flaky skin. Cleveland Clinic says it can irritate the skin or cause an infection; KidsHealth also says not to pick at scabs.',
        src: ['cleveland', 'kidshealth'],
      },
      { text: 'Sun, soaking and exfoliating.', src: ['cleveland', 'mayo'] },
    ],
  },
  {
    id: 'weeks-three-four',
    from: 15,
    to: 28,
    label: 'Days 15 to 28',
    name: 'Settling down',
    summary: 'Around three weeks, scabs heal and flaking eases. It may not be fully healed yet.',
    normal: [
      { text: 'After about three weeks the scabs are healing and there is less flaking.', src: ['cleveland'] },
      {
        text: 'Cleveland Clinic says the top layer of skin should typically be healed by about the two-month mark, so it may not be fully healed yet.',
        src: ['cleveland'],
      },
    ],
    todo: [
      { text: 'Keep moisturizing, and keep it out of the sun until it has fully healed.', src: ['cleveland', 'mayo', 'kidshealth'] },
      { text: 'Follow your artist’s care advice; they should tell you how to look after it.', src: ['fda'] },
    ],
    avoid: [
      {
        text: 'Soaking it until it has fully healed: baths, pools, hot tubs, lakes and other open water.',
        src: ['cleveland', 'kidshealth', 'mayo'],
      },
      {
        text: 'Until it has fully healed, Cleveland Clinic’s list still holds: no petroleum jelly, no sunscreen on it, no exfoliating, no tight clothes.',
        src: ['cleveland'],
      },
    ],
  },
  {
    id: 'month-two',
    from: 29,
    to: 59,
    label: 'Days 29 to 59',
    name: 'Month two',
    summary: 'Healing time varies with the size and spot of the tattoo.',
    normal: [
      { text: 'By the two-month mark, Cleveland Clinic says the top layer of skin should typically be healed.', src: ['cleveland'] },
      {
        text: 'Larger tattoos can take a few months to fully heal. Small ones on the hands, wrists or arms are likely to heal faster than ones covering the chest or back.',
        src: ['cleveland'],
      },
    ],
    todo: [
      { text: 'Keep using moisturizer as needed.', src: ['cleveland'] },
      { text: 'Once it has fully healed, use sunscreen whenever it is in the sun.', src: ['aadCare', 'kidshealth'] },
    ],
    avoid: [{ text: 'Sun, soaking and sunscreen on it, until it has fully healed.', src: ['mayo', 'kidshealth', 'cleveland'] }],
  },
  {
    id: 'healed-surface',
    from: 60,
    to: null,
    label: 'Day 60 and on',
    name: 'Two months and beyond',
    summary: 'The top layer is typically healed by now. The deeper skin can take several more months.',
    normal: [
      {
        text: 'Cleveland Clinic says the top layer of skin is typically healed by the two-month mark, and the deeper layers can take several more months to heal completely.',
        src: ['cleveland'],
      },
      { text: 'Larger tattoos can take a few months to fully heal.', src: ['cleveland'] },
    ],
    todo: [
      {
        text: 'Once it has fully healed: in the sun, use a broad-spectrum, water-resistant sunscreen of SPF 30 or more. Put it on 15 minutes before you go out, and again at least every two hours.',
        src: ['aadCare', 'kidshealth'],
      },
      { text: 'See a board-certified dermatologist if your tattooed skin changes in any way.', src: ['aadCare'] },
    ],
    avoid: [
      { text: 'Sun, soaking and sunscreen on it, if it hasn’t fully healed yet.', src: ['cleveland', 'mayo', 'kidshealth'] },
      { text: 'Tanning beds and sunlamps.', src: ['aadCare'] },
    ],
  },
];

/**
 * When to get help, shown at every stage. `level` sets how urgent it reads:
 * `now` for emergency care, `doctor` for medical care right away, `check`
 * for a call to your artist and a health care professional. `lead` says who
 * gives that advice, and `leadSrc` cites them.
 */
export const WARNINGS = [
  {
    level: 'now',
    title: 'Get emergency care now',
    lead: 'The AAD says to seek immediate medical care if you see a reaction in your tattoo and have any of these:',
    leadSrc: ['aadReactions'],
    items: [
      {
        text: 'Trouble breathing, a racing heart, tightness in your chest, dizziness or feeling lightheaded, a stomachache, intense swelling, serious pain, flushing or hives.',
        src: ['aadReactions'],
      },
    ],
  },
  {
    level: 'doctor',
    title: 'Get medical care right away',
    lead: 'The AAD and Cleveland Clinic say to see a doctor right away for any sign of infection. The signs they list:',
    leadSrc: ['aadReactions', 'clevelandInfection'],
    items: [
      {
        text: 'Redness that gets darker or spreads instead of fading, or spreads farther and farther from the tattoo.',
        src: ['aadReactions', 'cleveland'],
      },
      { text: 'Red streaks running from the tattoo toward the center of your body.', src: ['cleveland'] },
      { text: 'Fever, chills or shivering, or sweats.', src: ['aadReactions', 'cleveland', 'clevelandInfection'] },
      { text: 'Pus or open sores in the tattoo, a smell, or a lot of fluid draining from it.', src: ['aadReactions', 'cleveland'] },
      { text: 'Pain that keeps going or gets worse instead of easing.', src: ['aadReactions', 'cleveland', 'clevelandInfection'] },
      { text: 'Skin that feels hot to the touch.', src: ['cleveland'] },
      { text: 'A rash of itchy, red, painful bumps in the tattoo.', src: ['aadReactions'] },
      {
        text: 'In the UK, the NHS says to ask for an urgent GP appointment or get help from NHS 111 if your skin is painful, hot and swollen.',
        src: ['nhs'],
      },
    ],
    note: {
      text: 'The FDA says more aggressive infections may cause high fever, shaking, chills and sweats, and treating them might need a variety of antibiotics, possibly for months, or even a hospital stay or surgery.',
      src: ['fda'],
    },
  },
  {
    level: 'check',
    title: 'Call your artist and a health care professional',
    lead: 'If you also have any of the signs above, follow that advice instead.',
    leadSrc: [],
    items: [
      {
        text: 'It seems not to be healing, or a rash, redness or bumps show up near it. The FDA says to contact your tattooist and your health care professional, especially if you get a fever.',
        src: ['fda'],
      },
      {
        text: 'KidsHealth says to call your doctor if you have bleeding or increased pain. (A little ooze of blood and ink can be normal while it heals, Cleveland Clinic says.)',
        src: ['kidshealth', 'cleveland'],
      },
      {
        text: 'An allergic reaction to ink can start at any time: right away, weeks or years later. It is often to one color of ink, red most often, but any color can cause one.',
        src: ['aadReactions'],
      },
      {
        text: 'For a mild or moderate reaction, the AAD says to tell your artist and ask if there’s anything you should do, and to see a board-certified dermatologist if it lasts longer than 1 or 2 weeks.',
        src: ['aadReactions'],
      },
    ],
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** A calendar date, 'YYYY-MM-DD', as a day count; null if it isn't one. */
function dayNumber(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const back = new Date(t);
  // Reject dates like 2026-02-31 that Date.UTC would roll over.
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) return null;
  return Math.round(t / DAY_MS);
}

/**
 * Whole days from the day you got tattooed to today, both as calendar dates
 * ('YYYY-MM-DD'), so a tattoo done today is day 0 whatever the hour. Negative
 * means the date is in the future; null means a date was not valid.
 */
export function daysSince(tattooDate, today) {
  const a = dayNumber(tattooDate);
  const b = dayNumber(today);
  if (a === null || b === null) return null;
  return b - a;
}

/** Today's calendar date in the visitor's own time zone, as 'YYYY-MM-DD'. */
export function localToday(now = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** The calendar date `days` days before `today`, as 'YYYY-MM-DD'. */
export function dateDaysBefore(today, days) {
  const t = dayNumber(today);
  if (t === null || !Number.isFinite(days)) return null;
  return new Date((t - Math.round(days)) * DAY_MS).toISOString().slice(0, 10);
}

/** The stage a day falls in, or null for a day before the tattoo. */
export function stageFor(day) {
  if (typeof day !== 'number' || !Number.isFinite(day) || day < 0) return null;
  const d = Math.floor(day);
  return STAGES.find(s => d >= s.from && (s.to === null || d <= s.to)) || null;
}

/** How a day reads to a visitor, e.g. "Day 9" or "Week 3, day 16". */
export function dayLabel(day) {
  if (day === 0) return 'Day 0: tattooed today';
  if (day < 7) return `Day ${day}`;
  if (day < 120) return `Week ${Math.floor(day / 7) + 1}, day ${day}`;
  return `Day ${day}, about ${Math.floor(day / 30)} months in`;
}

/** Every source a line cites, in the order SOURCES lists them. */
export function citedSources() {
  const lines = [
    ...STAGES.flatMap(s => [...s.normal, ...s.todo, ...s.avoid]),
    ...WARNINGS.flatMap(w => [...w.items, ...(w.note ? [w.note] : [])]),
  ];
  const used = new Set(lines.flatMap(l => l.src));
  return Object.keys(SOURCES).filter(id => used.has(id));
}

/** The questions on the page, also used for its FAQPage JSON-LD. */
export function healingFaq() {
  return [
    {
      q: 'How long does a tattoo take to heal?',
      a: 'It depends on the size and the spot. Mayo Clinic and KidsHealth say most tattoos take about two weeks to heal. Cleveland Clinic says the top layer of skin is typically healed by about two months, the deeper layers can take several more months, and large tattoos can take a few months to fully heal.',
    },
    {
      q: 'Is it normal for a new tattoo to ooze, itch and peel?',
      a: 'Yes, within limits. The AAD says it is normal to see some redness and swelling after a tattoo, that your skin will feel sore and may ooze clear fluid, and that it can itch and flake as it heals, with scabs. Cleveland Clinic says itching and flaking may start in the first two weeks. Pus, spreading redness, red streaks or a fever are not normal: see a doctor right away.',
    },
    {
      q: 'When can I swim after a tattoo?',
      a: 'Not until it has fully healed. Mayo Clinic says to stay out of pools, hot tubs, rivers, lakes and other bodies of water while it heals, and Cleveland Clinic and KidsHealth say the same of baths. Showers are fine.',
    },
    {
      q: 'When can I put sunscreen on a new tattoo?',
      a: 'Once it has healed. Cleveland Clinic says to avoid putting sunscreen on it until then, and Mayo Clinic and KidsHealth say to keep it out of the sun while it heals. For a healed tattoo, KidsHealth says to wear SPF 30 or more, and the AAD recommends a broad-spectrum, water-resistant sunscreen of SPF 30 or more.',
    },
    {
      q: 'How do I know if my tattoo is infected?',
      a: 'The signs the AAD and Cleveland Clinic list include redness that darkens or spreads, red streaks running from the tattoo, fever or chills, pus or open sores, a smell or heavy drainage, skin that feels hot, and pain that gets worse instead of better. The AAD and Cleveland Clinic say to see a doctor right away for any sign of infection. This page can’t tell you whether your tattoo is infected; a doctor can.',
    },
    {
      q: 'Can I pick the scabs or peel the flakes?',
      a: 'No. Cleveland Clinic says scabs fall off on their own, and that picking at them or pulling off flaky skin can irritate the area or cause an infection. KidsHealth also says not to pick at scabs.',
    },
  ];
}
