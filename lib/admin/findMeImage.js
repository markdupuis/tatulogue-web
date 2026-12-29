// Draws the "Find me on TATULOGUE" Instagram image (1080 x 1350) in the browser.
//
// Every fixed part (headline, taglines, frame, dots, footer) is one picture,
// public/find-me/overlay.png, lifted from the images the team made by hand, so
// the text and format are the same on every image. Only four things change per
// artist: the tattoo, the same tattoo blurred behind it, the artist's photo and
// their @ handle.

export const FIND_ME_WIDTH = 1080;
export const FIND_ME_HEIGHT = 1350;

const TATTOO_BOX = { x: 120, y: 476, w: 580, h: 605 };
const PHOTO_BOX = { x: 675, y: 374, w: 285, h: 468 };
const PILL = { centerX: 535, y: 1033, h: 97, minW: 483, maxW: 860, padX: 38 };
const CORNER = 26;
const HANDLE_FONT = 'FindMeInter';
const HANDLE_SIZE = 45;
const BLUR_PX = 14;

/** The handle as it appears on the image: "@NAME" in capitals. */
export function handleText(username) {
  return `@${username.trim().replace(/^@+/, '').toUpperCase()}`;
}

/**
 * The part of a picture that fills a box without stretching. `position` (0 to
 * 1) slides the crop along whichever side is cut off; 0.5 is the middle.
 */
export function coverCrop(imgW, imgH, boxW, boxH, position = 0.5) {
  const scale = Math.max(boxW / imgW, boxH / imgH);
  const sw = boxW / scale;
  const sh = boxH / scale;
  const at = Math.min(1, Math.max(0, position));
  return { sx: (imgW - sw) * at, sy: (imgH - sh) * at, sw, sh };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Needed to export the canvas; the media domain allows it.
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('A picture could not be loaded.'));
    img.src = src;
  });
}

let fontReady = null;
function loadHandleFont() {
  fontReady ??= new FontFace(HANDLE_FONT, 'url(/find-me/inter-bold.woff2)', { weight: '700' })
    .load()
    .then((face) => {
      document.fonts.add(face);
    })
    .catch((err) => {
      fontReady = null;
      throw err;
    });
  return fontReady;
}

function roundedPath(ctx, box, radius) {
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.w, box.h, radius);
}

function drawPicture(ctx, img, box, position) {
  const c = coverCrop(img.naturalWidth, img.naturalHeight, box.w, box.h, position);
  ctx.save();
  roundedPath(ctx, box, CORNER);
  ctx.clip();
  ctx.drawImage(img, c.sx, c.sy, c.sw, c.sh, box.x, box.y, box.w, box.h);
  ctx.restore();
}

// Blurs by shrinking the picture in halves and growing it back in doubles.
// ctx.filter would be shorter, but Safari doesn't have it.
function drawBlurred(ctx, img, position) {
  const small = document.createElement('canvas');
  let w = FIND_ME_WIDTH / 2;
  let h = FIND_ME_HEIGHT / 2;
  small.width = w;
  small.height = h;
  const c = coverCrop(img.naturalWidth, img.naturalHeight, w, h, position);
  const sctx = small.getContext('2d');
  sctx.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, w, h);
  let source = small;
  while (w > FIND_ME_WIDTH / BLUR_PX) {
    const next = document.createElement('canvas');
    next.width = Math.round(w / 2);
    next.height = Math.round(h / 2);
    const nctx = next.getContext('2d');
    nctx.imageSmoothingQuality = 'high';
    nctx.drawImage(source, 0, 0, next.width, next.height);
    source = next;
    w = next.width;
    h = next.height;
  }
  // Back up in steps: one big jump would show square blocks.
  while (w < FIND_ME_WIDTH / 2) {
    const next = document.createElement('canvas');
    next.width = w * 2;
    next.height = h * 2;
    const nctx = next.getContext('2d');
    nctx.imageSmoothingQuality = 'high';
    nctx.drawImage(source, 0, 0, next.width, next.height);
    source = next;
    w = next.width;
    h = next.height;
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, FIND_ME_WIDTH, FIND_ME_HEIGHT);
  // Darkened so the white text reads on any tattoo.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(0, 0, FIND_ME_WIDTH, FIND_ME_HEIGHT);
}

function drawHandle(ctx, username) {
  const text = handleText(username);
  let size = HANDLE_SIZE;
  ctx.font = `700 ${size}px ${HANDLE_FONT}`;
  const room = PILL.maxW - PILL.padX * 2;
  const natural = ctx.measureText(text).width;
  if (natural > room) {
    size = Math.floor((size * room) / natural);
    ctx.font = `700 ${size}px ${HANDLE_FONT}`;
  }
  const w = Math.max(PILL.minW, ctx.measureText(text).width + PILL.padX * 2);
  const box = { x: PILL.centerX - w / 2, y: PILL.y, w, h: PILL.h };
  roundedPath(ctx, box, PILL.h / 2);
  ctx.fillStyle = 'rgba(38, 36, 36, 0.82)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, PILL.centerX, PILL.y + PILL.h / 2 + size * 0.36);
}

/**
 * Draws one image and returns it as a JPEG.
 * tattoo and photo are web addresses (or object URLs from a chosen file).
 */
export async function renderFindMeImage({ username, tattoo, photo, tattooPosition = 0.5, photoPosition = 0.5 }) {
  const [tattooImg, photoImg, overlay] = await Promise.all([
    loadImage(tattoo),
    loadImage(photo),
    loadImage('/find-me/overlay.png?v=3'),
    loadHandleFont(),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = FIND_ME_WIDTH;
  canvas.height = FIND_ME_HEIGHT;
  const ctx = canvas.getContext('2d');

  drawBlurred(ctx, tattooImg, tattooPosition);
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.drawImage(overlay, 0, 0);
  ctx.restore();
  drawPicture(ctx, photoImg, PHOTO_BOX, photoPosition);
  drawPicture(ctx, tattooImg, TATTOO_BOX, tattooPosition);
  drawHandle(ctx, username);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be saved.'))),
      'image/jpeg',
      0.93
    );
  });
}
