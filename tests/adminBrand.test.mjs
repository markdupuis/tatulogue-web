// The owner's brand rules (15 Dec 2026) on the staff-only admin pages: black
// and white, the orange-to-red gradient and the blue-to-black gradient. So no
// violet (Tailwind violet, purple, indigo or fuchsia, or the old #4E4376), no
// amber or yellow (#F5AF19, Tailwind amber), no green, sky or cyan, and no flat
// red (Tailwind red, or #F12711 as a plain text, fill, tint or border colour:
// it shows only as the red end of the gradient). Warm accents are the orange
// end of that gradient (#F48D17), buttons the gradient with black text, cool
// ones blue to black. Status meanings that used to ride on green and amber are
// carried by the label, a check mark, white versus dimmed white, or the brand
// orange and blue. The site-wide check (brandColors.test.mjs) leaves the admin
// pages out, so they get this one.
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

// Every Tailwind hue: the brand gives none of them (greys, white and black are fine).
const TAILWIND_HUE =
  /(?:^|[\s'"`:\[])(?:[a-z-]+:)*(?:text|bg|border(?:-[trblxy])?|from|via|to|ring|ring-offset|outline|decoration|fill|stroke|shadow|accent|caret|divide|placeholder)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/;

test('admin pages: no Tailwind colour names (amber, yellow, green and the rest)', () => {
  const hits = [];
  for (const f of files) {
    readFileSync(f, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (/^\s*(\/\/|\*)/.test(line)) return;
        const m = line.match(TAILWIND_HUE);
        if (m) hits.push(`${f}:${i + 1} Tailwind ${m[1]}`);
      });
  }
  assert.deepEqual(hits, []);
});

// The brand's own colours (brand/colors.md, from the app's lib/theme.dart).
// Any other written colour must be a grey: black, white or a shade between
// (the near-blacks #07070d, #0c0c14 and the like). A colour counts as grey when
// its red, green and blue differ by no more than 16 of 255.
const BRAND_HEX = new Set(['#F48D17', '#F12711', '#2B5876', '#000000', '#FFFFFF', '#11100E']);
const isGrey = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) <= 16;
const hexRgb = (h) => {
  let x = h.slice(1);
  if (x.length === 3) x = [...x].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16));
};
function offBrandColours(line) {
  const out = [];
  for (const h of line.match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi) ?? []) {
    if (!BRAND_HEX.has(h.toUpperCase()) && !isGrey(hexRgb(h)) && !/^#(?:fff|000)$/i.test(h)) out.push(h);
  }
  for (const m of line.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/gi)) {
    const rgb = [m[1], m[2], m[3]].map(Number);
    const hex = '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('').toUpperCase();
    if (!BRAND_HEX.has(hex) && !isGrey(rgb)) out.push(m[0] + ')');
  }
  // Red only as the end of the orange-to-red gradient: never a flat utility
  // colour, and no gradient that runs to red from anything but the brand orange.
  if (/(?:^|[\s'"`:])(?:[a-z-]+:)*[a-z-]+-\[(?:#F12711|rgba?\(\s*241\s*,\s*39\s*,\s*17)/i.test(line)) out.push('flat red #F12711');
  for (const g of line.match(/linear-gradient\([^)]*(?:\([^)]*\)[^)]*)*\)/gi) ?? []) {
    if (/#F12711|241\s*,\s*39\s*,\s*17/i.test(g) && !/#F48D17|244\s*,\s*141\s*,\s*23/i.test(g)) out.push(`gradient to red not from orange: ${g}`);
  }
  return out;
}

test('admin pages: only the brand colours and greys, and red only inside the orange-to-red gradient', () => {
  const hits = [];
  for (const f of files) {
    readFileSync(f, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (/^\s*(\/\/|\*)/.test(line)) return;
        for (const what of offBrandColours(line)) hits.push(`${f}:${i + 1} ${what}`);
      });
  }
  assert.deepEqual(hits, []);
});

// The colours this check was widened for (left on the admin pages after the
// 15 Dec batch). Each must be caught, so the test can't quietly go blind.
test('the admin colour check catches the old amber, green, flat red and light blue', () => {
  const caught = (line) => offBrandColours(line).length > 0 || TAILWIND_HUE.test(line) || VIOLET_OR_RED.test(line);
  for (const old of [
    "  in_progress: 'bg-[#F12711]/6',",
    "  in_progress: 'bg-[#F5AF19]',",
    '  className="h-full rounded-full bg-[linear-gradient(135deg,#F12711,#F5AF19)]"',
    "  in_progress: 'bg-[linear-gradient(135deg,#F12711,#F5AF19)] border-white/10',",
    '  className="absolute top-0 bottom-0 z-0 w-px bg-[#F5AF19]/50"',
    '  className="mt-2 w-full accent-[#F5AF19]"',
    "  pending: 'text-amber-300 bg-amber-400/10 border-amber-400/20',",
    "  medium: 'text-yellow-300',",
    "  completed: 'bg-green-400/5',",
    "  contacted: 'bg-sky-500/15 text-sky-300',",
    "  in_progress: 'text-[#9fb6dd] bg-[#2B5876]/15 border-[#2B5876]/30',",
    "  error: 'border-[#F12711]/40 text-white',",
    "  open: 'text-[#D1281C]',",
  ]) {
    assert.ok(caught(old), `not caught: ${old}`);
  }
  // ...and lets the brand through.
  for (const ok of [
    "  in_progress: 'bg-[linear-gradient(135deg,#F48D17,#F12711)] border-white/10',",
    "  in_progress: 'bg-[linear-gradient(135deg,rgba(244,141,23,0.06),rgba(241,39,17,0.06))]',",
    "  committed: 'bg-[linear-gradient(135deg,#2B5876,#000000)] text-white',",
    '  className="rounded-2xl border border-white/8 bg-[#0c0c14] shadow-2xl"',
    "  open: 'text-[#F48D17] bg-[#F48D17]/10 border-[#F48D17]/20',",
  ]) {
    assert.ok(!caught(ok), `wrongly caught: ${ok}`);
  }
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
