// Server components only (build time): the QR encoder must stay out of the
// browser bundle. Client components get the finished markup as a prop.
// The builder itself lives in src/qr-svg.js so the Cloudflare Worker can use it too.
import { qrSvg as build } from '../src/qr-svg.js';

export function qrSvg(link: string, label?: string): string {
  return build(link, label);
}
