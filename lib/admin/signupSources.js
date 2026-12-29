// The admin Analytics page's "Sign-ups by source" panel
// (components/admin/SignupSources.tsx). Plain JS so `npm test` can check it.
//
// Rows come from the signup_source_counts view: one row per week, src and
// platform, with the number of new accounts that recorded that source. Each
// account records at most one page or invite and one answer, through
// record_signup_source, from one of three places:
// - a tatulogue.com page: the web app reads src=<page> from the link that
//   brought the visitor; the Android app reads the page from the Google Play
//   install referrer (utm_campaign=<page>). iPhones pass no referrer.
// - an invite link on Android: the Play referrer carried a friend's invite
//   code (src referral_android). The invite itself is credited elsewhere
//   (attribution_events); this row only says where the account came from.
// - the answer to "How did you hear about TATULOGUE?", required on every
//   sign-up: asked_<choice> (asked_skipped is from before it was required).
// also_counted says how many of a page's or invite's accounts also gave an
// answer, so the totals count each person once.
// Accounts with none of these are not in the view. Any new account can also
// record one short value of its own, so a value that is none of the above
// goes to "Other values", never under pages or answers.

export const PLATFORMS = [
  { key: 'web', label: 'Web app' },
  { key: 'ios', label: 'iPhone' },
  { key: 'android', label: 'Android' },
];

export const ANSWER_PREFIX = 'asked_';
export const SKIPPED = 'asked_skipped';
export const INVITE_ANDROID = 'referral_android';

// What a tatulogue.com page's src looks like: home_header, blog_snake-tattoo-meaning,
// artist_adam_harper, smart_link_hoodie, tatulogue_com, app-bar.
const PAGE_NAME = /^[a-z0-9][a-z0-9_-]*$/;

// The app's English wording for each choice (Tat-logue lib/l10n/app_en.arb,
// signupSource*), so the panel reads the way the question was asked.
export const ANSWER_LABELS = {
  asked_instagram: 'Instagram',
  asked_tiktok: 'TikTok',
  asked_facebook: 'Facebook',
  asked_google: 'Google search',
  asked_store: 'App Store or Google Play',
  asked_website: 'The TATULOGUE website',
  asked_friend: 'A friend or an invite',
  asked_artist: 'A tattoo artist or studio',
  asked_other: 'Somewhere else',
  asked_skipped: 'Skipped',
};

export const GROUPS = [
  {
    kind: 'page',
    title: 'Website pages',
    totalLabel: 'All website pages',
    note: 'The tatulogue.com page whose link brought them: into the web app, or to Google Play for an Android install.',
  },
  {
    kind: 'invite',
    title: 'Invite links',
    totalLabel: 'All invite links',
    note: "Android installs through a friend's invite link.",
  },
  {
    kind: 'answer',
    title: 'Answers to \u201cHow did you hear about TATULOGUE?\u201d',
    totalLabel: 'All answers',
    note: 'Asked on the last step of every sign-up. Someone who also came from a website page or an invite link is counted once in the totals at the top.',
  },
  {
    kind: 'other',
    title: 'Other values',
    totalLabel: 'All other values',
    note: 'Recorded values that are none of the above, shown as they were saved.',
  },
];

/** A src as text: null or a number from the view becomes a string, so nothing can crash the page. */
export function srcText(src) {
  return typeof src === 'string' ? src : src == null ? '' : String(src);
}

/** 'answer', 'invite', 'page' or 'other'. */
export function sourceKind(src) {
  if (src.startsWith(ANSWER_PREFIX) && PAGE_NAME.test(src)) return 'answer';
  if (src === INVITE_ANDROID) return 'invite';
  if (src.startsWith('referral_')) return 'other';
  return PAGE_NAME.test(src) ? 'page' : 'other';
}

/**
 * A readable name. Pages keep their src (it names the page or link, like
 * home_header or blog_snake-tattoo-meaning). An answer the app doesn't offer
 * (any new account can record one short value of its own) is shown as is.
 */
export function sourceLabel(src) {
  if (Object.hasOwn(ANSWER_LABELS, src)) return ANSWER_LABELS[src];
  if (src === INVITE_ANDROID) return 'Invite link';
  if (sourceKind(src) === 'answer') return `Other answer (${src})`;
  if (src === '') return '(empty)';
  return src;
}

/** Monday of the week `weeksAgo` weeks before `now`, as YYYY-MM-DD, matching Postgres date_trunc('week'). */
export function weekStart(weeksAgo, now = new Date()) {
  const day = (now.getUTCDay() + 6) % 7; // Monday = 0
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - day - 7 * weeksAgo));
  return monday.toISOString().slice(0, 10);
}

function emptyCounts(platforms) {
  const counts = { total: 0 };
  for (const p of platforms) counts[p.key] = 0;
  return counts;
}

function add(counts, platform, n) {
  counts[platform] += n;
  counts.total += n;
}

/**
 * Sign-ups in the range (weeks from `since`, or all when null), by source and
 * platform, in the three groups. A platform other than web, ios and android
 * gets an "Other" column of its own, so no sign-up is dropped.
 */
export function summarizeSignupSources(rows, since) {
  const inRange = rows.filter((row) => !since || row.week >= since);
  const known = new Set(PLATFORMS.map((p) => p.key));
  const platforms = inRange.some((row) => !known.has(row.platform))
    ? [...PLATFORMS, { key: 'other', label: 'Other' }]
    : PLATFORMS;
  const column = (platform) => (known.has(platform) ? platform : 'other');

  const bySrc = new Map();
  const totals = emptyCounts(platforms);
  for (const row of inRange) {
    const n = Number(row.signups) || 0;
    const src = srcText(row.src);
    if (!bySrc.has(src)) bySrc.set(src, emptyCounts(platforms));
    add(bySrc.get(src), column(row.platform), n);
    add(totals, column(row.platform), n - (Number(row.also_counted) || 0));
  }

  const groups = GROUPS.map((group) => {
    const sources = [...bySrc.entries()]
      .filter(([src]) => sourceKind(src) === group.kind)
      .map(([src, counts]) => ({ src, label: sourceLabel(src), counts }))
      .sort(
        (a, b) =>
          // Skipping isn't an answer: it goes last whatever its count.
          Number(a.src === SKIPPED) - Number(b.src === SKIPPED) ||
          b.counts.total - a.counts.total ||
          a.label.localeCompare(b.label),
      );
    const subtotal = emptyCounts(platforms);
    for (const s of sources) for (const key of Object.keys(subtotal)) subtotal[key] += s.counts[key];
    return { ...group, sources, subtotal };
  }).filter((group) => group.sources.length > 0);

  return { platforms, groups, totals };
}
