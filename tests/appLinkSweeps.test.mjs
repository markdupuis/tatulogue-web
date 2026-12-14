// Checks the crawler-sweep migration: it may only add read-only views over
// app_link_visits, never change or remove a logged visit, and the admin page's
// wording must match its rule. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const sql = read('../supabase/migrations/20261214000001_app_link_visit_sweeps.sql');
const code = sql.replace(/--.*$/gm, ''); // statements only, without comments

test('the sweep migration only creates views and grants select', () => {
  assert.doesNotMatch(code, /\b(drop|delete|update|truncate|insert|alter)\b/i);
  const created = [...code.matchAll(/create view public\.(\w+)/g)].map((m) => m[1]);
  assert.deepEqual(created, ['app_link_visits_marked', 'app_link_visit_people_counts', 'app_link_visit_daily']);
  for (const view of created) {
    assert.match(code, new RegExp(`create view public\\.${view}\\s+with \\(security_invoker = true\\)`));
    assert.match(code, new RegExp(`revoke all on public\\.${view} from anon, authenticated;`));
    assert.match(code, new RegExp(`grant select on public\\.${view} to authenticated;`));
  }
  assert.doesNotMatch(code, /grant (?!select)\w+ on public\.app_link_visit/i);
});

test('the admin page describes the same rule the view applies', () => {
  assert.match(code, /interval '180 seconds'/);
  assert.match(code, /\) >= 3 as is_sweep/);
  const page = read('../components/admin/AppLinkVisits.tsx');
  assert.match(page, /3 or more\s+different pages&apos; app buttons within 3 minutes/);
  const queries = read('../lib/admin/queries.ts');
  assert.match(queries, /from\('app_link_visit_people_counts'\)/);
});
