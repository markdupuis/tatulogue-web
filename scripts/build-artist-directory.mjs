// Builds content/artists/directory.json, the snapshot behind the artist pages
// (/artists and /artists/<handle>), from the rows scripts/artist-directory.sql
// returns.
//
//   node scripts/build-artist-directory.mjs <saved-rows.json> [YYYY-MM-DD]
//
// The input is the SQL's single JSON value: either the array of artists, or
// the row it comes in ([{"artists": [...]}]). The date is the day the SQL was
// run (today when left out). What a record keeps, and what it drops, is
// decided in lib/artistDirectory.js (normalizeArtist): public profile fields
// only, no work photos while SHOW_WORK_ON_WEB is false.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { buildDirectory, SHOW_WORK_ON_WEB } from '../lib/artistDirectory.js';

const [input, day] = process.argv.slice(2);
if (!input) {
  console.error('Usage: node scripts/build-artist-directory.mjs <saved-rows.json> [YYYY-MM-DD]');
  process.exit(1);
}
const countedOn = day || new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(countedOn)) {
  console.error(`Not a date: ${countedOn}`);
  process.exit(1);
}

let rows = JSON.parse(readFileSync(input, 'utf8'));
if (Array.isArray(rows) && rows.length === 1 && rows[0] && Array.isArray(rows[0].artists)) rows = rows[0].artists;
if (rows && Array.isArray(rows.artists)) rows = rows.artists;
if (!Array.isArray(rows)) {
  console.error('Expected the array of artists the SQL returns.');
  process.exit(1);
}

const directory = buildDirectory(rows, { countedOn, showWork: SHOW_WORK_ON_WEB });
const out = new URL('../content/artists/directory.json', import.meta.url);
mkdirSync(new URL('.', out), { recursive: true });
writeFileSync(out, `${JSON.stringify(directory, null, 2)}\n`);
console.log(
  `${directory.artists.length} artists written (${rows.length - directory.artists.length} left out), counted on ${countedOn}, work photos ${SHOW_WORK_ON_WEB ? 'on' : 'off'}.`,
);
