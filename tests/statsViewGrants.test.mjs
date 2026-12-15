// Checks the migration that leaves signed-in users only select on the two
// older weekly stats views, and that the admin page only ever reads them.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const sql = read('../supabase/migrations/20261214230000_stats_views_select_only.sql');
const code = sql.replace(/--.*$/gm, ''); // statements only, without comments
const views = ['app_link_visit_counts', 'signup_source_counts'];

test('the migration only changes grants', () => {
  assert.doesNotMatch(code, /\b(create|drop|delete|update|truncate|insert|alter)\b/i);
  const statements = code.split(';').map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  assert.deepEqual(statements, [
    'begin',
    'revoke all on public.app_link_visit_counts from anon, authenticated',
    'revoke all on public.signup_source_counts from anon, authenticated',
    'grant select on public.app_link_visit_counts to authenticated',
    'grant select on public.signup_source_counts to authenticated',
    'commit',
  ]);
});

test('each view is revoked before select is granted back', () => {
  for (const view of views) {
    const revoke = code.indexOf(`revoke all on public.${view} from anon, authenticated;`);
    const grant = code.indexOf(`grant select on public.${view} to authenticated;`);
    assert.ok(revoke >= 0 && grant > revoke, view);
  }
  assert.doesNotMatch(code, /grant (?!select)\w+ on public\./i);
  assert.doesNotMatch(code, /\bto anon\b/i);
});

test('the admin page only reads these views', () => {
  const queries = read('../lib/admin/queries.ts');
  for (const view of views) {
    const uses = [...queries.matchAll(new RegExp(`from\\('${view}'\\)\\s*\\.(\\w+)\\(`, 'g'))];
    assert.ok(uses.length > 0, `${view} is read by the admin page`);
    for (const use of uses) assert.equal(use[1], 'select', view);
  }
});
