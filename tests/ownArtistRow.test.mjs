// An admin who applied as an artist sees no Approve, Reject, Revoke or
// Approve certificate on their own row of the admin Artists page, but a note
// that another admin reviews it, in the app's words (tat-logue 79dd297). The
// database refuses such a call too (tat-logue
// 20261215225000_no_self_artist_verification.sql). And a review call that
// fails shows an error instead of failing silently. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isOwnArtistRow,
  OWN_APPLICATION_NOTE,
  OWN_CERTIFICATE_NOTE,
  verificationErrorMessage,
} from '../lib/admin/certReview.js';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const page = read('../app/admin/artists/page.tsx');

test('the own row is the signed-in admin\'s; an unknown admin leaves it to the database', () => {
  assert.equal(isOwnArtistRow({ id: 'admin-1' }, 'admin-1'), true);
  assert.equal(isOwnArtistRow({ id: 'artist-1' }, 'admin-1'), false);
  assert.equal(isOwnArtistRow({ id: 'admin-1' }, null), false);
  assert.equal(isOwnArtistRow({ id: undefined }, ''), false);
});

test('the notes use the app\'s words', () => {
  assert.equal(OWN_APPLICATION_NOTE, 'This is your own application. Another admin reviews it.');
  assert.equal(OWN_CERTIFICATE_NOTE, 'This is your own certificate. Another admin approves it.');
});

test('every review button on a row sits behind the own-row check', () => {
  const start = page.indexOf('{isOwnArtistRow(a, adminId) ? (');
  assert.ok(start > 0, 'the actions cell checks the own row first');
  const end = page.indexOf('</td>', start);
  const cell = page.slice(start, end);
  const ownBranch = cell.slice(0, cell.indexOf(') : ('));
  assert.match(ownBranch, /OWN_APPLICATION_NOTE/);
  assert.doesNotMatch(ownBranch, /<button/, 'no button on the own row');
  const otherBranch = cell.slice(cell.indexOf(') : ('));
  for (const label of ['Approve', 'Reject', 'Approve certificate', 'Revoke']) {
    assert.match(otherBranch, new RegExp(`>\\s*${label}\\s*<`), `${label} for other artists`);
  }
  // No review button anywhere else on the page.
  const before = page.slice(0, start);
  assert.doesNotMatch(before.slice(before.indexOf('<tbody>')), /decide\(/);
});

test('decide() refuses the admin\'s own row and shows an error when a call fails', () => {
  const decide = page.slice(page.indexOf('async function decide('), page.indexOf('return (\n    <AdminShell'));
  assert.match(decide, /if \(isOwnArtistRow\(artist, adminId\)\) return;/);
  assert.match(decide, /if \('error' in result\) \{\s*setDecideError\(verificationErrorMessage\(/);
  assert.match(page, /\{decideError && \(\s*<p role="alert"/, 'the error shows on the page');
  const queries = read('../lib/admin/queries.ts');
  const call = queries.slice(queries.indexOf('export async function setArtistVerificationStatus'), queries.indexOf('export async function fetchWaitlist'));
  assert.match(call, /return \{ error: error\.message/, 'the database\'s reason comes back');
  assert.match(call, /catch \(e\)/, 'a network failure comes back too');
});

test('the error says what happened in plain words', () => {
  assert.equal(
    verificationErrorMessage('Ink Co', 'not authorized: another admin reviews your own artist profile'),
    'Ink Co: This is your own application. Another admin reviews it.'
  );
  assert.match(verificationErrorMessage('Ink Co', 'not authorized'), /isn't allowed to review artists/);
  assert.equal(
    verificationErrorMessage('Ink Co', 'Failed to fetch'),
    "Ink Co: the change didn't save (Failed to fetch). Nothing was changed; try again."
  );
  assert.match(verificationErrorMessage('Ink Co', undefined), /didn't save\. Nothing was changed/);
});
