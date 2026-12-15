// Checks lib/appCardRoom.js: where a page's content ends on the right, so the
// desktop app card (components/site/AppBar.tsx) shows only in a free side
// margin wide enough for it, on every page. Run with `npm test` (Node 18+).
// The page is a small stand-in: boxes with a place, a style and children.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  APP_CARD_BOTTOM,
  APP_CARD_END,
  APP_CARD_HEIGHT,
  everUnderCard,
  isBand,
  pageContentRight,
} from '../lib/appCardRoom.js';
import { APP_CARD_GAP, APP_CARD_RIGHT, APP_CARD_WIDTH, appCardLayout } from '../lib/blogBanner.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

// ── A stand-in page ────────────────────────────────────────────────────
const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });
const STYLE = {
  display: 'block', position: 'static', visibility: 'visible', overflowX: 'visible', filter: 'none',
  pointerEvents: 'auto', animationName: 'none', backgroundImage: 'none', backgroundColor: 'rgba(0, 0, 0, 0)',
  boxShadow: 'none',
  borderTopWidth: '0px', borderRightWidth: '0px', borderBottomWidth: '0px', borderLeftWidth: '0px',
  borderTopStyle: 'none', borderRightStyle: 'none', borderBottomStyle: 'none', borderLeftStyle: 'none',
  borderTopColor: 'rgb(0, 0, 0)', borderRightColor: 'rgb(0, 0, 0)', borderBottomColor: 'rgb(0, 0, 0)', borderLeftColor: 'rgb(0, 0, 0)',
};
// Selectors as lib/appCardRoom.js uses them: tag, [attr] and [attr="value"], comma-separated.
function matchesOne(el, sel) {
  const attr = sel.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/);
  if (attr) return attr[2] === undefined ? attr[1] in el.attrs : el.attrs[attr[1]] === attr[2];
  return el.tagName.toLowerCase() === sel;
}
function el(tag, { box, style = {}, attrs = {} } = {}, ...kids) {
  const node = {
    nodeType: 1,
    tagName: tag.toUpperCase(),
    attrs,
    style: { ...STYLE, ...style },
    box: box ?? rect(0, 0, 0, 0),
    childNodes: kids,
    get children() { return kids.filter(k => k.nodeType === 1); },
    get textContent() { return kids.map(k => k.textContent).join(''); },
    getAttribute: (name) => (name in attrs ? attrs[name] : null),
    matches(selector) { return selector.split(',').some(s => matchesOne(node, s.trim())); },
    getBoundingClientRect: () => node.box,
  };
  return node;
}
// A text node, laid out as the given lines.
const text = (words, ...lines) => ({ nodeType: 3, textContent: words, lines });
function page(body, { width = 1280, height = 900, pageHeight = 4000, scrollY = 0 } = {}) {
  const all = [];
  (function collect(n) { if (n.nodeType === 1) { all.push(n); n.childNodes.forEach(collect); } })(body);
  return {
    innerHeight: height,
    scrollY,
    getComputedStyle: (n) => n.style,
    document: {
      body,
      documentElement: { clientWidth: width, scrollHeight: pageHeight },
      querySelectorAll: (sel) => all.filter(n => n.matches(sel)),
      createRange: () => {
        let lines = [];
        return { selectNodeContents: (t) => { lines = t.lines; }, getClientRects: () => lines };
      },
    },
  };
}
const body = (...kids) => el('body', { box: rect(0, 0, 1280, 4000), style: { backgroundColor: 'rgb(7, 7, 13)' } }, ...kids);
// A centred column of text, right edge at `right`.
const column = (right, top = 1600) => el('p', { box: rect(right - 700, top, 700, 60) }, text('Words', rect(right - 700, top, 690, 24), rect(right - 700, top + 30, 700, 24)));

// ── What counts ────────────────────────────────────────────────────────
test('the content edge is where the text ends, on any page, with no markup', () => {
  assert.equal(pageContentRight(page(body(column(990)))), 990);
  assert.equal(pageContentRight(page(body())), null);
  // A page whose text runs to 1256 at 1280 wide leaves no room; one that ends at 900 keeps the full card.
  const layout = (right) => appCardLayout({ viewportWidth: 1280, contentRight: pageContentRight(page(body(column(right)))) });
  assert.equal(layout(1256), 'none');
  assert.equal(layout(1280 - APP_CARD_RIGHT - APP_CARD_GAP - APP_CARD_WIDTH.compact), 'compact');
  assert.equal(layout(1280 - APP_CARD_RIGHT - APP_CARD_GAP - APP_CARD_WIDTH.full), 'full');
});

test('pictures, controls and framed boxes count; bands, backdrops, glows and fades do not', () => {
  const framed = { borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: 'rgba(255, 255, 255, 0.08)' };
  // A product card's frame reaches past its text.
  assert.equal(pageContentRight(page(body(el('a', { box: rect(900, 1600, 300, 400), style: framed }, column(1180))))), 1200);
  assert.equal(pageContentRight(page(body(el('img', { box: rect(800, 1600, 300, 200) })))), 1100);
  assert.equal(pageContentRight(page(body(el('button', { box: rect(1000, 1600, 150, 40) }, text('Buy', rect(1020, 610, 40, 20)))))), 1150);
  // A full-width section colour or photo is a backdrop.
  const band = el('section', { box: rect(0, 1600, 1280, 500), style: { backgroundColor: 'rgb(11, 11, 18)' } }, column(990));
  assert.equal(pageContentRight(page(body(band))), 990);
  assert.equal(pageContentRight(page(body(el('img', { box: rect(0, 1600, 1280, 500) }), column(990)))), 990);
  assert.ok(isBand(1280 * 0.9, 1280) && !isBand(1280 * 0.9 - 1, 1280));
  // A blurred glow and an edge fade that takes no clicks are decoration.
  const glow = el('div', { box: rect(1000, 1600, 400, 400), style: { backgroundColor: 'rgb(241, 39, 17)', filter: 'blur(120px)' } });
  const fade = el('div', { box: rect(1184, 1600, 96, 300), style: { backgroundImage: 'linear-gradient(red, blue)', pointerEvents: 'none' } });
  assert.equal(pageContentRight(page(body(glow, fade, column(990)))), 990);
});

test('hidden, fixed and aria-hidden parts, the card itself and the blocks it steps aside for do not count', () => {
  const far = (attrs = {}, style = {}) => el('div', { box: rect(900, 1600, 380, 100), attrs, style }, text('Far right', rect(900, 1600, 380, 24)));
  for (const [attrs, style] of [
    [{ 'aria-hidden': 'true' }, {}],
    [{ hidden: '' }, {}],
    [{ 'data-app-card': 'full' }, {}],
    [{}, { position: 'fixed' }],
    [{}, { display: 'none' }],
  ]) {
    assert.equal(pageContentRight(page(body(far(attrs, style), column(990)))), 990, JSON.stringify({ attrs, style }));
  }
  // Invisible text doesn't count, but what its visible children hold does.
  const ghost = el('div', { box: rect(900, 1600, 380, 100), style: { visibility: 'hidden' } }, text('Ghost', rect(900, 1600, 380, 24)), column(1010));
  assert.equal(pageContentRight(page(body(ghost))), 1010);
});

test('what a clipping box cuts off counts only up to its edge, and a moving band not at all', () => {
  // A row of cards that scrolls sideways inside a 1000px-wide box: it counts up to 1140.
  const row = el('div', { box: rect(140, 1600, 1000, 300), style: { overflowX: 'auto' } },
    el('img', { box: rect(140, 1600, 600, 300) }), el('img', { box: rect(760, 1600, 600, 300) }), el('img', { box: rect(1380, 1600, 600, 300) }));
  assert.equal(pageContentRight(page(body(row))), 1140);
  // A marquee: animated, wider than the window, inside a full-width clip.
  const strip = el('div', { box: rect(0, 1600, 1280, 300), style: { overflowX: 'hidden' } },
    el('div', { box: rect(-200, 1600, 4000, 300), style: { animationName: 'tl-marquee' } }, el('img', { box: rect(1100, 1600, 400, 300) })));
  assert.equal(pageContentRight(page(body(strip, column(990)))), 990);
  // The same strip standing still (reduced motion) is content up to the window's edge.
  strip.childNodes[0].style.animationName = 'none';
  assert.equal(pageContentRight(page(body(strip, column(990)))), 1280);
});

// ── When the card can meet it ──────────────────────────────────────────
test('only what the card can pass over while it is up counts', () => {
  const vh = 900, H = 4000;
  const under = (docTop, docBottom, shields) => everUnderCard({ docTop, docBottom, viewportHeight: vh, pageHeight: H, shields });
  // Mid-page: yes.
  assert.equal(under(1500, 1600), true);
  // The top of the page sits above the card, and only scrolls further away from it.
  assert.equal(under(0, 40), false);
  assert.equal(under(0, vh - APP_CARD_BOTTOM - APP_CARD_HEIGHT), false);
  assert.equal(under(0, vh - APP_CARD_BOTTOM - APP_CARD_HEIGHT + 1), true);
  // The page's last stretch: the card has stepped down by then.
  const lastCardBottom = H - APP_CARD_END - APP_CARD_BOTTOM;
  assert.equal(under(lastCardBottom - 1, lastCardBottom + 50), true);
  assert.equal(under(lastCardBottom, lastCardBottom + 50), false);
  // A short page the card never comes up on.
  assert.equal(everUnderCard({ docTop: 300, docBottom: 400, viewportHeight: vh, pageHeight: 1100 }), false);
  // A block the card steps aside for, on screen the whole time the piece could be under the card.
  assert.equal(under(1500, 1600, [[1400, 1700]]), false);
  // ...but not when the block leaves the screen first.
  assert.equal(under(1500, 1600, [[700, 900]]), true);
  assert.equal(APP_CARD_HEIGHT >= 200, true);

  // In a page: related posts just below a post's end block (which has its own code) don't count.
  const endBlock = el('section', { box: rect(280, 3300, 720, 380), attrs: { 'data-app-qr': '' } });
  const related = el('p', { box: rect(140, 3720, 1000, 40) }, text('Related', rect(140, 3720, 1000, 24)));
  assert.equal(pageContentRight(page(body(column(990, 1600), endBlock, related), { pageHeight: 4100 })), 990);
  assert.equal(pageContentRight(page(body(column(990, 1600), related), { pageHeight: 4100 })), 1140);
  // Measured while scrolled 3000px down: places are reckoned from the page's top, the end block's too.
  const scrolled = { pageHeight: 4100, scrollY: 3000 };
  const endBlockNow = el('section', { box: rect(280, 300, 720, 380), attrs: { 'data-app-qr': '' } });
  const relatedNow = el('p', { box: rect(140, 720, 1000, 40) }, text('Related', rect(140, 720, 1000, 24)));
  assert.equal(pageContentRight(page(body(column(990, -1400), endBlockNow, relatedNow), scrolled)), 990);
  assert.equal(pageContentRight(page(body(column(990, -1400), relatedNow), scrolled)), 1140);
});

// ── Wiring ─────────────────────────────────────────────────────────────
test('the card measures every page with the sitewide rule, and its links are unchanged', () => {
  const bar = read('../components/site/AppBar.tsx');
  assert.match(bar, /import \{ APP_CARD_END, pageContentRight \} from '@\/lib\/appCardRoom';/);
  assert.match(bar, /const found = pageContentRight\(window\);/);
  assert.match(bar, /contentRight: contentRight\(\)/);
  // It steps down at the same place lib/appCardRoom.js reckons with.
  assert.match(bar, /document\.documentElement\.scrollHeight - APP_CARD_END;/);
  assert.equal(APP_CARD_END, 280);
  // It measures again when the page changes, not only on resize.
  assert.match(bar, /new MutationObserver\(/);
  assert.match(bar, /new ResizeObserver\(soon\)/);
  // The card's counted links: the same two tags as before.
  assert.equal(bar.match(/data-app-cta=\{cardSrc\}/g).length, 2);
  assert.equal(bar.match(/href=\{webAppUrl\(cardTag\)\}/g).length, 2);
});
