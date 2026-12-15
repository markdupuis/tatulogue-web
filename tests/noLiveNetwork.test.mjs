// npm test must load tests/support/noLiveNetwork.mjs before every test file,
// so no test can write to the live database (see that file for why).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('npm test loads the network guard before the test files', () => {
  assert.match(pkg.scripts.test, /^node --import \.\/tests\/support\/noLiveNetwork\.mjs --test /);
});

test('this file runs with the guard in place of the real fetch', () => {
  assert.equal(globalThis.fetch.name, 'fetchBlockedInTests');
});

test('every test file in tests/ is in the npm test list', async () => {
  const { readdirSync } = await import('node:fs');
  const files = readdirSync(new URL('./', import.meta.url)).filter((f) => f.endsWith('.test.mjs'));
  for (const f of files) assert.ok(pkg.scripts.test.includes(`tests/${f}`), f);
});

// Rows that test runs already wrote are marked, not deleted: a visit with no
// country (only Cloudflare sets one) is kind 'test' and counts as nobody.
test('the test-visits migration only replaces the three views', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261215170000_app_link_visit_tests.sql', import.meta.url), 'utf8');
  const code = sql.replace(/--.*$/gm, '');
  assert.doesNotMatch(code, /\b(drop|delete|update|truncate|insert|alter|grant|revoke)\b/i);
  const replaced = [...code.matchAll(/create or replace view public\.(\w+)\s+with \(security_invoker = true\)/g)].map((m) => m[1]);
  assert.deepEqual(replaced, ['app_link_visits_marked', 'app_link_visit_people_counts', 'app_link_visit_daily']);
  assert.match(code, /when v\.is_bot then 'bot'\s+when v\.country is null then 'test'\s+when s\.is_sweep then 'sweep'/);
  assert.match(code, /where kind in \('person', 'sweep'\)/);
  // The rollback is written out, commented, and not run.
  assert.match(sql, /^-- begin;$/m);
  assert.match(sql, /^-- commit;$/m);
});
