import type { ReactNode } from 'react';
import { appStoreUrl, playStoreUrl, smartLinkUrl, webAppUrl, type CtaTag } from '@/lib/appLinks';
import { qrSvg } from '@/lib/qrSvg';

// End-of-page "get the app" block for blog posts, changelog notes and artist
// pages. Server-rendered, no client JavaScript:
// - phones see the two store buttons first, and a "join on the web" link;
// - desktops also get a QR code (the /app smart link) to scan with a phone,
//   and "Join free on the web" as the main button.
// Every link carries data-app-cta so AppBar reports the click to Analytics,
// and a tag so the store and the web app visit can be traced to this page:
// UTM tags on Google Play and the web app (lib/appLinks.ts), and the page's
// src on the App Store badge, which goes through the /app smart link
// (lib/appStoreLink.js).

export function AppleIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 384 512" className={`${className} fill-current`} aria-hidden="true">
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}

export function AndroidIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 576 512" className={`${className} fill-current`} aria-hidden="true">
      <path d="M420.55,301.93a24,24,0,1,1,24-24,24,24,0,0,1-24,24m-265.1,0a24,24,0,1,1,24-24,24,24,0,0,1-24,24m270.7-144.13,47.94-83a10,10,0,1,0-17.27-10h0l-48.54,84.07a301.25,301.25,0,0,0-246.56,0L113.18,64.8a10,10,0,1,0-17.27,10h0l47.94,83C64.53,202.22,8.24,285.55,0,384H576c-8.24-98.45-64.54-181.78-149.85-226.2" />
    </svg>
  );
}

/** The block's fixed words; Spanish posts pass their own (PostPage). */
export interface AppCtaLabels {
  downloadOn: string;
  getItOn: string;
  orWeb: string;
  scan: string;
}

const EN_LABELS: AppCtaLabels = {
  downloadOn: 'Download on the',
  getItOn: 'Get it on',
  orWeb: 'Or join on the web',
  scan: 'Scan with your phone',
};

const ENERGY_GRADIENT = 'linear-gradient(135deg, #F12711, #F5AF19)';

export default function AppCta({
  tag,
  src,
  placement,
  heading,
  body,
  webHref,
  webLabel = 'Join free on the web',
  qrSrc,
  appStoreCountry,
  labels = EN_LABELS,
}: {
  tag: CtaTag;
  /** The page's /app src tag for the App Store badge, e.g. "style_blackwork". */
  src: string;
  /** Reported to Analytics as cta_placement, e.g. "post_end". */
  placement: string;
  heading: ReactNode;
  body: string;
  /** Override for the web app link (artist pages keep their own campaign tags). */
  webHref?: string;
  webLabel?: string;
  /** src tag for the QR code's /app smart link; defaults to tag.medium. */
  qrSrc?: string;
  /** Two-letter App Store country for the badge, e.g. "mx" (lib/appStoreLink.js). */
  appStoreCountry?: string;
  labels?: AppCtaLabels;
}) {
  const web = webHref ?? webAppUrl(tag, src);
  // Kept short so the code stays coarse and easy to scan; per-page detail is in the click events.
  const qr = qrSvg(smartLinkUrl(qrSrc ?? tag.medium));
  const storeBtn =
    'inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition-colors hover:border-white/35 hover:bg-white/[0.08]';

  return (
    <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
      <div>
        <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight mb-3">{heading}</h2>
        <p className="text-zinc-400 mb-6 leading-relaxed max-w-md">{body}</p>
        <div className="flex flex-wrap items-center gap-3">
          <a href={appStoreUrl(src, appStoreCountry)} data-app-cta={placement} target="_blank" rel="noopener" className={storeBtn}>
            <AppleIcon />
            <span className="text-left leading-tight">
              <span className="block text-[10px] font-medium uppercase tracking-wider text-white/55">{labels.downloadOn}</span>
              App Store
            </span>
          </a>
          <a href={playStoreUrl(tag)} data-app-cta={placement} target="_blank" rel="noopener" className={storeBtn}>
            <AndroidIcon />
            <span className="text-left leading-tight">
              <span className="block text-[10px] font-medium uppercase tracking-wider text-white/55">{labels.getItOn}</span>
              Google Play
            </span>
          </a>
          <a
            href={web}
            data-app-cta={placement}
            target="_blank"
            rel="noopener"
            className="hidden md:inline-flex px-6 py-3.5 rounded-full font-semibold text-sm text-white transition-[filter] hover:brightness-110"
            style={{ background: ENERGY_GRADIENT, boxShadow: '0 0 40px -8px rgba(241,39,17,0.8)' }}
          >
            {webLabel} &rarr;
          </a>
        </div>
        <a
          href={web}
          data-app-cta={placement}
          target="_blank"
          rel="noopener"
          className="md:hidden inline-block mt-4 text-sm font-semibold text-[#F5AF19]"
        >
          {labels.orWeb} &rarr;
        </a>
      </div>
      <div data-app-qr="" className="hidden md:flex flex-col items-center gap-2.5">
        <div
          className="h-[150px] w-[150px] overflow-hidden rounded-2xl bg-white p-1 shadow-[0_0_50px_-12px_rgba(245,175,25,0.45)]"
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <p className="text-xs text-white/50">{labels.scan}</p>
      </div>
    </div>
  );
}
