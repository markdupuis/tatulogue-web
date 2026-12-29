// Draws the "NEW PATCH NOTES / UPDATES" image (1080 x 1080) in the browser: a
// darkened portrait with the fixed text, logo and frame on top. The fixed part
// is one picture, public/patch-notes/overlay.png, so only the person changes.
import { coverCrop } from './findMeImage.js';

const SIZE = 1080;
const DARKEN = 0.4;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('A picture could not be loaded.'));
    img.src = src;
  });
}

/** photo is a web address on this site, or an object URL from a chosen file. */
export async function renderPatchNotesImage(photo, position = 0.5) {
  const [person, overlay] = await Promise.all([loadImage(photo), loadImage('/patch-notes/overlay.png')]);
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';

  const c = coverCrop(person.naturalWidth, person.naturalHeight, SIZE, SIZE, position);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(person, c.sx, c.sy, c.sw, c.sh, 0, 0, SIZE, SIZE);
  ctx.fillStyle = `rgba(0, 0, 0, ${DARKEN})`;
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.drawImage(overlay, 0, 0, SIZE, SIZE);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be saved.'))),
      'image/jpeg',
      0.93
    );
  });
}
