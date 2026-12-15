// Checks the crawler-sweep migration: it may only add read-only views over
// app_link_visits, never change or remove a logged visit, and the admin page's
// wording must match its rule. Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterNote, sweepsLeftOut } from '../lib/admin/appLinkSweepNote.js';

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

// If app_link_visit_people_counts can't be read, the page falls back to
// app_link_visit_counts, which still counts sweeps: the note must say so.
test('the admin note only says sweeps are left out when they are', () => {
  const people = [{ week: '2026-12-07', visits: 3, sweep_visits: 0 }, { week: '2026-12-07', visits: 1, sweep_visits: 4 }];
  const older = [{ week: '2026-12-07', visits: 7 }];
  assert.equal(sweepsLeftOut(people), true);
  assert.equal(sweepsLeftOut(older), false);
  assert.equal(sweepsLeftOut([]), true);
  assert.match(filterNote(true), /crawler sweeps are left out/);
  assert.doesNotMatch(filterNote(false), /sweeps are left out/);
  assert.match(filterNote(false), /include them/);
  // The older view's columns really have no sweep_visits; the people view's do.
  const queries = read('../lib/admin/queries.ts');
  assert.match(queries, /from\('app_link_visit_counts'\)\s*\.select\('week, link, code, src, platform, visits, qr_page_scans'\)/);
  assert.match(queries, /from\('app_link_visit_people_counts'\)\s*\.select\('[^']*sweep_visits'\)/);
  const page = read('../components/admin/AppLinkVisits.tsx');
  assert.match(page, /\{filterNote\(leftOut\)\}/);
  assert.doesNotMatch(page, /Bots, link previews and crawler sweeps are left out/);
});
