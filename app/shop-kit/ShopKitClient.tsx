'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { KIT_ITEMS, kitLink, kitSvg, shopSlug } from '@/lib/shopKit/art.js';
import { jpegToPdf } from '@/lib/shopKit/jpegPdf';

// The shop kit's preview and downloads.
// - With no shop name and the light look, the buttons are plain links to the
//   ready-made files in public/shop-kit/ (vector PDF, 300 dpi PNG).
// - Otherwise the files are made here in the browser from the same artwork
//   (lib/shopKit/art.js): nothing is sent anywhere, the shop name included.
// Every download is reported to Google Analytics as "shop_kit_download".

type Item = 'card' | 'poster';
type Theme = 'light' | 'dark';
type Format = 'pdf' | 'png';
type Fonts = { archivoBlack: string; pirataOne: string; spaceGrotesk500: string; spaceGrotesk700: string };

const ITEMS: Item[] = ['card', 'poster'];

// Pixels per artwork unit (100 units = 1 inch). The poster stays under the
// 16.7 million pixel canvas limit of iPhone Safari: 288 dpi.
const RENDER_SCALE: Record<Item, number> = { card: 3, poster: 2.88 };

const ITEM_COPY: Record<Item, { title: string; detail: string }> = {
  card: {
    title: 'Counter card',
    detail: '4 x 6 in. Prop it by the till, tape it to the station mirror, or slip it in with the aftercare sheet.',
  },
  poster: {
    title: 'Poster',
    detail: '11 x 17 in (tabloid). For the waiting area, the window or the wall by the flash.',
  },
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function track(event: string, params: Record<string, unknown>) {
  try {
    window.gtag?.('event', event, params);
  } catch {
    // Tracking must never break a download.
  }
}

async function toDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function loadAssets(): Promise<{ fonts: Fonts; qrLogoHref: string }> {
  const [archivoBlack, pirataOne, spaceGrotesk500, spaceGrotesk700, qrLogoHref] = await Promise.all([
    toDataUrl('/shop-kit/fonts/ArchivoBlack.woff'),
    toDataUrl('/shop-kit/fonts/PirataOne-Regular.ttf'),
    toDataUrl('/shop-kit/fonts/SpaceGrotesk-500.woff'),
    toDataUrl('/shop-kit/fonts/SpaceGrotesk-700.woff'),
    toDataUrl('/images/qr-logo.png'),
  ]);
  return { fonts: { archivoBlack, pirataOne, spaceGrotesk500, spaceGrotesk700 }, qrLogoHref };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('artwork did not load'));
    img.src = src;
  });
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function renderCanvas(svg: string, item: Item): Promise<HTMLCanvasElement> {
  const spec = KIT_ITEMS[item];
  const scale = RENDER_SCALE[item];
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = await loadImage(url);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(spec.width * scale);
    canvas.height = Math.round(spec.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    // Safari can draw an SVG image before its embedded fonts are ready, so
    // draw, give the fonts a moment, and draw again.
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    await wait(120);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('export failed'))), type, quality),
  );
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function makeFile(svg: string, item: Item, format: Format): Promise<Blob> {
  const canvas = await renderCanvas(svg, item);
  if (format === 'png') return canvasBlob(canvas, 'image/png');
  const jpeg = new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', 0.95)).arrayBuffer());
  const spec = KIT_ITEMS[item];
  return jpegToPdf(jpeg, canvas.width, canvas.height, (spec.width / 100) * 72, (spec.height / 100) * 72);
}

export default function ShopKitClient() {
  const [shopName, setShopName] = useState('');
  const [theme, setTheme] = useState<Theme>('light');
  const [assets, setAssets] = useState<{ fonts: Fonts; qrLogoHref: string } | null>(null);
  const [assetError, setAssetError] = useState(false);
  const [previews, setPreviews] = useState<Partial<Record<Item, string>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const previewUrls = useRef<string[]>([]);

  const name = shopName.trim().replace(/\s+/g, ' ');
  const personalized = name.length > 0;
  const readyMade = !personalized && theme === 'light';

  useEffect(() => {
    loadAssets().then(setAssets, () => setAssetError(true));
  }, []);

  const svgs = useMemo(() => {
    if (!assets) return null;
    const out = {} as Record<Item, string>;
    for (const item of ITEMS) out[item] = kitSvg({ item, theme, shopName: name, ...assets });
    return out;
  }, [assets, theme, name]);

  // Previews are the same SVG the downloads are made from, shown as images.
  useEffect(() => {
    if (!svgs) return;
    const t = setTimeout(() => {
      const next: Partial<Record<Item, string>> = {};
      for (const item of ITEMS) next[item] = URL.createObjectURL(new Blob([svgs[item]], { type: 'image/svg+xml' }));
      previewUrls.current.forEach((u) => URL.revokeObjectURL(u));
      previewUrls.current = Object.values(next) as string[];
      setPreviews(next);
    }, 120);
    return () => clearTimeout(t);
  }, [svgs]);

  useEffect(() => () => previewUrls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  function report(item: Item, format: Format) {
    track('shop_kit_download', {
      kit_item: item,
      file_format: format,
      kit_theme: theme,
      personalized,
    });
  }

  async function download(item: Item, format: Format) {
    if (!svgs) return;
    const key = `${item}-${format}`;
    setBusy(key);
    setError(null);
    try {
      const blob = await makeFile(svgs[item], item, format);
      const parts = [KIT_ITEMS[item].file, theme === 'dark' ? 'dark' : '', shopSlug(name)].filter(Boolean);
      saveBlob(blob, `${parts.join('-')}.${format}`);
      report(item, format);
    } catch {
      setError('That download did not work in this browser. Try another browser, or use the ready-made files without a shop name.');
    } finally {
      setBusy(null);
    }
  }

  const btn =
    'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-[filter,background-color,border-color] disabled:opacity-50';
  const primary = `${btn} tl-btn-energy text-white`;
  const secondary = `${btn} border border-white/20 text-white hover:border-white/45 hover:bg-white/[0.06]`;

  return (
    <div>
      {/* ── Options ── */}
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-8 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <label className="block">
          <span className="block text-sm font-semibold mb-2">Your shop name <span className="font-normal text-white/50">(optional)</span></span>
          <input
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            maxLength={40}
            placeholder="e.g. Your Shop Tattoo Co."
            autoComplete="organization"
            className="w-full rounded-xl border border-white/15 bg-[#07070d] px-4 py-3 text-base text-white placeholder:text-white/30 focus:border-[#F5AF19] focus:outline-none"
          />
          <span className="block mt-2 text-xs text-white/45 leading-relaxed">
            Prints &ldquo;From the counter at&nbsp;&hellip;&rdquo; on the bottom line and gives your code its own tag.
            Your files are made right here in your browser; this page sends the name nowhere.
          </span>
        </label>
        <fieldset>
          <legend className="text-sm font-semibold mb-2">Look</legend>
          <div className="inline-flex rounded-full border border-white/15 p-1">
            {(['light', 'dark'] as Theme[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  theme === t ? 'bg-white text-[#07070d]' : 'text-white/70 hover:text-white'
                }`}
              >
                {t === 'light' ? 'Light (saves ink)' : 'Dark'}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-[#F5AF19]">
          {error}
        </p>
      )}
      {assetError && !readyMade && (
        <p role="alert" className="mt-4 text-sm text-[#F5AF19]">
          The designer could not load. The ready-made files below still work: clear the shop name and pick Light.
        </p>
      )}

      {/* ── The two pieces ── */}
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {ITEMS.map((item) => {
          const spec = KIT_ITEMS[item];
          return (
            <section key={item} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-8 flex flex-col">
              {/* Same height for both pieces, so the two columns line up. */}
              <div className="flex h-[380px] sm:h-[460px] items-center justify-center">
              <div
                className="h-full rounded-md overflow-hidden shadow-[0_20px_60px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10 bg-[#F2EBDD]"
                style={{ aspectRatio: `${spec.width} / ${spec.height}` }}
              >
                {previews[item] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={previews[item]} alt={`Preview of the ${ITEM_COPY[item].title.toLowerCase()}`} className="w-full h-full" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/shop-kit/${spec.file}.png`} alt={`Preview of the ${ITEM_COPY[item].title.toLowerCase()}`} className="w-full h-full" />
                )}
              </div>
              </div>
              <h3 className="mt-6 font-display text-2xl font-extrabold tracking-tight">{ITEM_COPY[item].title}</h3>
              <p className="mt-2 text-sm text-white/60 leading-relaxed flex-1">{ITEM_COPY[item].detail}</p>
              <p className="mt-3 text-xs text-white/40 break-all">Code opens {kitLink(item, name).replace('https://', '')}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {readyMade ? (
                  <>
                    <a href={`/shop-kit/${spec.file}.pdf`} download onClick={() => report(item, 'pdf')} className={primary}>
                      Download PDF
                    </a>
                    <a href={`/shop-kit/${spec.file}.png`} download onClick={() => report(item, 'png')} className={secondary}>
                      PNG
                    </a>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => download(item, 'pdf')}
                      disabled={!svgs || busy !== null}
                      className={primary}
                    >
                      {busy === `${item}-pdf` ? 'Making your PDF…' : 'Download PDF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => download(item, 'png')}
                      disabled={!svgs || busy !== null}
                      className={secondary}
                    >
                      {busy === `${item}-png` ? 'Making your PNG…' : 'PNG'}
                    </button>
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
