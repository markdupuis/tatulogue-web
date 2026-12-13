// Branded QR code as an SVG string, shared by the static site (lib/qrSvg.ts,
// at build time) and the Cloudflare Worker (src/worker.js, per request).
// Same house style as the admin's PNG (lib/admin/qr.ts): square black modules
// on white, a quiet zone of 3, the app icon in a rounded box at the centre,
// and error correction H so the icon doesn't stop it scanning.
//
// Only the qrcode library's core encoder is imported: no canvas, no fs.
import QRCodeCore from 'qrcode/lib/core/qrcode.js';

const QUIET_ZONE = 3;
const LOGO_BOX = 9;
const LOGO_HALO = 10.4;
const LOGO_BOX_RADIUS = 1.35;
const LOGO_HALO_RADIUS = 2.2;
const LOGO_SRC = '/images/qr-logo.png';

const escapeAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const round = (v) => Number(v.toFixed(2));

/**
 * @param {string} link what the code opens
 * @param {string} [label] accessible name
 * @returns {string} an <svg> element that fills its box
 */
export function qrSvg(link, label = 'QR code to get the Tatulogue app') {
  const qr = QRCodeCore.create(link, { errorCorrectionLevel: 'H' });
  const n = qr.modules.size;
  const size = n + QUIET_ZONE * 2;

  // One rectangle per horizontal run of dark modules keeps the markup small.
  let path = '';
  for (let row = 0; row < n; row++) {
    let col = 0;
    while (col < n) {
      if (!qr.modules.data[row * n + col]) { col++; continue; }
      let run = 1;
      while (col + run < n && qr.modules.data[row * n + col + run]) run++;
      path += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h${run}v1h-${run}z`;
      col += run;
    }
  }

  // Several codes can share a page, so the clip path id is unique per link.
  let hash = 0;
  for (let i = 0; i < link.length; i++) hash = (hash * 31 + link.charCodeAt(i)) >>> 0;
  const clipId = `tlqr-${hash.toString(36)}`;

  const c = size / 2;
  const haloXY = round(c - LOGO_HALO / 2);
  const boxXY = round(c - LOGO_BOX / 2);

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeAttr(label)}" shape-rendering="crispEdges" width="100%" height="100%" style="display:block">` +
    `<rect width="${size}" height="${size}" fill="#fff"/>` +
    `<path d="${path}" fill="#000"/>` +
    `<rect x="${haloXY}" y="${haloXY}" width="${LOGO_HALO}" height="${LOGO_HALO}" rx="${LOGO_HALO_RADIUS}" fill="#fff" shape-rendering="geometricPrecision"/>` +
    `<clipPath id="${clipId}"><rect x="${boxXY}" y="${boxXY}" width="${LOGO_BOX}" height="${LOGO_BOX}" rx="${LOGO_BOX_RADIUS}"/></clipPath>` +
    `<image href="${LOGO_SRC}" x="${boxXY}" y="${boxXY}" width="${LOGO_BOX}" height="${LOGO_BOX}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/>` +
    `</svg>`
  );
}
