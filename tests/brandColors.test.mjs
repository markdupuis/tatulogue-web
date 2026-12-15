// The owner's brand rules (15 Dec 2026), checked across the site's own code:
// "our logo and name is white only. and we dont use that hards a red we use a
// gradient orange to red, and a gradient blue with black and white".
// So: no red-to-amber or blue-to-violet gradient, no violet, amber or light-blue
// accent; warm buttons are orange to red with black text (white text on that
// gradient is 2.4:1 at its orange end, under WCAG AA's 4.5:1; black is 5.0:1
// to 8.7:1); the TATULOGUE wordmark in the header is white.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const files = execSync('git ls-files app components lib src', { encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter((f) => /\.(tsx|ts|js|mjs|css)$/.test(f))
  .filter((f) => !/^(app|components)\/admin\//.test(f)); // staff-only pages

// The healing-timeline charts colour their six stages on a scale of their own;
// that data palette is a separate piece of work, not a button or link colour.
const CHART_PALETTE_FILES = new Set([
  'app/tattoo-healing-timeline/SourcedList.tsx',
  'app/tattoo-healing-timeline/HealingTimeline.tsx',
  'app/tattoo-healing-timeline/page.tsx',
  'app/proceso-de-cicatrizacion-de-un-tatuaje/LineaDeTiempo.tsx',
  'app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx',
]);

const BANNED = [
  [/#F5AF19/i, 'amber #F5AF19'],
  [/245,\s*175,\s*25/, 'amber rgba(245,175,25)'],
  [/#4E4376/i, 'violet #4E4376'],
  [/78,\s*67,\s*118/, 'violet rgba(78,67,118)'],
  [/#9db8d4/i, 'light blue #9db8d4'],
  [/#8ea4cf|#b9c6e6|#9fb6dd/i, 'light blue link colour'],
  [/text-\[#F12711\]/i, 'flat red text'],
];

test('no amber, violet or light-blue colour, and no flat red text, in the site code', () => {
  const hits = [];
  for (const f of files) {
    if (CHART_PALETTE_FILES.has(f)) continue;
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return; // comments may name the old values
      for (const [re, what] of BANNED) if (re.test(line)) hits.push(`${f}:${i + 1} ${what}`);
    });
  }
  assert.deepEqual(hits, []);
});

test('warm buttons are orange to red with black text', () => {
  const hits = [];
  for (const f of files) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/\.tl-btn-energy \{([^}]*)\}/g)) {
      if (!/linear-gradient\(135deg, #F48D17, #F12711\)/.test(m[1]) || !/color: #000/.test(m[1])) hits.push(`${f}: ${m[0]}`);
    }
    for (const m of s.matchAll(/(['"`])([^'"`\n]*\btl-btn-energy\b[^'"`\n]*)\1/g)) {
      if (/\btext-white\b/.test(m[2])) hits.push(`${f}: white text on a warm button: ${m[2]}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('the header wordmark is white', () => {
  const chrome = readFileSync('components/site/SiteChrome.tsx', 'utf8');
  assert.match(chrome, /text-white">TATULOGUE</);
});
