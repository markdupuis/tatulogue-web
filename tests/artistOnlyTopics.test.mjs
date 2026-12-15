import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// The app's article editor leaves "Artists only" topics out (see
// lib/forArtists.js), so nobody can post in one yet. Until the app fix ships,
// no page or post may promise verified artists their own topics.
const CLAIM = /artists?[- ]only topics?|topics? (just )?for verified artists|exclusive topics|some topics are artists only|temas? (solo|exclusivos?) (para )?artistas/i;

const files = [
  'app/about/page.tsx',
  'app/shop-kit/page.tsx',
  ...readdirSync('content/blog').map((f) => `content/blog/${f}`),
];

test('no page promises artist-only topics', () => {
  for (const f of files) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), CLAIM, `${f} promises artist-only topics`);
  }
});
