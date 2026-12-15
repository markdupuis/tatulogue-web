// Shop kit artwork: the counter card (4 x 6 in) and the poster (11 x 17 in)
// that artists print for their counter, as one SVG string each.
//
// One source for every copy of the art:
// - the /shop-kit page previews it and turns it into PNG and PDF files in the
//   visitor's browser (app/shop-kit/ShopKitClient.tsx), for a shop's own copy;
// - scripts/build-shop-kit.mjs prints the ready-made files in public/shop-kit/
//   with Chromium (vector PDF, 300 dpi PNG).
//
// Look: the owner's brand rules of 15 December 2026 first, then the app's own
// code (see the Brand section below): the logo and the name in pure white
// only, the artists' gradient of blue to black (this kit is for artists),
// everything else black and white, and Inter, the app's only typeface. The
// light (ink saver) look keeps the logo white on a solid black band. The T
// mark is public/images/logo-mark.svg and the TATULOGUE wordmark is the
// "text-logo" group of public/logo.svg, both used as they are.
// Copy: only what the site already says about the app.
//
// Units: 100 = 1 inch. Fonts and the QR logo are passed in as URLs, so the
// caller can embed them as data: URLs (an SVG drawn into a canvas, or saved,
// can't load anything from outside itself).
//
// Only the qrcode library's core encoder is imported: no canvas, no fs.
import QRCodeCore from 'qrcode/lib/core/qrcode.js';

export const SITE_ORIGIN = 'https://tatulogue.com';

/** @typedef {'card' | 'poster'} KitItem */
/** @typedef {'light' | 'dark'} KitTheme */

export const KIT_ITEMS = {
  card: { label: 'Counter card', size: '4 x 6 in', width: 400, height: 600, file: 'tatulogue-counter-card' },
  poster: { label: 'Poster', size: '11 x 17 in', width: 1100, height: 1700, file: 'tatulogue-poster' },
};

// The /app smart link (src/worker.js) accepts src of [A-Za-z0-9_-]{1,48}.
const SRC_MAX = 48;

/** A shop name as a short, link-safe slug: "Black Bumble Tattoo" -> "black-bumble-tattoo". */
export function shopSlug(name) {
  return String(name || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The src tag a printed code carries: shopkit-card, shopkit-poster, or with a
 * shop's own slug, shopkit-card-black-bumble-tattoo. Never longer than the
 * smart link accepts.
 * @param {KitItem} item
 * @param {string} [shopName]
 */
export function kitSrc(item, shopName) {
  const base = `shopkit-${item}`;
  const slug = shopSlug(shopName);
  if (!slug) return base;
  return `${base}-${slug}`.slice(0, SRC_MAX).replace(/-+$/, '');
}

/** @param {KitItem} item @param {string} [shopName] */
export function kitLink(item, shopName) {
  return `${SITE_ORIGIN}/app?src=${kitSrc(item, shopName)}`;
}

// ── Brand ────────────────────────────────────────────────────────────────
// The owner's rules (15 December 2026) come first: the logo and the name
// Tatulogue are pure white only; no flat red; colours are gradients (blue to
// black for artists); everything else is black and white, with grey for small
// print; no violet. Each value is then taken from the app's code
// (Tat-logue lib/theme.dart, AppColors) where one fits:
const INK = '#11100E'; //         backgroundDark, lib/theme.dart line 15; the app icon's ground
const WHITE = '#FFFFFF'; //       the app's white, lib/theme.dart line 8: the logo and name (owner's rule), paper on the light look, text on the gradient
const BLACK = '#000000'; //       pureBlack, lib/theme.dart line 7: the end of the artists' gradient (owner's rule: blue with black)
const ARTIST_START = '#2B5876'; // artistGradientStart, lib/theme.dart line 19; site HomeClient.tsx line 95
const GREY = '#8E8E8E'; //         grey (muted text), lib/theme.dart line 10
const OUTLINE = '#3A3A3A'; //      outline, lib/theme.dart line 33
const DIVIDER = '#2E2E2E'; //      dividerBright, lib/theme.dart line 13

// Light is the ink saver: white paper, black text, and the logo in white on a
// solid black band (badge), since the logo is never anything but white.
// Dark is the app's own look. Text on the gradient is always white.
const THEMES = {
  light: { bg: WHITE, fg: INK, muted: 'rgba(17,16,14,0.72)', small: INK, rule: INK, divider: INK, mark: WHITE, badge: INK, blockStroke: 'none' },
  dark: { bg: INK, fg: WHITE, muted: GREY, small: WHITE, rule: OUTLINE, divider: DIVIDER, mark: WHITE, badge: '', blockStroke: OUTLINE },
};
const GRADIENT = 'url(#tlkit-artist)';

// The T mark, from public/images/logo-mark.svg (a 33 x 32 box).
const T_MARK = [
  'M13.526 8.707v7.154l-2.718 2.94h2.718v5.767S9.089 27.23 10.642 32c0 0 .943-3.993 5.213-4.437V8.707h-2.33Zm4.16 16.195v-6.1l2.662-2.94h-2.662V8.765h-1.054v20.409c5.878-1.83 5.157-6.988 5.157-6.988-1.719 3.106-4.103 2.717-4.103 2.717Z',
  'M24.285 5.435C26.836 3.438 26.67 0 26.67 0c-1.11 3.272-4.437 3.938-6.378 3.993h-10.26c-1.664 0-3.328.666-4.492 1.886-1.442 1.553-2.33 4.215.388 8.43 0 0-.666-3.994 1.996-5.713.666-.443 1.442-.61 2.219-.61H27.39l-3.106-2.551Z',
];
const T_BOX = { x0: 4.3, y0: 0, x1: 27.4, y1: 32 };

// The TATULOGUE wordmark: the path of the "text-logo" group in
// public/logo.svg, in its own coordinates, cropped to the letters (the same
// crop as the Instagram post deck's wordmark).
const WORDMARK_PATH = 'M 21.45 -38.5 L 1.65 -38.5 L 1.65 -31.18 L 2.64 -31.9 L 8.25 -31.9 L 8.25 -0.99 L 7.54 0 L 15.56 0 L 14.85 -0.99 L 14.85 -31.9 L 20.46 -31.9 L 21.45 -31.18 Z M 56.87 -0.99 L 49.61 -37.51 L 50.11 -38.5 L 42.08 -38.5 L 42.57 -37.51 L 35.31 -0.99 L 34.38 0 L 42.41 0 L 41.91 -0.99 L 42.68 -4.9 L 48.84 -8.14 L 50.27 -0.99 L 49.77 0 L 57.8 0 Z M 44.16 -12.27 L 46.09 -21.95 L 47.63 -14.13 Z M 89.98 -38.5 L 70.18 -38.5 L 70.18 -31.18 L 71.17 -31.9 L 76.78 -31.9 L 76.78 -0.99 L 76.06 0 L 84.09 0 L 83.38 -0.99 L 83.38 -31.9 L 88.99 -31.9 L 89.98 -31.18 Z M 107.31 -37.51 L 107.31 -9.35 C 107.31 -3.9 111.76 0.55 117.2 0.55 C 122.65 0.55 127.11 -3.9 127.11 -9.35 L 127.11 -37.51 L 127.82 -38.5 L 119.79 -38.5 L 120.5 -37.51 L 120.5 -9.35 C 120.5 -7.09 119.46 -6.05 117.2 -6.05 C 114.95 -6.05 113.91 -7.09 113.91 -9.35 L 113.91 -37.51 L 114.62 -38.5 L 106.59 -38.5 Z M 112.25 -40.15 L 122.16 -40.15 L 122.16 -44.55 L 112.25 -44.55 Z M 144.43 -37.51 L 144.43 -0.99 L 143.72 0 L 162.58 0 L 162.58 -7.32 L 161.59 -6.6 L 151.03 -6.6 L 151.03 -37.51 L 151.75 -38.5 L 143.72 -38.5 Z M 179.91 -29.15 L 179.91 -9.35 C 179.91 -3.9 184.36 0.55 189.81 0.55 C 195.25 0.55 199.7 -3.9 199.7 -9.35 L 199.7 -29.15 C 199.7 -34.59 195.25 -39.05 189.81 -39.05 C 184.36 -39.05 179.91 -34.59 179.91 -29.15 Z M 186.5 -9.35 L 186.5 -29.15 C 186.5 -31.41 187.55 -32.45 189.81 -32.45 C 192.06 -32.45 193.1 -31.41 193.1 -29.15 L 193.1 -9.35 C 193.1 -7.09 192.06 -6.05 189.81 -6.05 C 187.55 -6.05 186.5 -7.09 186.5 -9.35 Z M 217.03 -29.15 L 217.03 -9.35 C 217.03 -3.9 221.48 0.55 226.93 0.55 C 232.38 0.55 236.83 -3.9 236.83 -9.35 L 236.83 -23.76 L 226.93 -18.48 L 226.93 -11.88 L 230.23 -13.64 L 230.23 -9.35 C 230.23 -7.09 229.19 -6.05 226.93 -6.05 C 224.67 -6.05 223.63 -7.09 223.63 -9.35 L 223.63 -29.15 C 223.63 -31.41 224.67 -32.45 226.93 -32.45 C 229.19 -32.45 230.23 -31.41 230.23 -29.15 L 230.23 -25.85 L 236.83 -29.15 C 236.83 -34.59 232.38 -39.05 226.93 -39.05 C 221.48 -39.05 217.03 -34.59 217.03 -29.15 Z M 254.16 -37.51 L 254.16 -9.35 C 254.16 -3.9 258.61 0.55 264.06 0.55 C 269.5 0.55 273.95 -3.9 273.95 -9.35 L 273.95 -37.51 L 274.67 -38.5 L 266.64 -38.5 L 267.36 -37.51 L 267.36 -9.35 C 267.36 -7.09 266.31 -6.05 264.06 -6.05 C 261.8 -6.05 260.75 -7.09 260.75 -9.35 L 260.75 -37.51 L 261.47 -38.5 L 253.44 -38.5 Z M 291.28 -37.51 L 291.28 -0.99 L 290.56 0 L 311.08 0 L 311.08 -13.64 L 304.48 -10.12 L 304.48 -6.6 L 297.88 -6.6 L 297.88 -11.99 L 304.48 -15.51 L 304.48 -22.11 L 297.88 -18.59 L 297.88 -31.9 L 304.48 -31.9 L 304.48 -28.38 L 311.08 -31.9 L 311.08 -38.5 L 290.56 -38.5 Z';
const WORDMARK_BOX = { x: 0.609, y: -45.591, w: 311.51, h: 47.182 };

const r2 = (v) => Number(v.toFixed(2));

function tMark(cx, top, height, fill) {
  const s = height / (T_BOX.y1 - T_BOX.y0);
  const w = (T_BOX.x1 - T_BOX.x0) * s;
  const tx = cx - w / 2 - T_BOX.x0 * s;
  return (
    `<g transform="translate(${r2(tx)} ${r2(top - T_BOX.y0 * s)}) scale(${s.toFixed(4)})" fill="${fill}">` +
    T_MARK.map((d) => `<path d="${d}"/>`).join('') +
    `</g>`
  );
}

function wordmark(cx, top, width, fill) {
  const h = (width * WORDMARK_BOX.h) / WORDMARK_BOX.w;
  const b = WORDMARK_BOX;
  return (
    `<svg x="${r2(cx - width / 2)}" y="${r2(top)}" width="${r2(width)}" height="${r2(h)}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" aria-label="TATULOGUE">` +
    `<path d="${WORDMARK_PATH}" fill="${fill}"/></svg>`
  );
}

const escapeXml = (v) =>
  String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── QR code ──────────────────────────────────────────────────────────────
// Same house style as src/qr-svg.js (a quiet zone, error correction H, the app
// icon in a rounded box at the centre), with the brand's ink for the modules
// on white paper. The icon is drawn here as vectors, the T mark in pure white
// on ink (the owner's rule: the logo is white only), not the raster
// images/qr-logo.png, whose T is the off-white #F1F1F9.

const QUIET_ZONE = 3;
const LOGO_BOX = 9;
const LOGO_HALO = 10.4;

function qrGroup(link, x, y, size) {
  const qr = QRCodeCore.create(link, { errorCorrectionLevel: 'H' });
  const n = qr.modules.size;
  const total = n + QUIET_ZONE * 2;
  let d = '';
  for (let row = 0; row < n; row++) {
    let col = 0;
    while (col < n) {
      if (!qr.modules.data[row * n + col]) { col++; continue; }
      let run = 1;
      while (col + run < n && qr.modules.data[row * n + col + run]) run++;
      d += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h${run}v1h-${run}z`;
      col += run;
    }
  }
  const c = total / 2;
  const s = size / total;
  return (
    `<g transform="translate(${r2(x)} ${r2(y)}) scale(${s.toFixed(5)})">` +
    `<rect width="${total}" height="${total}" fill="${WHITE}"/>` +
    `<path d="${d}" fill="${INK}" shape-rendering="crispEdges"/>` +
    `<rect x="${r2(c - LOGO_HALO / 2)}" y="${r2(c - LOGO_HALO / 2)}" width="${LOGO_HALO}" height="${LOGO_HALO}" rx="2.2" fill="${WHITE}"/>` +
    `<rect x="${r2(c - LOGO_BOX / 2)}" y="${r2(c - LOGO_BOX / 2)}" width="${LOGO_BOX}" height="${LOGO_BOX}" rx="1.35" fill="${INK}"/>` +
    // The app icon's T fills 62.5% of its height (images/qr-logo.png, rows 96-415 of 512).
    tMark(c, c - (LOGO_BOX * 0.625) / 2, LOGO_BOX * 0.625, WHITE) +
    `</g>`
  );
}

// ── Text helpers ─────────────────────────────────────────────────────────

/** Centred text. */
function text(x, y, str, { font, size, fill, spacing = 0, anchor = 'middle', weight }) {
  const w = weight ? ` font-weight="${weight}"` : '';
  const ls = spacing ? ` letter-spacing="${spacing}"` : '';
  return `<text x="${r2(x)}" y="${r2(y)}" font-family="${font}" font-size="${r2(size)}"${w}${ls} fill="${fill}" text-anchor="${anchor}">${escapeXml(str)}</text>`;
}

const INTER = "TLInter, Inter, sans-serif";

/** A thin outline for a gradient shape, on the dark look only. */
const stroke = (t, width) => (t.blockStroke && t.blockStroke !== 'none' ? ` stroke="${t.blockStroke}" stroke-width="${r2(width)}"` : '');

// Inter's advance widths, in em, measured from the bundled files.
const INTER_BLACK_ARTIST = 4.166; // "ARTIST." in Inter Black
const CAPS_EM = 0.66; // a line of Inter Bold capitals and spaces averages about 0.62em; a little spare

/**
 * A font size that keeps a line of Inter Bold capitals, with the given
 * tracking, inside maxWidth.
 */
function fitSize(str, base, maxWidth, spacingEm) {
  const est = str.length * (CAPS_EM + spacingEm);
  return Math.min(base, maxWidth / Math.max(est, 1));
}

function fontFaces(fonts) {
  const face = (url, weight) =>
    `@font-face{font-family:TLInter;src:url("${url}") format("woff");font-weight:${weight};font-style:normal;}`;
  return face(fonts.inter500, 500) + face(fonts.inter700, 700) + face(fonts.inter900, 900);
}

/** A thin frame, with a band of the artist gradient along its top edge. */
function frame(w, h, inset, band, t) {
  return (
    `<rect x="${inset}" y="${inset}" width="${w - inset * 2}" height="${band}" fill="${GRADIENT}"/>` +
    `<rect x="${inset}" y="${inset}" width="${w - inset * 2}" height="${h - inset * 2}" fill="none" stroke="${t.rule}" stroke-width="${inset / 12}"/>`
  );
}

/**
 * The solid black band behind the logo on the light look, from just under the
 * gradient edge of the frame down to bottom. None on the dark look, whose
 * paper is already the app's ink.
 */
function logoBand(w, inset, band, bottom, t) {
  if (!t.badge) return '';
  return `<rect x="${inset}" y="${inset + band}" width="${w - inset * 2}" height="${r2(bottom - inset - band)}" fill="${t.badge}"/>`;
}

/**
 * A word in white on a block of the artist gradient, the way the site sets
 * white text on its blue buttons. On the dark look the block gets a thin
 * outline, so its black end still shows against the ink paper.
 */
function gradientWord(cx, top, size, str, widthEm, spacing, t) {
  const textW = widthEm * size + spacing * (str.length - 1);
  const padX = size * 0.28;
  const h = size * 1.16;
  const w = textW + padX * 2;
  // Inter's capitals are 0.727em tall: centre them in the block.
  const base = top + (h + 0.727 * size) / 2;
  return (
    `<rect x="${r2(cx - w / 2)}" y="${r2(top)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(size * 0.14)}" fill="${GRADIENT}"${stroke(t, size * 0.025)}/>` +
    text(cx + spacing / 2, base, str, { font: INTER, weight: 900, size, fill: WHITE, spacing })
  );
}

// ── The two pieces ───────────────────────────────────────────────────────

function cardBody(t, shop, link) {
  const W = 400;
  const cx = W / 2;
  const foot = shop ? `FROM THE COUNTER AT ${shop.toUpperCase()}` : 'TATULOGUE.COM';
  const qrSize = 176;
  const qrY = 268;
  return [
    frame(W, 600, 18, 6, t),
    logoBand(W, 18, 6, 133, t),
    tMark(cx, 36, 42, t.mark),
    wordmark(cx, 88, 140, t.mark),
    `<rect x="${cx - 36}" y="120" width="72" height="3" rx="1.5" fill="${GRADIENT}"/>`,
    text(cx, 172, 'Find your', { font: INTER, weight: 900, size: 42, fill: t.fg, spacing: -1.4 }),
    gradientWord(cx, 182, 44, 'ARTIST.', INTER_BLACK_ARTIST, -0.6, t),
    text(cx, 254, 'BY STYLE & LOCATION', { font: INTER, weight: 700, size: 11.5, fill: t.fg, spacing: 2.6 }),
    `<rect x="${cx - qrSize / 2 - 4}" y="${qrY - 4}" width="${qrSize + 8}" height="${qrSize + 8}" rx="10" fill="${WHITE}" stroke="${t.rule}" stroke-width="1.5"/>`,
    qrGroup(link, cx - qrSize / 2, qrY, qrSize),
    text(cx, 474, 'SCAN WITH YOUR PHONE CAMERA', { font: INTER, weight: 700, size: 11.5, fill: t.fg, spacing: 1.6 }),
    text(cx, 492, 'The free tattoo app · iPhone · Android · Web', { font: INTER, weight: 500, size: 11, fill: t.muted }),
    `<line x1="44" y1="508" x2="${W - 44}" y2="508" stroke="${t.divider}" stroke-width="0.8"/>`,
    text(cx, 528, 'NO AI CONTENT · PROTECT THE ART', { font: INTER, weight: 700, size: 10.5, fill: t.small, spacing: 1.8 }),
    text(cx, 552, foot, { font: INTER, weight: 700, size: fitSize(foot, 11, 300, 0.12), fill: t.fg, spacing: 1.3 }),
  ].join('');
}

function posterBody(t, shop, link) {
  const W = 1100;
  const cx = W / 2;
  const foot = shop ? `FROM THE COUNTER AT ${shop.toUpperCase()}` : 'TATULOGUE.COM';
  const list = [
    'SEARCH ARTISTS BY STYLE & LOCATION',
    'FOLLOW THE ARTISTS YOU LOVE',
    'WATCH BANGERS: SHORT TATTOO VIDEOS',
    'READ UP ON TATTOO CULTURE',
    'NO AI CONTENT',
  ];
  const listX = 222;
  const listTop = 800;
  const step = 50;
  const items = list
    .map((line, i) => {
      const y = listTop + i * step;
      return (
        `<circle cx="${listX}" cy="${y - 10}" r="18" fill="${GRADIENT}"${stroke(t, 1.5)}/>` +
        text(listX, y - 1.5, String(i + 1), { font: INTER, weight: 900, size: 21, fill: WHITE }) +
        text(listX + 38, y, line, { font: INTER, weight: 700, size: 28, fill: t.fg, spacing: 1.4, anchor: 'start' })
      );
    })
    .join('');
  const qrSize = 380;
  const qrY = 1064;
  return [
    frame(W, 1700, 44, 16, t),
    logoBand(W, 44, 16, 410, t),
    tMark(cx, 100, 120, t.mark),
    wordmark(cx, 250, 420, t.mark),
    // Sits on the black band on the light look, so white on both.
    text(cx, 374, 'THE FREE TATTOO APP', { font: INTER, weight: 700, size: 27, fill: WHITE, spacing: 7 }),
    text(cx, 540, 'Find your', { font: INTER, weight: 900, size: 140, fill: t.fg, spacing: -4.9 }),
    gradientWord(cx, 570, 150, 'ARTIST.', INTER_BLACK_ARTIST, -2, t),
    items,
    `<rect x="${cx - qrSize / 2 - 10}" y="${qrY - 10}" width="${qrSize + 20}" height="${qrSize + 20}" rx="24" fill="${WHITE}" stroke="${t.rule}" stroke-width="3"/>`,
    qrGroup(link, cx - qrSize / 2, qrY, qrSize),
    text(cx, 1514, 'SCAN. GET THE APP.', { font: INTER, weight: 900, size: 46, fill: t.fg, spacing: 1 }),
    text(cx, 1550, 'Free on iPhone & Android · or join on the web at app.tatulogue.com', { font: INTER, weight: 500, size: 21, fill: t.muted }),
    text(cx, 1584, 'PROTECT THE ART · PROTECT THE ARTIST', { font: INTER, weight: 700, size: 19, fill: t.small, spacing: 4 }),
    text(cx, 1618, foot, { font: INTER, weight: 700, size: fitSize(foot, 22, 860, 0.15), fill: t.fg, spacing: 3.2 }),
  ].join('');
}

/**
 * The finished artwork.
 * @param {{
 *   item: KitItem,
 *   theme?: KitTheme,
 *   shopName?: string,
 *   fonts: { inter500: string, inter700: string, inter900: string },
 *   physicalSize?: boolean,
 * }} opts physicalSize sets width and height in inches (for printing to PDF).
 * @returns {string}
 */
export function kitSvg({ item, theme = 'light', shopName = '', fonts, physicalSize = false }) {
  const spec = KIT_ITEMS[item];
  const t = THEMES[theme] || THEMES.light;
  const shop = String(shopName || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const link = kitLink(item, shop);
  const size = physicalSize
    ? `width="${spec.width / 100}in" height="${spec.height / 100}in"`
    : `width="${spec.width}" height="${spec.height}"`;
  const body = item === 'card' ? cardBody(t, shop, link) : posterBody(t, shop, link);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${spec.width} ${spec.height}" ${size} role="img" aria-label="Tatulogue ${spec.label.toLowerCase()}: scan to get the free tattoo app">` +
    `<defs><style>${fontFaces(fonts)}</style>` +
    // The app's gradients run at 135 degrees, start colour top-left (lib/theme.dart lines 38-48).
    `<linearGradient id="tlkit-artist" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${ARTIST_START}"/><stop offset="1" stop-color="${BLACK}"/></linearGradient></defs>` +
    `<rect width="${spec.width}" height="${spec.height}" fill="${t.bg}"/>` +
    body +
    `</svg>`
  );
}
