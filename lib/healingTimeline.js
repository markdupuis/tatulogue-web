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
    title: 'Tattoo Aftercare Tips From a Dermatologist (Health Essentials)',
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
    href: 'https://www.nemours.org/kidshealth/teens/articles/tattoos.html',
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
        text: 'Leave the bandage on as long as your artist says. Cleveland Clinic says you may need to leave it on for at least three hours or more, depending on the tattoo size; KidsHealth says 24 hours, or as directed.',
        src: ['cleveland', 'kidshealth'],
      },
      { text: 'Wash your hands first. Soak the bandage in warm water to soften it, then peel it off gently.', src: ['cleveland'] },
      {
        text: 'Wash the tattoo gently with mild, fragrance-free soap and warm, not hot, water. Pat it dry with a clean paper towel.',
        src: ['cleveland'],
      },
      { text: 'Put on a simple moisturizer or a recommended ointment. Ask your artist which.', src: ['cleveland'] },
    ],
    avoid: [
      { text: 'Scrubbing or rubbing it.', src: ['cleveland', 'kidshealth'] },
      {
        text: 'Petroleum jelly. KidsHealth says not to use it; Cleveland Clinic says it can block the pores in your skin, and the AAD says petroleum-based products can cause the ink to fade.',
        src: ['kidshealth', 'cleveland', 'aadCare'],
      },
      {
        text: 'Soaking it: no baths, pools or hot tubs. KidsHealth says showers are fine.',
        src: ['cleveland', 'kidshealth', 'mayo'],
      },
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
        text: 'Some redness, swelling and soreness. Cleveland Clinic says that with larger tattoos you may notice redness and swelling for longer.',
        src: ['aadReactions', 'cleveland'],
      },
    ],
    todo: [
      { text: 'Wash it twice a day, gently, and pat it dry.', src: ['cleveland', 'mayo'] },
      {
        text: 'Moisturize. How often differs: Cleveland Clinic says twice a day, KidsHealth 2 to 3 times a day for a week, Mayo Clinic several times a day. Ask your artist which.',
        src: ['cleveland', 'kidshealth', 'mayo'],
      },
      { text: 'Wear loose, breathable clothes over it.', src: ['cleveland'] },
    ],
    avoid: [
      {
        text: 'Sun on the tattoo until it has healed. Cleveland Clinic also says not to put sunscreen on it until it has fully healed.',
        src: ['mayo', 'kidshealth', 'cleveland'],
      },
      {
        text: 'Swimming. Mayo Clinic says to stay out of pools, hot tubs, rivers, lakes and other bodies of water while it heals.',
        src: ['mayo', 'kidshealth'],
      },
      { text: 'Pointing the shower stream straight at it.', src: ['mayo'] },
      {
        text: 'Tight clothes, which Cleveland Clinic lists, and anything that might stick to it, as Mayo Clinic and KidsHealth say.',
        src: ['cleveland', 'mayo', 'kidshealth'],
      },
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
        text: 'Mayo Clinic says most tattoos take about two weeks to heal, and KidsHealth that they usually take about 2 weeks; Cleveland Clinic says the top layer of skin is typically healed by about the two-month mark, and the bottom layers can take several more months.',
        src: ['mayo', 'kidshealth', 'cleveland'],
      },
    ],
    todo: [
      {
        text: 'Keep washing and moisturizing it twice a day. Cleveland Clinic says this helps prevent scabbing and ease any itching.',
        src: ['cleveland'],
      },
      { text: 'Leave scabs alone: Cleveland Clinic says they will fall off on their own.', src: ['cleveland'] },
    ],
    avoid: [
      {
        text: 'Picking, scratching or pulling off flaky skin. Cleveland Clinic says picking at scabs or pulling off flaky skin can irritate the area or cause an infection; KidsHealth also says not to pick at scabs.',
        src: ['cleveland', 'kidshealth'],
      },
      { text: 'Sun, soaking and exfoliating.', src: ['cleveland'] },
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
      {
        text: 'Follow your artist’s care advice. The FDA says your tattooist should advise you how to care for it; KidsHealth says to follow the studio’s instructions.',
        src: ['fda', 'kidshealth'],
      },
    ],
    avoid: [
      {
        text: 'Soaking it until it has fully healed: baths, pools and hot tubs. Mayo Clinic adds rivers, lakes and other bodies of water.',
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
    avoid: [
      {
        text: 'Sun and soaking, until it has fully healed. Cleveland Clinic also says no sunscreen on it until then.',
        src: ['mayo', 'kidshealth', 'cleveland'],
      },
    ],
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
        text: 'Cleveland Clinic says the top layer of skin is typically healed by the two-month mark, and the bottom layers can take several more months to heal completely.',
        src: ['cleveland'],
      },
      { text: 'Larger tattoos can take a few months to fully heal.', src: ['cleveland'] },
    ],
    todo: [
      {
        text: 'Once it has fully healed, KidsHealth says to wear sunscreen of SPF 30 or more. The AAD recommends a broad-spectrum, water-resistant sunscreen of SPF 30 or more, put on 15 minutes before you go outside and again at least every two hours.',
        src: ['kidshealth', 'aadCare'],
      },
      { text: 'See a board-certified dermatologist if your tattooed skin changes in any way.', src: ['aadCare'] },
    ],
    avoid: [
      {
        text: 'Sun and soaking, if it hasn’t fully healed yet. Cleveland Clinic also says no sunscreen on it until then.',
        src: ['cleveland', 'mayo', 'kidshealth'],
      },
      { text: 'Tanning beds and sunlamps.', src: ['aadCare'] },
    ],
  },
];

/**
 * When to get help, shown at every stage. `level` sets how urgent it reads:
 * `now` for emergency care, `doctor` for medical care right away, `check`
 * for a call to your artist and a health care professional. `lead` says who
 * gives that advice, and `leadSrc` cites them. `more` holds further groups
 * under the same heading, each with its own lead, for advice from another
 * source (the NHS's emergency signs sit under `now` this way).
 */
export const WARNINGS = [
  {
    level: 'now',
    title: 'Get emergency care now',
    lead: 'The AAD says to seek immediate medical care if you see a reaction in your tattoo and have any of these:',
    leadSrc: ['aadReactions'],
    items: [
      {
        text: 'Trouble breathing, a racing heart, tightness in your chest, dizziness or lightheadedness, a stomachache, intense swelling, serious pain, flushing, or hives.',
        src: ['aadReactions'],
      },
    ],
    more: [
      {
        lead: 'For cellulitis, an infection of the deeper layers of the skin that can start where the skin is broken, the NHS says to call 999 or go to A&E if you have any of these. It says they are symptoms of serious complications, which can be life threatening. (999 and A&E are the UK’s emergency number and emergency department; in the US, call 911 or go to the emergency room.)',
        leadSrc: ['nhs'],
        items: [
          { text: 'A very high temperature, or you feel hot, cold or shivery.', src: ['nhs'] },
          { text: 'A fast heartbeat or fast breathing.', src: ['nhs'] },
          { text: 'Purple patches on your skin, which may be less obvious on brown or black skin.', src: ['nhs'] },
          { text: 'Feeling dizzy or faint.', src: ['nhs'] },
          { text: 'Confusion or disorientation.', src: ['nhs'] },
          { text: 'Cold, clammy or pale skin.', src: ['nhs'] },
          { text: 'Unresponsiveness or loss of consciousness.', src: ['nhs'] },
          {
            text: 'The NHS says not to drive yourself: ask someone to drive you, or call for an ambulance.',
            src: ['nhs'],
          },
        ],
      },
    ],
  },
  {
    level: 'doctor',
    title: 'Get medical care right away',
    lead: 'The AAD says to see your doctor or a board-certified dermatologist right away if you have any signs or symptoms of an infection, and Cleveland Clinic says to seek medical treatment right away. The signs they list:',
    leadSrc: ['aadReactions', 'clevelandInfection', 'cleveland'],
    items: [
      {
        text: 'Redness that gets darker or spreads instead of fading, or expands farther and farther from the tattoo.',
        src: ['aadReactions', 'cleveland'],
      },
      { text: 'Red streaks running from the tattoo toward the center of your body.', src: ['cleveland'] },
      { text: 'Fever, chills or shivering, or sweats.', src: ['aadReactions', 'cleveland', 'clevelandInfection'] },
      { text: 'Pus or open sores in the tattoo.', src: ['aadReactions', 'clevelandInfection'] },
      { text: 'A smell, or a lot of fluid draining from the tattoo.', src: ['cleveland'] },
      { text: 'Pain that keeps going or gets worse instead of easing.', src: ['aadReactions', 'cleveland', 'clevelandInfection'] },
      { text: 'Skin that feels hot to the touch.', src: ['cleveland'] },
      { text: 'A rash of itchy, red, painful bumps in the tattoo.', src: ['aadReactions'] },
      {
        text: 'In the UK, the NHS says to ask for an urgent GP appointment or get help from NHS 111 if your skin is painful, hot and swollen, and that early treatment with antibiotics can stop cellulitis becoming more serious.',
        src: ['nhs'],
      },
    ],
    note: {
      text: 'The FDA says more aggressive infections may cause high fever, shaking, chills and sweats, and that treating them might require a variety of antibiotics, possibly for months, or even a hospital stay or surgery.',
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
        text: 'The area seems not to be healing, or you notice a rash: redness or bumps. The FDA says to contact the tattooist and your health care professional, especially if you develop a fever.',
        src: ['fda'],
      },
      {
        text: 'KidsHealth says to call your doctor if you have bleeding, increased pain, or any signs of infection.',
        src: ['kidshealth'],
      },
      {
        text: 'An allergic reaction to tattoo ink can happen at any time: the AAD says immediately, weeks or years later, or decades afterward. Red is often the culprit, it says, but any color can cause an allergic reaction.',
        src: ['aadReactions'],
      },
      {
        text: 'For a mild or moderate reaction, the AAD says to tell your tattoo artist about the reaction and ask if there’s anything you should do, and to see a board-certified dermatologist if it lasts longer than 1 or 2 weeks.',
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

/** Every line in the warning lists, groups under `more` included. */
export function warningLines() {
  return WARNINGS.flatMap(w => [
    ...w.items,
    ...(w.more || []).flatMap(g => g.items),
    ...(w.note ? [w.note] : []),
  ]);
}

/** Every source a warning lead cites. */
function warningLeadSources() {
  return WARNINGS.flatMap(w => [...w.leadSrc, ...(w.more || []).flatMap(g => g.leadSrc)]);
}

/** Every source a line cites, in the order SOURCES lists them. */
export function citedSources() {
  const lines = [
    ...STAGES.flatMap(s => [...s.normal, ...s.todo, ...s.avoid]),
    ...warningLines(),
  ];
  const used = new Set([...lines.flatMap(l => l.src), ...warningLeadSources()]);
  return Object.keys(SOURCES).filter(id => used.has(id));
}

/** The questions on the page, also used for its FAQPage JSON-LD. */
export function healingFaq() {
  return [
    {
      q: 'How long does a tattoo take to heal?',
      a: 'It depends on the size and the spot. Mayo Clinic says most tattoos take about two weeks to heal, and KidsHealth that they usually take about 2 weeks. Cleveland Clinic says the top layer of skin is typically healed by about the two-month mark, the bottom layers can take several more months, and larger tattoos can take a few months to fully heal.',
    },
    {
      q: 'Is it normal for a new tattoo to ooze, itch and peel?',
      a: 'Yes, within limits. The AAD says it is normal to see some redness and swelling after a tattoo, that your skin will feel sore and you may see clear fluid oozing, and that as your skin heals it can itch and flake. Cleveland Clinic says itching and flaking in the first two weeks is normal, and that you may notice scabs forming. Redness that spreads, pus or a fever are not normal: the AAD lists them among the signs of an infection and says to see your doctor or a board-certified dermatologist right away. Cleveland Clinic also lists red streaks running from the tattoo as a sign of infection.',
    },
    {
      q: 'When can I swim after a tattoo?',
      a: 'Not until it has fully healed. Mayo Clinic says to stay out of pools, hot tubs, rivers, lakes and other bodies of water while it heals, and KidsHealth says to avoid swimming and baths until it is fully healed. KidsHealth says showers are fine; Mayo Clinic says to avoid direct streams of water on newly tattooed skin.',
    },
    {
      q: 'When can I put sunscreen on a new tattoo?',
      a: 'Once it has healed. Cleveland Clinic lists putting sunscreen on it among the things to avoid until it has fully healed, and Mayo Clinic and KidsHealth say to keep it out of the sun until it heals. Once it has healed, KidsHealth says to wear sunscreen of SPF 30 or more, and the AAD recommends a broad-spectrum, water-resistant sunscreen of SPF 30 or more.',
    },
    {
      q: 'How do I know if my tattoo is infected?',
      a: 'The signs the AAD and Cleveland Clinic list include redness that darkens or spreads, red streaks running from the tattoo, fever, chills or sweats, pus or open sores, a smell or a lot of fluid draining, skin that feels hot, and pain that gets worse instead of better. The AAD says to see your doctor or a board-certified dermatologist right away if you have any signs of an infection. For cellulitis, the NHS lists signs that need emergency care, such as a very high temperature, a fast heartbeat or fast breathing, feeling dizzy or faint, or confusion: in the US, call 911 or go to the emergency room. This page can’t tell you whether your tattoo is infected; a doctor can.',
    },
    {
      q: 'Can I pick the scabs or peel the flakes?',
      a: 'No. Cleveland Clinic says scabs will fall off on their own, and that picking at them or pulling off flaky skin can irritate the area or cause an infection. KidsHealth also says not to pick at scabs.',
    },
  ];
}
