// The owner's brand rules (15 Dec 2026) on the staff-only admin pages: no violet
// (Tailwind violet, purple, indigo or fuchsia, or the old #4E4376) and no flat
// red (Tailwind red, or #F12711 as a text colour). Warm accents are the orange
// end of the orange-to-red gradient (#F48D17), buttons the gradient with black
// text, cool ones blue to black. The site-wide check (brandColors.test.mjs)
// leaves the admin pages out, so they get this narrower one.
// Also: the Users and CRM tables scroll sideways on a phone instead of being cut off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const files = execSync('git ls-files app/admin components/admin', { encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter((f) => /\.(tsx|ts|js|mjs|css)$/.test(f));

const VIOLET_OR_RED =
  /(?:^|[\s'"`:])(?:[a-z-]+:)*(?:text|bg|border(?:-[trblxy])?|from|via|to|ring|outline|decoration|fill|stroke|shadow|accent|caret|divide|placeholder)-(violet|purple|indigo|fuchsia|red|rose)-\d{2,3}\b/;

test('admin pages: no violet or flat red colour', () => {
  const hits = [];
  for (const f of files) {
    readFileSync(f, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (/^\s*(\/\/|\*)/.test(line)) return; // comments may name the old values
        const m = line.match(VIOLET_OR_RED);
        if (m) hits.push(`${f}:${i + 1} Tailwind ${m[1]}`);
        if (/#4E4376/i.test(line)) hits.push(`${f}:${i + 1} violet #4E4376`);
        if (/text-\[#F12711\]/i.test(line)) hits.push(`${f}:${i + 1} flat red text`);
      });
  }
  assert.deepEqual(hits, []);
});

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
