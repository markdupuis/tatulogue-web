// Checks the admin Analytics page's "Sign-ups by source" panel: phone rows are
// split by platform, answers to "How did you hear about Tatulogue?" and invite
// links are kept apart from website pages, answers read as words, and the
// panel uses the brand's colours. Made-up counts only. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ANSWER_LABELS,
  PLATFORMS,
  sourceKind,
  sourceLabel,
  summarizeSignupSources,
  weekStart,
} from '../lib/admin/signupSources.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Made-up rows, the shape signup_source_counts returns.
const ROWS = [
  { week: '2026-12-14', src: 'home_header', platform: 'web', signups: 4 },
  { week: '2026-12-14', src: 'home_header', platform: 'android', signups: 2 },
  { week: '2026-12-14', src: 'blog_snake-tattoo-meaning', platform: 'android', signups: 1 },
  { week: '2026-12-14', src: 'referral_android', platform: 'android', signups: 3 },
  { week: '2026-12-14', src: 'asked_instagram', platform: 'ios', signups: 5 },
  { week: '2026-12-14', src: 'asked_instagram', platform: 'android', signups: 2 },
  { week: '2026-12-14', src: 'asked_skipped', platform: 'ios', signups: 9 },
  { week: '2026-12-14', src: 'asked_tiktok', platform: 'web', signups: 1 },
  { week: '2026-11-02', src: 'home_header', platform: 'web', signups: 7 },
];

// The choices the app offers (Tat-logue lib/services/signup_source_question.dart),
// plus asked_skipped for Skip.
const APP_ANSWERS = [
  'asked_instagram',
  'asked_tiktok',
  'asked_facebook',
  'asked_google',
  'asked_store',
  'asked_website',
  'asked_friend',
  'asked_artist',
  'asked_other',
  'asked_skipped',
];

test('every answer the app saves has a readable name', () => {
  assert.deepEqual(Object.keys(ANSWER_LABELS).sort(), [...APP_ANSWERS].sort());
  assert.equal(sourceLabel('asked_instagram'), 'Instagram');
  assert.equal(sourceLabel('asked_skipped'), 'Skipped');
  assert.equal(sourceLabel('asked_google'), 'Google search');
  assert.equal(sourceLabel('asked_artist'), 'A tattoo artist or studio');
  assert.equal(sourceLabel('referral_android'), 'Invite link');
  for (const src of APP_ANSWERS) assert.doesNotMatch(sourceLabel(src), /asked_/);
});

test('pages keep their own name, and an answer the app does not offer is shown as is', () => {
  assert.equal(sourceLabel('home_header'), 'home_header');
  assert.equal(sourceLabel('blog_snake-tattoo-meaning'), 'blog_snake-tattoo-meaning');
  assert.equal(sourceLabel('asked_myspace'), 'Other answer (asked_myspace)');
  // Own properties only: names on Object.prototype are not answers.
  assert.equal(sourceLabel('constructor'), 'constructor');
  assert.equal(sourceLabel('toString'), 'toString');
  assert.equal(sourceLabel('__proto__'), '__proto__');
  assert.equal(sourceLabel(''), '(empty)');
  assert.equal(sourceKind('asked_myspace'), 'answer');
  assert.equal(sourceKind('referral_android'), 'invite');
  assert.equal(sourceKind('tatulogue_com'), 'page');
  assert.equal(sourceKind('smart_link_hoodie'), 'page');
});

test('a value that is neither a page, an invite nor an answer goes to Other values', () => {
  for (const src of ['Asked_instagram', ' asked_instagram', 'referral_ios', 'Hello there', '', 'toString']) {
    assert.notEqual(sourceKind(src), 'answer', src);
    assert.notEqual(sourceKind(src), 'invite', src);
  }
  assert.equal(sourceKind('Asked_instagram'), 'other');
  assert.equal(sourceKind('referral_ios'), 'other');
  assert.equal(sourceKind('Hello there'), 'other');
  assert.equal(sourceKind(''), 'other');
  const { groups } = summarizeSignupSources(
    [
      { week: '2026-12-14', src: 'Hello there', platform: 'web', signups: 1 },
      { week: '2026-12-14', src: 'home_header', platform: 'web', signups: 1 },
    ],
    null,
  );
  assert.deepEqual(
    groups.map((g) => [g.kind, g.sources.map((s) => s.src)]),
    [
      ['page', ['home_header']],
      ['other', ['Hello there']],
    ],
  );
});

test('odd rows from the view neither crash the panel nor get lost', () => {
  const { groups, totals, platforms } = summarizeSignupSources(
    [
      { week: '2026-12-14', src: 'home_header', platform: 'web', signups: '4' }, // bigint as text
      { week: '2026-12-14', src: 'home_header', platform: 'web', signups: '2' },
      { week: '2026-12-14', src: null, platform: 'android', signups: 1 },
      { week: '2026-12-14', src: '__proto__', platform: 'constructor', signups: 1 },
      { week: '2026-12-14', src: 'asked_tiktok', platform: null, signups: 1 },
    ],
    null,
  );
  assert.equal(groups.find((g) => g.kind === 'page').sources[0].counts.web, 6); // 4 + 2, not "042"
  assert.deepEqual(
    groups.find((g) => g.kind === 'other').sources.map((s) => s.label).sort(),
    ['(empty)', '__proto__'],
  );
  assert.equal(platforms.at(-1).key, 'other');
  assert.equal(totals.other, 2);
  assert.equal(totals.total, 9);
  assert.equal(Object.getPrototypeOf(totals), Object.prototype);
});

test('sign-ups are split by platform, with answers and invite links apart from pages', () => {
  const { platforms, groups, totals } = summarizeSignupSources(ROWS, '2026-12-14');
  assert.deepEqual(
    platforms.map((p) => p.label),
    ['Web app', 'iPhone', 'Android'],
  );
  assert.deepEqual(
    groups.map((g) => g.kind),
    ['page', 'invite', 'answer'],
  );
  const [pages, invites, answers] = groups;

  assert.deepEqual(
    pages.sources.map((s) => s.src),
    ['home_header', 'blog_snake-tattoo-meaning'],
  );
  assert.deepEqual(pages.sources[0].counts, { web: 4, ios: 0, android: 2, total: 6 });
  assert.deepEqual(pages.subtotal, { web: 4, ios: 0, android: 3, total: 7 });

  assert.deepEqual(
    invites.sources.map((s) => [s.label, s.counts.android]),
    [['Invite link', 3]],
  );

  // Most first, but Skipped last: it is not an answer.
  assert.deepEqual(
    answers.sources.map((s) => s.label),
    ['Instagram', 'TikTok', 'Skipped'],
  );
  assert.deepEqual(answers.sources[0].counts, { web: 0, ios: 5, android: 2, total: 7 });
  assert.deepEqual(answers.subtotal, { web: 1, ios: 14, android: 2, total: 17 });

  // No page row holds an answer or an invite, and no row is counted twice.
  assert.ok(pages.sources.every((s) => !s.src.startsWith('asked_') && s.src !== 'referral_android'));
  assert.deepEqual(totals, { web: 5, ios: 14, android: 8, total: 27 });
  assert.equal(
    groups.reduce((n, g) => n + g.subtotal.total, 0),
    totals.total,
  );
});

test('the range leaves out older weeks; all time keeps them', () => {
  assert.equal(summarizeSignupSources(ROWS, '2026-12-14').groups[0].sources[0].counts.web, 4);
  assert.equal(summarizeSignupSources(ROWS, null).groups[0].sources[0].counts.web, 11);
  assert.deepEqual(summarizeSignupSources([], null).groups, []);
  assert.deepEqual(summarizeSignupSources(ROWS, '2027-01-04').groups, []);
});

test('a platform the panel does not know gets an Other column, so nothing is dropped', () => {
  const { platforms, totals } = summarizeSignupSources(
    [...ROWS, { week: '2026-12-14', src: 'home_header', platform: 'windows', signups: 1 }],
    '2026-12-14',
  );
  assert.deepEqual(
    platforms.map((p) => p.key),
    ['web', 'ios', 'android', 'other'],
  );
  assert.equal(totals.other, 1);
  assert.equal(totals.total, 28);
  assert.equal(PLATFORMS.length, 3); // the default columns are untouched
});

test('weeks start on Monday (UTC), like Postgres date_trunc', () => {
  assert.equal(weekStart(0, new Date('2026-12-15T19:00:00Z')), '2026-12-14'); // Tuesday
  assert.equal(weekStart(0, new Date('2026-12-20T23:59:00Z')), '2026-12-14'); // Sunday
  assert.equal(weekStart(0, new Date('2026-12-14T00:00:00Z')), '2026-12-14'); // Monday
  assert.equal(weekStart(3, new Date('2026-12-15T19:00:00Z')), '2026-11-23');
});

test('the panel no longer calls phone sign-ups web app accounts, and uses the brand colours', () => {
  const panel = read('../components/admin/SignupSources.tsx');
  const buttons = read('../components/admin/RangeButtons.tsx');
  const page = read('../app/admin/analytics/page.tsx');
  assert.doesNotMatch(panel, /web app accounts/i);
  assert.doesNotMatch(page, /Web sign-ups by page/);
  assert.match(page, /Sign-ups by source/);
  assert.match(page, /<SignupSources rows=/);
  assert.match(panel, /summarizeSignupSources/);
  // The range switch: orange-to-red with black text when chosen; no violet.
  assert.match(buttons, /linear-gradient\(135deg,#F48D17,#F12711\)\] text-black/);
  for (const [name, code] of [
    ['SignupSources', panel],
    ['RangeButtons', buttons],
    ['AppLinkVisits', read('../components/admin/AppLinkVisits.tsx')],
  ]) {
    assert.doesNotMatch(code, /violet|purple|indigo|amber/i, `${name} uses a colour outside the brand`);
    assert.doesNotMatch(code, /\b(bg|text|border|ring|from|to|via|accent|fill|stroke)-(red|rose|pink|fuchsia)-\d/, `${name} uses flat red or pink`);
    assert.doesNotMatch(code, /#(f00|ff0000|e5484d)\b/i, `${name} uses a flat red hex`);
  }
});

test('the query reads every platform, page by page, and says when it failed', () => {
  const queries = read('../lib/admin/queries.ts');
  const fn = queries.slice(queries.indexOf('export async function fetchSignupSources'));
  const body = fn.slice(0, fn.indexOf('\n}\n'));
  assert.match(body, /\.from\('signup_source_counts'\)/);
  assert.match(body, /\.select\('week, src, platform, signups'\)/);
  assert.doesNotMatch(body, /\.eq\('platform'/);
  // The server returns at most 1,000 rows a request: read on until a short page.
  assert.match(body, /\.range\(from, from \+ FETCH_PAGE_SIZE - 1\)/);
  assert.match(body, /if \(data\.length < FETCH_PAGE_SIZE\) break;/);
  assert.match(body, /if \(error \|\| !data\) return null;/);
  const panel = read('../components/admin/SignupSources.tsx');
  assert.match(panel, /rows === null \?/);
  assert.match(panel, /could not be loaded/);
});

test('the admin menu marks the current page and fits phones', () => {
  const sidebar = read('../components/admin/Sidebar.tsx');
  const shell = read('../components/admin/AdminShell.tsx');
  assert.match(sidebar, /aria-current=\{isActive \? 'page' : undefined\}/);
  assert.match(sidebar, /w-full md:w-56/);
  assert.match(shell, /flex flex-col md:flex-row/);
  assert.match(read('../components/admin/RangeButtons.tsx'), /role="group" aria-label=\{label\}/);
});
