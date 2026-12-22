// The Users and CRM tables on the admin pages scroll sideways on a phone
// instead of being cut off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const f of ['app/admin/users/page.tsx', 'app/admin/crm/page.tsx']) {
  test(`${f}: the table scrolls sideways on a phone`, () => {
    const src = readFileSync(f, 'utf8');
    const wrap = src.match(/<div className="([^"]*)">\s*<table className="([^"]*)"/);
    assert.ok(wrap, 'table wrapper found');
    assert.match(wrap[1], /\boverflow-x-auto\b/);
    assert.doesNotMatch(wrap[1], /\boverflow-hidden\b/);
    assert.match(wrap[2], /\bmin-w-\[\d+px\]/);
  });
}
