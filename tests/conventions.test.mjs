// The 2027 conventions list behind /tattoo-conventions-2027.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const list = JSON.parse(readFileSync(new URL('../content/conventions/conventions-2027.json', import.meta.url), 'utf8'));
const KEYS = [
  'name', 'city', 'region', 'country', 'venue', 'start_date', 'end_date',
  'dates_confirmed', 'official_url', 'source_url', 'source_read_on', 'notes',
];

test('every entry has the same keys in the same order', () => {
  for (const c of list) assert.deepEqual(Object.keys(c), KEYS, c.name);
});

test('dated entries are sorted by start date, undated ones last', () => {
  const firstUndated = list.findIndex(c => !c.start_date);
  const dated = firstUndated === -1 ? list : list.slice(0, firstUndated);
  assert.ok(list.slice(dated.length).every(c => !c.start_date), 'a dated entry follows an undated one');
  const starts = dated.map(c => c.start_date);
  assert.deepEqual(starts, [...starts].sort());
});

test('confirmed dates are 2027 and end on or after they start', () => {
  for (const c of list.filter(c => c.dates_confirmed)) {
    assert.match(c.start_date, /^2027-\d\d-\d\d$/, c.name);
    if (c.end_date) assert.ok(c.end_date >= c.start_date, c.name);
  }
});

// Québec Tattoo Show keeps one of the two dates its site gives, for the record;
// the page shows no date for any unconfirmed entry.
test('unconfirmed entries carry no date', () => {
  for (const c of list.filter(c => !c.dates_confirmed && c.name !== 'Québec Tattoo Show')) {
    assert.equal(c.start_date, '', c.name);
    assert.equal(c.end_date, '', c.name);
  }
});

test('the page links the fall and winter 2026 convention articles, and they exist', () => {
  const page = readFileSync(new URL('../app/tattoo-conventions-2027/page.tsx', import.meta.url), 'utf8');
  for (const slug of ['tattoo-conventions-fall-2026', 'tattoo-conventions-winter-2026']) {
    assert.ok(page.includes(`href="/blog/${slug}"`), slug);
    assert.ok(existsSync(new URL(`../content/blog/${slug}.md`, import.meta.url)), slug);
  }
});
