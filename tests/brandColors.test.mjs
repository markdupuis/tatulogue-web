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

const BANNED = [
  [/#F5AF19/i, 'amber #F5AF19'],
  [/245,\s*175,\s*25/, 'amber rgba(245,175,25)'],
  [/#4E4376/i, 'violet #4E4376'],
  [/78,\s*67,\s*118/, 'violet rgba(78,67,118)'],
  [/#9db8d4/i, 'light blue #9db8d4'],
  [/#8ea4cf|#b9c6e6|#9fb6dd/i, 'light blue link colour'],
  [/text-\[#F12711\]/i, 'flat red text'],
  // The charts' old data scales: green, lime, yellow, amber-orange and flat red
  // (pain chart), red-orange, olive, sage and light blue (healing timeline).
  [/#3FB68B|#9ACD5A|#F5C542|#F39C34|#D1281C/i, 'old pain chart colour'],
  [/#f5641a|#c9c46a|#7fb39a/i, 'old healing timeline colour'],
];

test('no amber, violet or light-blue colour, and no flat red text, in the site code', () => {
  const hits = [];
  for (const f of files) {
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return; // comments may name the old values
      for (const [re, what] of BANNED) if (re.test(line)) hits.push(`${f}:${i + 1} ${what}`);
    });
  }
  assert.deepEqual(hits, []);
});

// Tailwind's own colour names (text-amber-400, border-violet-500/20 ...) carry
// no hex code, so the list above can't see them. The owner's palette is black,
// white and the two gradients, given as hex values, so no Tailwind hue belongs
// in the site code (greys such as zinc, neutral and white/black opacity are fine).
const TAILWIND_HUE = /(?:^|[\s'"`:])(?:text|bg|border(?:-[trblxy])?|from|via|to|ring|ring-offset|outline|decoration|fill|stroke|shadow|accent|caret|divide|placeholder)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/;

test('no Tailwind colour names (amber, yellow, violet and the rest) in the site code', () => {
  const hits = [];
  for (const f of files) {
    const lines = readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;
      const m = line.match(TAILWIND_HUE);
      if (m) hits.push(`${f}:${i + 1} Tailwind ${m[1]}: ${line.trim().slice(0, 100)}`);
    });
  }
  assert.deepEqual(hits, []);
});

// Gradient text (background-clip: text) is read against the page, so each
// colour stop must itself pass WCAG AA (4.5:1) on the site's dark grounds:
// #07070D (most pages), #000000 (app/globals.css body) and #11100E (the app's
// backgroundDark, a touch lighter, close to the cards' white/3% tint). The cool
// gradient's black end (1:1) and its blue start (about 2.7:1) fail, so
// blue-to-black can be a button or block behind white text, never the text.
const GROUNDS = ['#07070D', '#000000', '#11100E'];
const hexToRgb = (h) => {
  let x = h.slice(1);
  if (x.length === 3) x = [...x].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16) / 255);
};
const luminance = (h) => {
  const [r, g, b] = hexToRgb(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const hexesIn = (s) => s.match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi) ?? [];

// Each place text is clipped to a background: [file, where, the colour stops].
function gradientTexts(f, s) {
  const out = [];
  // CSS rules: globals.css, inline <style> blocks, the worker's pages.
  for (const m of s.matchAll(/background-clip:\s*text/g)) {
    const open = s.lastIndexOf('{', m.index);
    const close = s.indexOf('}', m.index);
    const block = s.slice(open, close);
    out.push([f, s.slice(s.lastIndexOf('\n', open) + 1, open).trim() || 'css rule', hexesIn(block)]);
  }
  // JSX: className bg-clip-text, or style={{ backgroundClip: 'text' }}.
  for (const m of s.matchAll(/\bbg-clip-text\b|(?<![-\w])backgroundClip:\s*['"]text['"]/g)) {
    const start = s.lastIndexOf('<', m.index);
    let depth = 0;
    let end = m.index;
    for (; end < s.length; end++) {
      const c = s[end];
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '>' && depth === 0 && s[end - 1] !== '=') break;
    }
    const tag = s.slice(start, end + 1);
    let stops = hexesIn(tag.replace(/\b(?:text|border|shadow)-\[#[0-9a-f]+\]/gi, ''));
    for (const r of tag.matchAll(/background(?:Image)?:\s*([A-Za-z_]\w*)/g)) {
      const def = s.match(new RegExp(`const ${r[1]}\\s*=\\s*(['"\`])(.*?)\\1`));
      if (def) stops = stops.concat(hexesIn(def[2]));
    }
    const line = s.slice(0, m.index).split('\n').length;
    out.push([f, `line ${line}`, stops]);
  }
  return out;
}

test('gradient text keeps WCAG AA contrast on the black page at every colour stop', () => {
  const hits = [];
  let seen = 0;
  for (const f of files) {
    for (const [file, where, stops] of gradientTexts(f, readFileSync(f, 'utf8'))) {
      seen++;
      if (stops.length === 0) {
        hits.push(`${file} ${where}: gradient text whose colours this test can't read; use .tl-text-warm or white`);
        continue;
      }
      for (const stop of stops) {
        for (const ground of GROUNDS) {
          const ratio = contrast(stop, ground);
          if (ratio < 4.5) hits.push(`${file} ${where}: ${stop} on ${ground} is ${ratio.toFixed(2)}:1`);
        }
      }
    }
  }
  assert.ok(seen > 0, 'expected at least the .tl-text-warm rule');
  assert.deepEqual(hits, []);
});

test('the cool gradient fails as text, the warm one passes (the check itself)', () => {
  const s = `<span className="bg-clip-text text-transparent" style={{ backgroundImage: COOL }}>x</span>
const COOL = 'linear-gradient(135deg, #2B5876, #000000)';
<span style={{ background: 'linear-gradient(135deg, #F48D17, #F12711)', backgroundClip: 'text' }}>y</span>`;
  const [cool, warm] = gradientTexts('fixture', s);
  assert.deepEqual(cool[2], ['#2B5876', '#000000']);
  assert.ok(cool[2].some((h) => GROUNDS.some((g) => contrast(h, g) < 4.5)));
  assert.deepEqual(warm[2], ['#F48D17', '#F12711']);
  assert.ok(warm[2].every((h) => GROUNDS.every((g) => contrast(h, g) >= 4.5)));
});

test('a label that reads TATULOGUE is plain white, never gradient text', () => {
  const hits = [];
  for (const f of files.filter((x) => x.endsWith('.tsx'))) {
    const s = readFileSync(f, 'utf8');
    const whiteClass = /\.tl-text-grad-blue \{ color: #fff; \}/.test(s);
    for (const m of s.matchAll(/<(\w+)((?:[^<>]|=>)*)>\s*TATULOGUE\s*</g)) {
      const attrs = m[2];
      const white = /\btext-white\b(?!\/)/.test(attrs) || (whiteClass && /\btl-text-grad-blue\b/.test(attrs));
      if (!white || /tl-text-warm|bg-clip-text|backgroundClip|style=/.test(attrs)) {
        hits.push(`${f}:${s.slice(0, m.index).split('\n').length} ${m[0].replace(/\s+/g, ' ').slice(0, 100)}`);
      }
    }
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
    // A className written as a template over several lines (the store's
    // checkout button) slips past the one-line match above.
    for (const m of s.matchAll(/className=\{`([^`]*\btl-btn-energy\b[^`]*)`\}/g)) {
      if (/\btext-white\b/.test(m[1])) hits.push(`${f}: white text on a warm button: ${m[1].trim().slice(0, 80)}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('the header wordmark is white', () => {
  const chrome = readFileSync('components/site/SiteChrome.tsx', 'utf8');
  assert.match(chrome, /text-white">TATULOGUE</);
});

// Red only ever shows as the end of the orange-to-red gradient: a line of code
// that names the brand red (#F12711 or rgba(241,39,17)) must be drawing a
// gradient, an SVG gradient stop, or be the palette's own definition of it.
test('no flat red anywhere: the brand red appears only inside a gradient', () => {
  const hits = [];
  for (const f of files) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;
      if (!/#F12711|241,\s*39,\s*17/i.test(line)) return;
      if (/gradient|stopColor|^\s*red: '#F12711',$/.test(line)) return;
      hits.push(`${f}:${i + 1} ${line.trim().slice(0, 100)}`);
    });
  }
  assert.deepEqual(hits, []);
});

// The pain chart's levels and the healing timeline's stages (lib/chartColours.js,
// used by lib/painChart.js and app/tattoo-healing-timeline/SourcedList.tsx, in
// both languages).
const chart = await import('../lib/chartColours.js');
const painChart = await import('../lib/painChart.js');
const WARM = 'linear-gradient(135deg, #F48D17, #F12711)';
const BRAND_SOLIDS = ['#F48D17', '#FFFFFF'];
// A gradient is judged by both its ends; a colour by itself.
const ends = (paint) => (paint === WARM ? ['#F48D17', '#F12711'] : [paint]);

test('every chart colour is a brand colour, the warm gradient, or the brand blue mixed with white', () => {
  for (const [t, hex] of Object.entries(chart.BLUE_TINTS)) assert.equal(chart.blueTint(Number(t)), hex, `blue + ${t} white`);
  const tints = Object.values(chart.BLUE_TINTS);
  const paints = [...Object.values(chart.PAIN_PAINTS), ...chart.STAGE_PAINTS, ...Object.values(chart.MARKERS)];
  for (const p of paints) {
    assert.ok(p === WARM || BRAND_SOLIDS.includes(p) || tints.includes(p), `${p} is not from the brand`);
  }
  assert.equal(chart.WARM_GRADIENT, WARM);
  // The pain chart's levels take their paint from here, in order, low to high.
  assert.deepEqual(painChart.LEVELS.map((l) => l.paint), Object.values(chart.PAIN_PAINTS));
  assert.deepEqual(painChart.LEVELS.map((l) => l.id), Object.keys(chart.PAIN_PAINTS));
});

test('every chart colour reads on the black page, also under the badge\'s dark text', () => {
  const hits = [];
  for (const p of [...Object.values(chart.PAIN_PAINTS), ...chart.STAGE_PAINTS]) {
    for (const stop of ends(p)) {
      for (const ground of GROUNDS) {
        const ratio = contrast(stop, ground);
        if (ratio < 4.5) hits.push(`${stop} on ${ground} is ${ratio.toFixed(2)}:1`);
      }
    }
  }
  assert.deepEqual(hits, []);
});

// Colour blindness: the steps must stay apart for the two common red-green
// kinds (deuteranopia, protanopia) and for tritanopia. Each colour is run
// through the Machado, Oliveira and Fernandes (2009) full-severity simulation
// and compared in CIELAB; a gradient counts by its own mean colour. Any two
// steps must differ by at least 10 (about twice what most people notice).
const linear = (h) => hexToRgb(h).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const CVD = {
  none: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const toLab = ([r, g, b]) => {
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
};
const seen = (paint, kind) => {
  const cols = ends(paint).map(linear);
  const mean = [0, 1, 2].map((i) => cols.reduce((a, c) => a + c[i], 0) / cols.length);
  const m = CVD[kind];
  return toLab(m.map((row) => Math.min(1, Math.max(0, row[0] * mean[0] + row[1] * mean[1] + row[2] * mean[2]))));
};

test('the chart steps stay apart for colour-blind readers too', () => {
  const hits = [];
  for (const [name, scale] of [['pain levels', Object.values(chart.PAIN_PAINTS)], ['healing stages', chart.STAGE_PAINTS]]) {
    for (const kind of Object.keys(CVD)) {
      for (let i = 0; i < scale.length; i++) {
        for (let j = i + 1; j < scale.length; j++) {
          const d = Math.hypot(...seen(scale[i], kind).map((v, k) => v - seen(scale[j], kind)[k]));
          if (d < 10) hits.push(`${name}, ${kind}: ${scale[i]} and ${scale[j]} differ by ${d.toFixed(1)}`);
        }
      }
    }
  }
  assert.deepEqual(hits, []);
});

test('the charts draw their levels with the paint helpers, so the gradient shows', () => {
  for (const f of [
    'app/tattoo-pain-chart/PainChart.tsx',
    'app/donde-duele-mas-tatuarse/MapaDelDolor.tsx',
    'app/tattoo-pain-chart/page.tsx',
    'app/donde-duele-mas-tatuarse/page.tsx',
    'app/tattoo-healing-timeline/SourcedList.tsx',
    'app/tattoo-healing-timeline/HealingTimeline.tsx',
    'app/tattoo-healing-timeline/page.tsx',
    'app/proceso-de-cicatrizacion-de-un-tatuaje/ListaConFuentes.tsx',
    'app/proceso-de-cicatrizacion-de-un-tatuaje/LineaDeTiempo.tsx',
    'app/proceso-de-cicatrizacion-de-un-tatuaje/page.tsx',
  ]) {
    const s = readFileSync(f, 'utf8');
    // A gradient set as backgroundColor or as an SVG fill draws nothing.
    assert.doesNotMatch(s, /backgroundColor:\s*(l|level)\.(paint|colour)|backgroundColor:\s*(STAGE_COLOURS|marker|colour)\b/, f);
    assert.doesNotMatch(s, /fill=\{level\.(paint|colour)\}/, f);
  }
  for (const f of ['app/tattoo-pain-chart/PainChart.tsx', 'app/donde-duele-mas-tatuarse/MapaDelDolor.tsx']) {
    const s = readFileSync(f, 'utf8');
    assert.match(s, /<WarmDefs id=\{`\$\{SVG_WARM_ID\}-\$\{view\}`\} \/>/, f);
    assert.match(s, /fill=\{svgFill\(level\.paint, `\$\{SVG_WARM_ID\}-\$\{view\}`\)\}/, f);
  }
});

// Pictures and posts the site serves as files (public/: SVGs, the web app
// manifest; content/: the blog posts) carry colours too, and the code checks
// above don't read them. The pain chart post's body diagram kept the old flat
// red, green and yellow scale until 15 Dec 2026. Every colour written in these
// files must be a brand colour, one of the chart's blue tints (the brand blue
// mixed with white, lib/chartColours.js), or a grey (red, green and blue
// within 16 of 255 of each other, black and white included); red may appear
// only as a gradient stop.
const ASSET_FILES = execSync('git ls-files public content', { encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter((f) => /\.(svg|webmanifest|md|mdx|json|css|html)$/.test(f));
const ASSET_OK = new Set(['#F48D17', '#F12711', '#2B5876', ...Object.values(chart.BLUE_TINTS)]);
const assetHexRgb = (h) => hexToRgb(h).map((c) => Math.round(c * 255));
const isGreyHex = (h) => {
  const rgb = assetHexRgb(h);
  return Math.max(...rgb) - Math.min(...rgb) <= 16;
};
function offBrandInAsset(line) {
  const out = [];
  for (const h of line.match(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b/gi) ?? []) {
    const up = (h.length > 5 ? h.slice(0, 7) : '#' + [...h.slice(1, 4)].map((c) => c + c).join('')).toUpperCase();
    if (!ASSET_OK.has(up) && !isGreyHex(up)) out.push(`off-brand ${h}`);
  }
  // Red only as a gradient stop: take out every stop-color and CSS gradient,
  // and no red may be left on the line (a fill, stroke, colour or background).
  const rest = line
    .replace(/stop-color\s*[=:]\s*["']?[^"';\s>]*["']?/gi, '')
    .replace(/linear-gradient\((?:[^()]|\([^()]*\))*\)/gi, '');
  if (/#F12711|241[\s,]+39[\s,]+17\b/i.test(rest)) out.push('flat red #F12711');
  return out;
}

test('pictures and posts the site serves: only brand colours, the chart tints and greys', () => {
  assert.ok(ASSET_FILES.includes('public/images/blog/tattoo-pain-chart-body-diagram.svg'));
  const hits = [];
  for (const f of ASSET_FILES) {
    readFileSync(f, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (/^\s*<!--/.test(line)) return; // a note in an SVG may name the old values
        for (const what of offBrandInAsset(line)) hits.push(`${f}:${i + 1} ${what}`);
      });
  }
  assert.deepEqual(hits, []);
});

test('the asset check catches the pain diagram\'s old scale and labels', () => {
  const before = [
    '<polygon points="1,1 2,2" fill="#D1281C" stroke="#07070d"><title>Ribs: Severe</title></polygon>',
    '<ellipse cx="1" cy="1" rx="1" ry="1" fill="#E8602C"><title>Groin: High</title></ellipse>',
    '<rect fill="#F39C34"/>',
    '<rect fill="#F5C542"/>',
    '<rect fill="#9ACD5A"/>',
    '<rect fill="#3FB68B"/>',
    '<text fill="#9fb6dd">FRONT</text>',
    '<text fill="#8a8aa0">Grey areas</text>',
    '<rect fill="#F12711"/>',
    '<rect fill="#F5AF19"/>',
    '<rect fill="#6B4FFF"/>',
    '<rect fill="#F5AF19CC"/>',
    '<linearGradient id="g"><stop stop-color="#F48D17"/><stop stop-color="#F12711"/></linearGradient><rect fill="#F12711"/>',
    '.x { background:#F12711 }',
  ];
  for (const line of before) assert.ok(offBrandInAsset(line).length > 0, `not caught: ${line}`);
  for (const line of [
    '<stop offset="1" stop-color="#F12711"/>',
    '<rect fill="#5E8097"/>',
    '<rect fill="#11100E"/>',
    '<text fill="#8E8E8E">small print</text>',
  ]) {
    assert.deepEqual(offBrandInAsset(line), [], line);
  }
});

// The pain chart diagram's scale is the interactive chart's, with one more
// step: low to moderate-high take PAIN_PAINTS' blue tints and white; high and
// severe both take the warm gradient, high with black stripes over it, so the
// two stay apart without a third warm colour. Its words keep WCAG AA contrast.
test('pain chart diagram: each level has its brand paint, and its text reads', () => {
  const svg = readFileSync('public/images/blog/tattoo-pain-chart-body-diagram.svg', 'utf8');
  const WANT = {
    Low: chart.PAIN_PAINTS.low,
    'Low-moderate': chart.PAIN_PAINTS['low-moderate'],
    Moderate: chart.PAIN_PAINTS.moderate,
    'Moderate-high': chart.PAIN_PAINTS['moderate-high'],
    High: 'url(#tl-pain-warm)',
    Severe: 'url(#tl-pain-warm)',
  };
  const regions = [...svg.matchAll(/fill="([^"]+)"[^>]*><title>[^<:]*: ([A-Za-z-]+)<\/title>/g)];
  assert.ok(regions.length >= 40, `found ${regions.length} placements`);
  for (const [, fill, level] of regions) assert.equal(fill, WANT[level], `${level} placement painted ${fill}`);
  // The warm gradient runs orange to red, as the site's buttons do.
  assert.match(svg, /<linearGradient id="tl-pain-warm"[^>]*><stop offset="0" stop-color="#F48D17"\/><stop offset="1" stop-color="#F12711"\/><\/linearGradient>/);
  // Every High placement has the stripes drawn over it; no other level does.
  const high = regions.filter((r) => r[2] === 'High').length;
  const stripes = (svg.match(/fill="url\(#tl-pain-stripes\)"/g) ?? []).length;
  assert.equal(stripes, high + 1, 'one stripe layer per High placement, plus the key');
  // Text: every <text> fill against the picture's ground.
  const ground = svg.match(/<rect width="960" height="800"[^>]*fill="(#[0-9A-Fa-f]{6})"/)[1];
  for (const [, fill] of svg.matchAll(/<text[^>]*fill="(#[0-9A-Fa-f]{6})"/g)) {
    const ratio = contrast(fill, ground);
    assert.ok(ratio >= 4.5, `text ${fill} on ${ground} is ${ratio.toFixed(2)}:1`);
  }
});
