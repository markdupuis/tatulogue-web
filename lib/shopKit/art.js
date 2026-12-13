// Shop kit artwork: the counter card (4 x 6 in) and the poster (11 x 17 in)
// that artists print for their counter, as one SVG string each.
//
// One source for every copy of the art:
// - the /shop-kit page previews it and turns it into PNG and PDF files in the
//   visitor's browser (app/shop-kit/ShopKitClient.tsx), for a shop's own copy;
// - scripts/build-shop-kit.mjs prints the ready-made files in public/shop-kit/
//   with Chromium (vector PDF, 300 dpi PNG).
//
// Look: the Shop Window brand system (Bone, Ink Black, Flash and Amber;
// Archivo Black, Pirata One, Space Grotesk; the blackletter T from
// public/images/logo-mark.svg, used as it is).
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

const INK = '#07070D';
const BONE = '#F2EBDD';
const FLASH = '#F12711';
const AMBER = '#F5AF19';

const THEMES = {
  light: { bg: BONE, fg: INK, muted: 'rgba(7,7,13,0.72)', accent: FLASH, small: FLASH, rule: INK },
  dark: { bg: INK, fg: BONE, muted: 'rgba(242,235,221,0.72)', accent: FLASH, small: AMBER, rule: BONE },
};

// The blackletter T, from public/images/logo-mark.svg (a 33 x 32 box).
const T_MARK = [
  'M13.526 8.707v7.154l-2.718 2.94h2.718v5.767S9.089 27.23 10.642 32c0 0 .943-3.993 5.213-4.437V8.707h-2.33Zm4.16 16.195v-6.1l2.662-2.94h-2.662V8.765h-1.054v20.409c5.878-1.83 5.157-6.988 5.157-6.988-1.719 3.106-4.103 2.717-4.103 2.717Z',
  'M24.285 5.435C26.836 3.438 26.67 0 26.67 0c-1.11 3.272-4.437 3.938-6.378 3.993h-10.26c-1.664 0-3.328.666-4.492 1.886-1.442 1.553-2.33 4.215.388 8.43 0 0-.666-3.994 1.996-5.713.666-.443 1.442-.61 2.219-.61H27.39l-3.106-2.551Z',
];
const T_BOX = { x0: 4.3, y0: 0, x1: 27.4, y1: 32 };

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

const escapeXml = (v) =>
  String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── QR code ──────────────────────────────────────────────────────────────
// Same house style as src/qr-svg.js: black modules on white, a quiet zone,
// error correction H, the app icon in a rounded box at the centre.

const QUIET_ZONE = 3;
const LOGO_BOX = 9;
const LOGO_HALO = 10.4;

function qrGroup(link, x, y, size, logoHref, idSuffix) {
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
  const clip = `tlkit-qr-${idSuffix}`;
  const s = size / total;
  return (
    `<g transform="translate(${r2(x)} ${r2(y)}) scale(${s.toFixed(5)})">` +
    `<rect width="${total}" height="${total}" fill="#fff"/>` +
    `<path d="${d}" fill="#000" shape-rendering="crispEdges"/>` +
    `<rect x="${r2(c - LOGO_HALO / 2)}" y="${r2(c - LOGO_HALO / 2)}" width="${LOGO_HALO}" height="${LOGO_HALO}" rx="2.2" fill="#fff"/>` +
    `<clipPath id="${clip}"><rect x="${r2(c - LOGO_BOX / 2)}" y="${r2(c - LOGO_BOX / 2)}" width="${LOGO_BOX}" height="${LOGO_BOX}" rx="1.35"/></clipPath>` +
    `<image href="${escapeXml(logoHref)}" x="${r2(c - LOGO_BOX / 2)}" y="${r2(c - LOGO_BOX / 2)}" width="${LOGO_BOX}" height="${LOGO_BOX}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice"/>` +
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

const ARCHIVO = "TLArchivoBlack, 'Archivo Black', sans-serif";
const PIRATA = "TLPirataOne, 'Pirata One', serif";
const GROTESK = "TLSpaceGrotesk, 'Space Grotesk', sans-serif";

/**
 * A font size that keeps a line of capitals in Space Grotesk Bold, with the
 * given tracking, inside maxWidth. Space Grotesk capitals average about 0.68em.
 */
function fitSize(str, base, maxWidth, spacingEm) {
  const est = str.length * (0.68 + spacingEm);
  return Math.min(base, maxWidth / Math.max(est, 1));
}

function fontFaces(fonts) {
  const face = (family, url, weight, format) =>
    `@font-face{font-family:${family};src:url("${url}") format("${format}");font-weight:${weight};font-style:normal;}`;
  return (
    face('TLArchivoBlack', fonts.archivoBlack, 400, 'woff') +
    face('TLPirataOne', fonts.pirataOne, 400, 'truetype') +
    face('TLSpaceGrotesk', fonts.spaceGrotesk500, 500, 'woff') +
    face('TLSpaceGrotesk', fonts.spaceGrotesk700, 700, 'woff')
  );
}

function frame(w, h, outer, gap, t) {
  return (
    `<rect x="${outer}" y="${outer}" width="${w - outer * 2}" height="${h - outer * 2}" fill="none" stroke="${t.rule}" stroke-width="${outer / 5}"/>` +
    `<rect x="${outer + gap}" y="${outer + gap}" width="${w - (outer + gap) * 2}" height="${h - (outer + gap) * 2}" fill="none" stroke="${t.rule}" stroke-width="${outer / 16}"/>`
  );
}

// ── The two pieces ───────────────────────────────────────────────────────

function cardBody(t, shop, link, logoHref) {
  const W = 400;
  const cx = W / 2;
  const foot = shop ? `FROM THE COUNTER AT ${shop.toUpperCase()}` : 'TATULOGUE.COM';
  const qrSize = 176;
  const qrY = 276;
  return [
    frame(W, 600, 18, 7, t),
    tMark(cx, 44, 46, 'url(#tlkit-flash)'),
    text(cx, 120, 'TATULOGUE', { font: ARCHIVO, size: 21, fill: t.fg, spacing: 5 }),
    `<line x1="${cx - 40}" y1="134" x2="${cx + 40}" y2="134" stroke="${t.accent}" stroke-width="2"/>`,
    text(cx, 184, 'Find your', { font: PIRATA, size: 50, fill: t.fg }),
    text(cx, 240, 'ARTIST.', { font: ARCHIVO, size: 54, fill: t.accent, spacing: 1 }),
    text(cx, 262, 'BY STYLE & LOCATION', { font: GROTESK, weight: 700, size: 11.5, fill: t.fg, spacing: 2.6 }),
    `<rect x="${cx - qrSize / 2 - 4}" y="${qrY - 4}" width="${qrSize + 8}" height="${qrSize + 8}" rx="10" fill="#fff" stroke="${t.rule}" stroke-width="1.5"/>`,
    qrGroup(link, cx - qrSize / 2, qrY, qrSize, logoHref, 'card'),
    text(cx, 484, 'SCAN WITH YOUR PHONE CAMERA', { font: GROTESK, weight: 700, size: 11.5, fill: t.fg, spacing: 1.6 }),
    text(cx, 501, 'The free tattoo app · iPhone · Android · Web', { font: GROTESK, weight: 500, size: 11, fill: t.muted }),
    `<line x1="44" y1="516" x2="${W - 44}" y2="516" stroke="${t.rule}" stroke-width="0.8"/>`,
    text(cx, 535, 'NO AI CONTENT · PROTECT THE ART', { font: GROTESK, weight: 700, size: 10.5, fill: t.small, spacing: 1.8 }),
    text(cx, 556, foot, { font: GROTESK, weight: 700, size: fitSize(foot, 11, 300, 0.12), fill: t.fg, spacing: 1.3 }),
  ].join('');
}

function posterBody(t, shop, link, logoHref) {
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
  const listX = 258;
  const listTop = 742;
  const step = 58;
  const items = list
    .map((line, i) => {
      const y = listTop + i * step;
      return (
        `<circle cx="${listX}" cy="${y - 11}" r="19" fill="${t.accent}"/>` +
        text(listX, y - 3, String(i + 1), { font: ARCHIVO, size: 22, fill: t.bg === INK ? INK : BONE }) +
        text(listX + 40, y, line, { font: GROTESK, weight: 700, size: 29, fill: t.fg, spacing: 1.5, anchor: 'start' })
      );
    })
    .join('');
  const qrSize = 400;
  const qrY = 1030;
  return [
    frame(W, 1700, 44, 16, t),
    tMark(cx, 112, 128, 'url(#tlkit-flash)'),
    text(cx, 318, 'TATULOGUE', { font: ARCHIVO, size: 56, fill: t.fg, spacing: 14 }),
    text(cx, 374, 'THE FREE TATTOO APP', { font: GROTESK, weight: 700, size: 27, fill: t.small, spacing: 7 }),
    text(cx, 520, 'Find your', { font: PIRATA, size: 150, fill: t.fg }),
    text(cx, 670, 'ARTIST.', { font: ARCHIVO, size: 158, fill: t.accent, spacing: 2 }),
    items,
    `<rect x="${cx - qrSize / 2 - 10}" y="${qrY - 10}" width="${qrSize + 20}" height="${qrSize + 20}" rx="24" fill="#fff" stroke="${t.rule}" stroke-width="3"/>`,
    qrGroup(link, cx - qrSize / 2, qrY, qrSize, logoHref, 'poster'),
    text(cx, 1500, 'SCAN. GET THE APP.', { font: ARCHIVO, size: 46, fill: t.fg, spacing: 3 }),
    text(cx, 1536, 'Free on iPhone & Android · or join on the web at app.tatulogue.com', { font: GROTESK, weight: 500, size: 21, fill: t.muted }),
    text(cx, 1572, 'PROTECT THE ART · PROTECT THE ARTIST', { font: GROTESK, weight: 700, size: 19, fill: t.small, spacing: 4 }),
    text(cx, 1608, foot, { font: GROTESK, weight: 700, size: fitSize(foot, 22, 860, 0.15), fill: t.fg, spacing: 3.2 }),
  ].join('');
}

/**
 * The finished artwork.
 * @param {{
 *   item: KitItem,
 *   theme?: KitTheme,
 *   shopName?: string,
 *   fonts: { archivoBlack: string, pirataOne: string, spaceGrotesk500: string, spaceGrotesk700: string },
 *   qrLogoHref: string,
 *   physicalSize?: boolean,
 * }} opts physicalSize sets width and height in inches (for printing to PDF).
 * @returns {string}
 */
export function kitSvg({ item, theme = 'light', shopName = '', fonts, qrLogoHref, physicalSize = false }) {
  const spec = KIT_ITEMS[item];
  const t = THEMES[theme] || THEMES.light;
  const shop = String(shopName || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const link = kitLink(item, shop);
  const size = physicalSize
    ? `width="${spec.width / 100}in" height="${spec.height / 100}in"`
    : `width="${spec.width}" height="${spec.height}"`;
  const body = item === 'card' ? cardBody(t, shop, link, qrLogoHref) : posterBody(t, shop, link, qrLogoHref);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${spec.width} ${spec.height}" ${size} role="img" aria-label="Tatulogue ${spec.label.toLowerCase()}: scan to get the free tattoo app">` +
    `<defs><style>${fontFaces(fonts)}</style>` +
    `<linearGradient id="tlkit-flash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${FLASH}"/><stop offset="1" stop-color="${AMBER}"/></linearGradient></defs>` +
    `<rect width="${spec.width}" height="${spec.height}" fill="${t.bg}"/>` +
    body +
    `</svg>`
  );
}
