// Prints the ready-made shop kit files in public/shop-kit/ from the same
// artwork the /shop-kit page uses (lib/shopKit/art.js):
//   tatulogue-counter-card.pdf / .png   4 x 6 in, QR -> /app?src=shopkit-card
//   tatulogue-poster.pdf / .png         11 x 17 in, QR -> /app?src=shopkit-poster
// PDFs are vector (text stays text, fonts embedded); PNGs are 300 dpi.
//
// Run after changing the artwork: node scripts/build-shop-kit.mjs
// Needs Playwright with Chromium; it is not a dependency of the site, because
// the site build never runs this. With a global install:
//   NODE_PATH=$(npm root -g) node scripts/build-shop-kit.mjs
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { KIT_ITEMS, kitSvg } from '../lib/shopKit/art.js';

// require() honours NODE_PATH, so a global Playwright install works too.
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pub = (...p) => path.join(root, 'public', ...p);

async function dataUrl(file, mime) {
  const b = await readFile(file);
  return `data:${mime};base64,${b.toString('base64')}`;
}

const fonts = {
  archivoBlack: await dataUrl(pub('shop-kit/fonts/ArchivoBlack.woff'), 'font/woff'),
  pirataOne: await dataUrl(pub('shop-kit/fonts/PirataOne-Regular.ttf'), 'font/ttf'),
  spaceGrotesk500: await dataUrl(pub('shop-kit/fonts/SpaceGrotesk-500.woff'), 'font/woff'),
  spaceGrotesk700: await dataUrl(pub('shop-kit/fonts/SpaceGrotesk-700.woff'), 'font/woff'),
};
const qrLogoHref = await dataUrl(pub('images/qr-logo.png'), 'image/png');

const browser = await chromium.launch();
try {
  for (const item of /** @type {const} */ (['card', 'poster'])) {
    const spec = KIT_ITEMS[item];
    const page = await browser.newPage({
      viewport: { width: spec.width, height: spec.height },
      deviceScaleFactor: 3,
    });

    const html = (svg) =>
      `<!doctype html><html><head><style>@page{margin:0}html,body{margin:0;padding:0}svg{display:block}</style></head><body>${svg}</body></html>`;

    // PNG: 100 units per inch x 3 = 300 dpi.
    await page.setContent(html(kitSvg({ item, fonts, qrLogoHref })));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    await page.screenshot({ path: pub('shop-kit', `${spec.file}.png`), clip: { x: 0, y: 0, width: spec.width, height: spec.height } });

    // PDF at the exact paper size.
    await page.setContent(html(kitSvg({ item, fonts, qrLogoHref, physicalSize: true })));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    const pdf = await page.pdf({
      width: `${spec.width / 100}in`,
      height: `${spec.height / 100}in`,
      printBackground: true,
      pageRanges: '1',
    });
    await writeFile(pub('shop-kit', `${spec.file}.pdf`), pdf);
    await page.close();
    console.log(`wrote public/shop-kit/${spec.file}.pdf and .png`);
  }
} finally {
  await browser.close();
}
