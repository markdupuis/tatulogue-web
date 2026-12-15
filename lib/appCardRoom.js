// Where a page's content ends on the right, so the desktop app card
// (components/site/AppBar.tsx) only shows in a free side margin wide enough
// for it, on every page, with no per-page markup.
//
// Plain JavaScript so tests/appCardRoom.test.mjs can run it with Node, on a
// small stand-in for the page.
//
// The card is fixed to the window's bottom-right corner, so as the reader
// scrolls, everything in its column of the page passes under it. What counts
// as content: every line of text, every picture, icon, video, map or form
// control, and every framed box (a background, border or shadow, like a
// product card or a button) narrower than the window. What doesn't: bands and
// backdrops that span the window (a section's colour, a full-width photo),
// blurred glows and fades that take no clicks, moving bands that run past the
// window's edge (the home page's photo strip, the store's slogans), anything
// hidden or marked aria-hidden, fixed parts like the header, the card itself,
// and a block the card already steps aside for (data-app-qr,
// data-app-bar-yield). Nor does what never meets
// the card while it is up: the page's last stretch, where it has stepped
// down, and what is only ever under it while a block it steps aside for is on
// screen (like the home page's own scan card). What a scrolling or clipped
// box cuts off counts only up to its edge.

/** The card steps down once the window's bottom is this close to the page's end (AppBar's nearEnd). */
export const APP_CARD_END = 280;
/** The card's bottom edge sits this far above the window's (bottom-5). */
export const APP_CARD_BOTTOM = 20;
/** The taller card's height (the narrow one, w-[11rem]), rounded up. */
export const APP_CARD_HEIGHT = 200;
/** A box at least this share of the window's width is a band or backdrop, not content. */
export const BAND_SHARE = 0.9;

const SKIP = 'script,style,noscript,template,head,[hidden],[aria-hidden="true"],[data-app-card],[data-app-qr],[data-app-bar-yield]';
const MEDIA = new Set(['img', 'svg', 'video', 'canvas', 'iframe', 'object', 'embed', 'input', 'select', 'textarea', 'button', 'meter', 'progress']);

/** True for a box that spans (nearly) the whole window: a band or backdrop, never what the card must keep clear of. */
export function isBand(width, viewportWidth) {
  return width >= viewportWidth * BAND_SHARE;
}

function painted(style) {
  const visible = c => !!c && c !== 'transparent' && !/rgba?\([^)]*,\s*0(\.0+)?\s*\)$/.test(c);
  if (style.backgroundImage && style.backgroundImage !== 'none') return true;
  if (visible(style.backgroundColor)) return true;
  if (style.boxShadow && style.boxShadow !== 'none') return true;
  for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
    if (parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== 'none' && visible(style[`border${side}Color`])) return true;
  }
  return false;
}

/**
 * Whether something from docTop to docBottom (CSS px from the page's top) is
 * ever under the card while it is up. viewportHeight and pageHeight are the
 * window's and page's; shields are the [top, bottom] spans of blocks the card
 * steps down for while any of them is on screen.
 */
export function everUnderCard({ docTop, docBottom, viewportHeight, pageHeight, shields = [] }) {
  // The scroll positions at which the card's span of the window meets it...
  const from = Math.max(0, docTop - viewportHeight + APP_CARD_BOTTOM);
  // ...and at which the card is still up (AppBar's nearEnd).
  const to = Math.min(
    docBottom - viewportHeight + APP_CARD_BOTTOM + APP_CARD_HEIGHT,
    pageHeight - APP_CARD_END - viewportHeight,
  );
  if (to <= from) return false;
  // A block on screen for that whole stretch keeps the card down.
  return !shields.some(([top, bottom]) => top - viewportHeight < from && bottom > to);
}

/**
 * The right edge, in CSS px from the window's left, of everything on the page
 * that the card could pass over, or null when there is nothing.
 * win is the window (or a stand-in with document, getComputedStyle, scrollY).
 */
export function pageContentRight(win) {
  const doc = win.document;
  const root = doc.documentElement;
  const viewportWidth = root.clientWidth;
  const viewportHeight = win.innerHeight;
  const pageHeight = root.scrollHeight;
  const scrollY = win.scrollY || 0;
  const shields = [];
  for (const block of doc.querySelectorAll('[data-app-qr],[data-app-bar-yield]')) {
    const r = block.getBoundingClientRect();
    if (r.height > 0) shields.push([r.top + scrollY, r.bottom + scrollY]);
  }
  let right = null;

  const take = (rect, clipLeft, clipRight) => {
    if (!(rect.width > 0 && rect.height > 0)) return;
    if (!everUnderCard({ docTop: rect.top + scrollY, docBottom: rect.bottom + scrollY, viewportHeight, pageHeight, shields })) return;
    const r = Math.min(rect.right, clipRight);
    if (r <= Math.max(rect.left, clipLeft)) return; // cut off entirely
    if (right === null || r > right) right = r;
  };

  const walk = (el, clipLeft, clipRight) => {
    if (el.matches(SKIP)) return;
    const style = win.getComputedStyle(el);
    if (style.display === 'none' || style.position === 'fixed') return;
    if (style.display === 'contents') {
      for (const child of el.children) walk(child, clipLeft, clipRight);
      return;
    }
    const rect = el.getBoundingClientRect();
    // A moving band (a marquee: animated, and wider than the box that shows it) runs past by itself.
    if (style.animationName && style.animationName !== 'none' && rect.width > Math.min(clipRight, viewportWidth) - Math.max(clipLeft, 0) + 1) return;
    const tag = el.tagName.toLowerCase();
    const shown = style.visibility !== 'hidden' && style.visibility !== 'collapse';
    const blurred = /blur\(/.test(style.filter || '');
    if (MEDIA.has(tag) || el.getAttribute('role') === 'img') {
      if (shown && !blurred && !isBand(rect.width, viewportWidth)) take(rect, clipLeft, clipRight);
      return; // its insides are part of it
    }
    // A framed box counts; a fade or glow laid over the page (it takes no clicks) doesn't.
    if (shown && !blurred && style.pointerEvents !== 'none' && !isBand(rect.width, viewportWidth) && painted(style)) take(rect, clipLeft, clipRight);
    if (style.overflowX && style.overflowX !== 'visible') {
      clipLeft = Math.max(clipLeft, rect.left);
      clipRight = Math.min(clipRight, rect.right);
      if (clipRight <= clipLeft) return;
    }
    for (const node of el.childNodes) {
      if (node.nodeType === 1) walk(node, clipLeft, clipRight);
      else if (node.nodeType === 3 && shown && !blurred && node.textContent.trim()) {
        const range = doc.createRange();
        range.selectNodeContents(node);
        for (const line of range.getClientRects()) take(line, clipLeft, clipRight);
      }
    }
  };

  if (doc.body) walk(doc.body, -Infinity, Infinity);
  return right;
}
