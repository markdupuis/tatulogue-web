// Makes the share cards for the tattoo style quiz:
// public/images/share/quiz/quiz.jpg and one <slug>.jpg per result, 1200x630.
//
// Built from text, the brand colours and the site's own logo only (no AI
// images): the T mark from public/images/logo-mark.svg and the TATULOGUE
// wordmark cropped from public/logo.svg's "text-logo" group.
//
// Colours follow the owner's brand rules (15 Dec 2026): the logo and name are
// white only; no flat red; colour comes as a gradient, orange to red for fans;
// everything else black and white, no amber. Where each value comes from:
//   #FFFFFF  white: logo, name and text. Owner's rule; app lib/theme.dart `white`.
//   #11100E  ink background. App lib/theme.dart `backgroundDark`, the icon's ground.
//   #F48D17 -> #F12711 at 135deg  the fan gradient, orange to red. Red is the
//            app's `enthusiastGradientStart`; the orange is the orange part of
//            the app's own fan gradient. Owner's rule: orange to red.
//   Inter, the app's typeface (lib/theme.dart).
// The glow behind the text is the same orange-to-red pair, faded out.
//
// Not part of the build. Run it after changing a result's words in
// lib/styleQuiz.js, with Inter installed and Playwright available:
//   node scripts/quiz-share-cards.mjs
// then commit the JPEGs. tests/styleQuiz.test.mjs checks every result has one.

import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { RESULTS, RESULT_SLUGS, QUESTIONS, SHARE_CARD } from '../lib/styleQuiz.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = new URL('../', import.meta.url);
const outDir = new URL('public/images/share/quiz/', root);
mkdirSync(outDir, { recursive: true });

const INK = '#11100E';
const WHITE = '#FFFFFF';
const GRAD = 'linear-gradient(135deg, #F48D17, #F12711)';

const mark = readFileSync(new URL('public/images/logo-mark.svg', root), 'utf8').replaceAll('#11100E', WHITE);
const logo = readFileSync(new URL('public/logo.svg', root), 'utf8');
const textLogo = logo.slice(logo.indexOf('<g transform="matrix(1.9211538461538462 0 0 1.9211538461538462 640.0528317307691'));
const textLogoGroup = textLogo.slice(0, textLogo.indexOf('</g>\n</g>\n</g>') + '</g>\n</g>\n</g>'.length);
// The wordmark is already pure white (rgb(255,255,255)) in public/logo.svg.
const wordmark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="340.82 616.57 598.46 90.64">${textLogoGroup}</svg>`;

function page(body) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: ${SHARE_CARD.width}px; height: ${SHARE_CARD.height}px; background: ${INK}; color: ${WHITE};
    font-family: 'Inter', sans-serif; overflow: hidden; position: relative; }
  .glow { position: absolute; top: -260px; right: -220px; width: 760px; height: 760px; border-radius: 50%;
    background: radial-gradient(circle, rgba(244,141,23,0.26), rgba(241,39,17,0.18) 40%, transparent 70%); }
  .wrap { position: absolute; inset: 64px 72px; display: flex; flex-direction: column; }
  .brand { display: flex; align-items: center; gap: 16px; }
  .brand .mark svg { width: 44px; height: 43px; display: block; }
  .brand .word svg { height: 26px; width: auto; display: block; }
  .kicker { margin-top: 52px; font-weight: 700; font-size: 20px; letter-spacing: 0.28em; color: ${WHITE}; }
  .lead { margin-top: 18px; font-weight: 500; font-size: 40px; letter-spacing: -0.02em; color: rgba(255,255,255,0.78); }
  .name { margin-top: 4px; font-weight: 900; font-size: 116px; line-height: 1; letter-spacing: -0.045em; }
  .name.q { font-size: 88px; line-height: 1.02; max-width: 900px; }
  .tag { margin-top: 22px; font-weight: 500; font-size: 32px; letter-spacing: -0.01em; color: rgba(255,255,255,0.72); max-width: 960px; }
  .bar { width: 120px; height: 10px; border-radius: 5px; background: ${GRAD}; margin-top: 26px; }
  .foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; }
  .pill { background: ${GRAD}; color: ${WHITE}; font-weight: 700; font-size: 26px; padding: 16px 30px; border-radius: 999px; }
  .url { font-weight: 500; font-size: 24px; color: rgba(255,255,255,0.6); }
  </style></head><body><div class="glow"></div><div class="wrap">
  <div class="brand"><span class="mark">${mark}</span><span class="word">${wordmark}</span></div>
  ${body}
  </div></body></html>`;
}

function resultCard(r) {
  const size = r.short.length > 12 ? ' style="font-size: 100px"' : '';
  return page(`
  <p class="kicker">TATTOO STYLE QUIZ</p>
  <p class="lead">My tattoo style is</p>
  <p class="name"${size}>${r.short}</p>
  <div class="bar"></div>
  <p class="tag">${r.tagline}</p>
  <div class="foot"><span class="pill">What&rsquo;s yours? Take the quiz</span><span class="url">tatulogue.com/tattoo-style-quiz</span></div>`);
}

function quizCard() {
  return page(`
  <p class="kicker">FREE QUIZ &middot; ${QUESTIONS.length} QUESTIONS</p>
  <p class="name q" style="margin-top: 22px">Which tattoo style suits you?</p>
  <div class="bar"></div>
  <p class="tag">Seven quick questions. Find your style, then your artist.</p>
  <div class="foot"><span class="pill">Take the quiz</span><span class="url">tatulogue.com/tattoo-style-quiz</span></div>`);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: SHARE_CARD.width, height: SHARE_CARD.height }, deviceScaleFactor: 1 });
const tab = await ctx.newPage();
const cards = [['quiz', quizCard()], ...RESULT_SLUGS.map(slug => [slug, resultCard(RESULTS[slug])])];
for (const [name, html] of cards) {
  await tab.setContent(html);
  await tab.evaluate(() => document.fonts.ready);
  const img = await tab.screenshot({ type: 'jpeg', quality: 88 });
  writeFileSync(new URL(`${name}.jpg`, outDir), img);
  console.log(`public/images/share/quiz/${name}.jpg`);
}
await browser.close();
