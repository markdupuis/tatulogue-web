'use client';

import React, { useEffect, useMemo, useState } from 'react';

import { CartProvider, MAX_ITEM_QTY, useCart, type CartItem, type SyncVariantRef } from '@/lib/store/cart';
import { startCheckout } from '@/lib/store/checkout';
import { appStoreUrl, playStoreUrl, webAppUrl, type CtaTag } from '@/lib/appLinks';

export interface ProductVariant {
  sync_variant_id: SyncVariantRef;
  name: string;
  size: string;
  color: string;
  price_cents: number;
  image: string;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  description: string;
  seo_title?: string | null;
  thumbnail: string;
  variants: ProductVariant[];
  // Display-only copy from content/store/copy.json (merged in page.tsx).
  tagline?: string;
  details?: string[];
  detail_image?: string;
  // Names the detail_image view, e.g. "Back" for a back print. When set, the
  // view buttons get visible captions; when unset the image is the chest
  // mark and the buttons look as they always have.
  detail_label?: string;
  // Printful's own picture of the shirt seen from behind (a back-print tee).
  // When set, the product view gets a Back view of the real shirt, and the
  // flat back print stays as a close-up, labelled Print.
  back_image?: string;
}

const GRAD_BLUE = 'linear-gradient(135deg, #2B5876, #000000)';
// Lighter studio backdrop so black garments read clearly on the dark page.
const GARMENT_BACKDROP = 'radial-gradient(circle at 50% 38%, #4a4a57 0%, #2a2a34 48%, #17171f 100%)';
const ZIP_PATTERN = /^\d{5}(-\d{4})?$/;
const SHIPPING_STORAGE_KEY = 'tatu_ship_v1';

// Lifestyle photography, all self-hosted in /public/images.
const HERO_CHAIR = {
  src: '/images/cover-what-is-tatulogue.jpg',
  alt: 'Gloved tattoo artist working on a black and grey forearm sleeve',
};
const HERO_STREET = {
  src: '/images/bg-enthusiasts.jpg',
  alt: 'Tattooed woman in a black top dancing on a wooden deck outdoors',
};

const BRAND_VALUES = [
  'No AI content',
  'Protect the art, protect the artist',
  'People Over Profit',
  '50% of all profits back to the tattoo community',
  'Made for tattooers and tattoo culture',
];

const US_STATES: { code: string; label: string }[] = [
  { code: 'AL', label: 'Alabama' },
  { code: 'AK', label: 'Alaska' },
  { code: 'AZ', label: 'Arizona' },
  { code: 'AR', label: 'Arkansas' },
  { code: 'CA', label: 'California' },
  { code: 'CO', label: 'Colorado' },
  { code: 'CT', label: 'Connecticut' },
  { code: 'DE', label: 'Delaware' },
  { code: 'DC', label: 'District of Columbia' },
  { code: 'FL', label: 'Florida' },
  { code: 'GA', label: 'Georgia' },
  { code: 'HI', label: 'Hawaii' },
  { code: 'ID', label: 'Idaho' },
  { code: 'IL', label: 'Illinois' },
  { code: 'IN', label: 'Indiana' },
  { code: 'IA', label: 'Iowa' },
  { code: 'KS', label: 'Kansas' },
  { code: 'KY', label: 'Kentucky' },
  { code: 'LA', label: 'Louisiana' },
  { code: 'ME', label: 'Maine' },
  { code: 'MD', label: 'Maryland' },
  { code: 'MA', label: 'Massachusetts' },
  { code: 'MI', label: 'Michigan' },
  { code: 'MN', label: 'Minnesota' },
  { code: 'MS', label: 'Mississippi' },
  { code: 'MO', label: 'Missouri' },
  { code: 'MT', label: 'Montana' },
  { code: 'NE', label: 'Nebraska' },
  { code: 'NV', label: 'Nevada' },
  { code: 'NH', label: 'New Hampshire' },
  { code: 'NJ', label: 'New Jersey' },
  { code: 'NM', label: 'New Mexico' },
  { code: 'NY', label: 'New York' },
  { code: 'NC', label: 'North Carolina' },
  { code: 'ND', label: 'North Dakota' },
  { code: 'OH', label: 'Ohio' },
  { code: 'OK', label: 'Oklahoma' },
  { code: 'OR', label: 'Oregon' },
  { code: 'PA', label: 'Pennsylvania' },
  { code: 'RI', label: 'Rhode Island' },
  { code: 'SC', label: 'South Carolina' },
  { code: 'SD', label: 'South Dakota' },
  { code: 'TN', label: 'Tennessee' },
  { code: 'TX', label: 'Texas' },
  { code: 'UT', label: 'Utah' },
  { code: 'VT', label: 'Vermont' },
  { code: 'VA', label: 'Virginia' },
  { code: 'WA', label: 'Washington' },
  { code: 'WV', label: 'West Virginia' },
  { code: 'WI', label: 'Wisconsin' },
  { code: 'WY', label: 'Wyoming' },
];

function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatShortPrice(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : formatPrice(cents);
}

function minPriceCents(product: Product): number {
  return Math.min(...product.variants.map((v) => v.price_cents));
}

// The cheapest variant across the whole store, from the synced Printful
// prices, so "From $X" in the hero can't drift from what's for sale.
function storeMinPriceCents(products: Product[]): number {
  return Math.min(...products.filter((p) => p.variants.length > 0).map(minPriceCents));
}

function uniqueInOrder(values: string[]): string[] {
  return values.filter((v, i) => v && values.indexOf(v) === i);
}

function productSizes(product: Product): string[] {
  return uniqueInOrder(product.variants.map((v) => v.size));
}

function sizeRange(product: Product): string {
  const sizes = productSizes(product);
  if (sizes.length === 0) return '';
  if (sizes.length === 1) return sizes[0];
  return `${sizes[0]}–${sizes[sizes.length - 1]}`;
}

function garmentImage(product: Product): string {
  return product.variants[0]?.image || product.thumbnail;
}

function cartImage(product: Product, variant: ProductVariant | undefined): string {
  if (product.detail_label && product.detail_image) return product.detail_image;
  return variant?.image || product.thumbnail;
}

// ── Analytics (GA4 via the gtag snippet in app/layout.tsx) ──────────────
// Never let tracking break the page: gtag may be blocked or missing.

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function track(event: string, params: Record<string, unknown>) {
  try {
    window.gtag?.('event', event, params);
  } catch {
    // ignore
  }
}

// App links come from lib/appLinks.ts, like every other "get the app" button on
// the site: the same App Store, Google Play and web app addresses, with utm tags
// (medium "store") so Google Play and the web app can tell an install started
// here. Each link also carries data-app-cta, so AppBar reports the click as the
// site-wide event app_cta_click. The store's own get_app_click event stays too:
// it carries the platform and sits beside view_item, add_to_cart and
// begin_checkout in the store's own reports.
type StoreAppPlacement = 'store_app_block' | 'coming_soon';

function storeAppTag(placement: StoreAppPlacement): CtaTag {
  return { medium: 'store', campaign: placement, content: 'store' };
}

function trackAppClick(platform: 'ios' | 'android' | 'web', placement: StoreAppPlacement) {
  track('get_app_click', { platform, placement, page: 'store' });
}

// ── Icons ───────────────────────────────────────────────────────────────

function AppleIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 384 512" className={`${className} fill-current`} aria-hidden="true">
      <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
    </svg>
  );
}

function AndroidIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 576 512" className={`${className} fill-current`} aria-hidden="true">
      <path d="M420.55,301.93a24,24,0,1,1,24-24,24,24,0,0,1-24,24m-265.1,0a24,24,0,1,1,24-24,24,24,0,0,1-24,24m270.7-144.13,47.94-83a10,10,0,1,0-17.27-10h0l-48.54,84.07a301.25,301.25,0,0,0-246.56,0L113.18,64.8a10,10,0,1,0-17.27,10h0l47.94,83C64.53,202.22,8.24,285.55,0,384H576c-8.24-98.45-64.54-181.78-149.85-226.2" />
    </svg>
  );
}

// The blackletter T from public/images/logo-mark.svg, recoloured with currentColor.
function TMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 33 32" className={`${className} fill-current`} aria-hidden="true">
      <path d="M13.526 8.707v7.154l-2.718 2.94h2.718v5.767S9.089 27.23 10.642 32c0 0 .943-3.993 5.213-4.437V8.707h-2.33Zm4.16 16.195v-6.1l2.662-2.94h-2.662V8.765h-1.054v20.409c5.878-1.83 5.157-6.988 5.157-6.988-1.719 3.106-4.103 2.717-4.103 2.717Z" />
      <path d="M24.285 5.435C26.836 3.438 26.67 0 26.67 0c-1.11 3.272-4.437 3.938-6.378 3.993h-10.26c-1.664 0-3.328.666-4.492 1.886-1.442 1.553-2.33 4.215.388 8.43 0 0-.666-3.994 1.996-5.713.666-.443 1.442-.61 2.219-.61H27.39l-3.106-2.551Z" />
    </svg>
  );
}

function LineIcon({ name }: { name: 'print' | 'truck' | 'lock' | 'heart' }) {
  const paths: Record<typeof name, React.ReactNode> = {
    print: (
      <>
        <path d="M6 9V3h12v6" />
        <rect x="3" y="9" width="18" height="8" rx="2" />
        <path d="M7 14h10v7H7z" />
      </>
    ),
    truck: (
      <>
        <path d="M2 6h12v10H2z" />
        <path d="M14 10h4l3 3v3h-7" />
        <circle cx="6" cy="18" r="2" />
        <circle cx="17" cy="18" r="2" />
      </>
    ),
    lock: (
      <>
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    heart: <path d="M12 20s-7-4.4-9.2-8.6C1.2 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.4 3.7 3.8 6.9C19 15.6 12 20 12 20z" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-5 h-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

// ── Page chrome (Style A — matches app/page.tsx) ───────────────────────

function BrandStyles() {
  return (
    <>
      <link
        href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,300;0,600;0,800;0,900;1,800&family=Space+Grotesk:wght@300;400;500;700&display=swap"
        rel="stylesheet"
      />
      <style
        // Set as raw HTML: as a text child, React escapes the quotes on the server
        // and the page fails hydration (React error #425) and re-renders from scratch.
        dangerouslySetInnerHTML={{
          __html: `
        .font-display { font-family: 'Archivo', system-ui, sans-serif; }
        .font-body { font-family: 'Space Grotesk', system-ui, sans-serif; }
        .tl-surface { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); }
        .tl-text-grad-blue { color: #fff; }
        .tl-text-grad-energy {
          background: linear-gradient(135deg, #F48D17, #F12711);
          -webkit-background-clip: text; background-clip: text; color: transparent;
        }
        .tl-grain::after {
          content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .5;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.32'/%3E%3C/svg%3E");
          mix-blend-mode: overlay;
        }
        .tl-photo { filter: grayscale(1) contrast(1.12) brightness(.92); }
        .tl-card { transition: transform .4s cubic-bezier(.2,.8,.2,1), border-color .4s; }
        .tl-card:hover { transform: translateY(-6px); border-color: rgba(255,255,255,0.35); }
        .tl-card-img { transition: transform .7s cubic-bezier(.2,.8,.2,1); }
        .tl-card:hover .tl-card-img { transform: scale(1.05); }
        .tl-btn-energy { background: linear-gradient(135deg, #F48D17, #F12711); color: #000; transition: filter .35s ease; }
        .tl-btn-energy:hover { filter: brightness(1.08) saturate(1.1); }
        .tl-btn-blue { background: linear-gradient(135deg, #2B5876, #000000); transition: filter .35s ease; }
        .tl-btn-blue:hover { filter: brightness(1.12); }
        @keyframes tl-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .tl-marquee { animation: tl-marquee 40s linear infinite; }
        ::selection { background: #fff; color: #000; }
        a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
        @keyframes tl-spin { to { transform: rotate(360deg); } }
        .tl-spinner {
          width: 1rem; height: 1rem; border-radius: 9999px;
          border: 2px solid rgba(255,255,255,0.35); border-top-color: #fff;
          animation: tl-spin .7s linear infinite;
        }
        .tl-faq summary { list-style: none; }
        .tl-faq summary::-webkit-details-marker { display: none; }
        .tl-faq[open] .tl-faq-plus { transform: rotate(45deg); }
        @media (prefers-reduced-motion: reduce) {
          .tl-card, .tl-card-img { transition: none; }
          .tl-marquee { animation: none; }
        }
      `,
        }}
      />
    </>
  );
}

function StoreNav({ onOpenCart }: { onOpenCart: () => void }) {
  const { count } = useCart();
  return (
    <header className="fixed top-0 inset-x-0 z-50">
      <div className="backdrop-blur-xl bg-[#07070d]/60 border-b border-white/[0.08]">
        <nav className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <a href="/" className="font-display font-black tracking-[-0.04em] text-xl sm:text-2xl text-white">TATULOGUE</a>
          <div className="hidden md:flex items-center gap-9 text-sm text-white/60">
            <a href="/blog" className="hover:text-white transition-colors">Articles</a>
            <a href="/investors" className="hover:text-white transition-colors">Investors</a>
            <a href="/store" className="text-white transition-colors">Store</a>
            <a href="/about" className="hover:text-white transition-colors">About</a>
            <a href="/contact" className="hover:text-white transition-colors">Contact</a>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="#get-the-app"
              className="hidden sm:inline-flex items-center rounded-full px-5 py-2.5 text-sm font-medium text-white/80 hover:text-white border border-white/10 hover:border-white/30 transition-colors min-h-[44px]"
            >
              Get the App
            </a>
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open cart, ${count} item${count === 1 ? '' : 's'}`}
              className="relative flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] hover:border-white hover:text-white px-5 py-2.5 text-sm font-medium transition-colors min-h-[44px]"
            >
              Cart
              {count > 0 && (
                <span className="tl-btn-energy absolute -top-2 -right-2 min-w-[1.35rem] h-[1.35rem] px-1 rounded-full text-[11px] font-bold text-black flex items-center justify-center">
                  {count}
                </span>
              )}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}

function StoreFooter() {
  return (
    <footer className="border-t border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <a href="/" className="font-display font-black tracking-[-0.04em] text-2xl text-white">TATULOGUE</a>
          <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/50">
            <a href="/blog" className="hover:text-white transition-colors">Articles</a>
            <a href="/investors" className="hover:text-white transition-colors">Investors</a>
            <a href="/store" className="hover:text-white transition-colors">Store</a>
            <a href="/about" className="hover:text-white transition-colors">About</a>
            <a href="/contact" className="hover:text-white transition-colors">Contact</a>
            <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
            <a href="/terms" className="hover:text-white transition-colors">Terms</a>
          </nav>
        </div>
        <p className="mt-10 text-xs text-white/30">© 2026 Tatulogue. Tattoo culture, education, and the artists shaping it.</p>
      </div>
    </footer>
  );
}

// ── Empty-catalog hero ─────────────────────────────────────────────────

function ComingSoonHero() {
  return (
    <section data-app-bar-yield className="relative min-h-[70svh] flex items-center overflow-hidden tl-grain">
      <div
        className="absolute -bottom-20 -left-20 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(43,88,118,0.45), transparent 70%)' }}
        aria-hidden
      />
      <div
        className="absolute top-10 right-0 w-[26rem] h-[26rem] rounded-full blur-[150px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.18), transparent 70%)' }}
        aria-hidden
      />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-28 w-full">
        <p className="tl-text-grad-blue text-xs sm:text-sm tracking-[0.35em] font-medium mb-6">STORE</p>
        <h1 className="font-display font-black leading-[0.92] tracking-[-0.035em] text-5xl sm:text-7xl max-w-4xl">
          Merch drop coming soon.
        </h1>
        <p className="mt-7 max-w-xl text-base sm:text-lg text-white/60 leading-relaxed">
          Tees, hoodies, and hats made for the chair and the street. The first run is in the works.
          Get the app and you&apos;ll hear about it first.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-4">
          <a
            href={appStoreUrl('store_coming_soon')}
            data-app-cta="store_coming_soon"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackAppClick('ios', 'coming_soon')}
            className="tl-btn-energy rounded-full px-7 py-3.5 font-semibold text-black shadow-[0_0_40px_-10px_rgba(244,141,23,0.8)]"
          >
            App Store
          </a>
          <a
            href={playStoreUrl('store_coming_soon')}
            data-app-cta="store_coming_soon"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackAppClick('android', 'coming_soon')}
            className="tl-btn-energy rounded-full px-7 py-3.5 font-semibold text-black shadow-[0_0_40px_-10px_rgba(244,141,23,0.8)]"
          >
            Google Play
          </a>
          <a
            href="/blog"
            className="rounded-full border border-white/20 hover:border-white hover:text-white hover:bg-white/5 px-7 py-3.5 font-medium transition-colors"
          >
            Read the articles
          </a>
        </div>
      </div>
    </section>
  );
}

// ── Hero ───────────────────────────────────────────────────────────────

function StoreHero({
  featured,
  products,
  onSelect,
}: {
  featured: Product;
  products: Product[];
  onSelect: (p: Product) => void;
}) {
  // The featured card shows its own price; the line under the buttons speaks
  // for the whole store, so it uses the store's lowest price.
  const lowest = formatShortPrice(minPriceCents(featured));
  const storeLowestCents = storeMinPriceCents(products);
  const storeLowest = Number.isFinite(storeLowestCents) ? formatShortPrice(storeLowestCents) : lowest;
  return (
    <section className="relative overflow-hidden tl-grain">
      {/* Phone: the photo sits behind the headline. */}
      <div className="md:hidden absolute inset-0" aria-hidden>
        <img
          src={HERO_CHAIR.src}
          alt=""
          className="tl-photo absolute inset-0 w-full h-full object-cover object-[50%_35%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07070d] via-[#07070d]/80 to-[#07070d]/20" />
      </div>
      <div
        className="absolute -bottom-24 -left-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(43,88,118,0.45), transparent 70%)' }}
        aria-hidden
      />
      <div
        className="absolute top-0 right-0 w-[30rem] h-[30rem] rounded-full blur-[150px] pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.2), transparent 70%)' }}
        aria-hidden
      />

      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-24 sm:pt-32 pb-12 md:pb-24 grid md:grid-cols-12 gap-12 items-center min-h-[80svh] md:min-h-0">
        <div className="md:col-span-6 self-end md:self-center">
          <p className="text-xs sm:text-sm tracking-[0.35em] font-medium mb-6 text-white/70">
            THE TATULOGUE STORE
          </p>
          <h1 className="font-display font-black leading-[0.9] tracking-[-0.04em] text-[3.25rem] sm:text-7xl lg:text-[5.5rem]">
            Made for the chair and <span className="tl-text-grad-energy">the street.</span>
          </h1>
          <p className="mt-7 max-w-md text-base sm:text-lg text-white/70 leading-relaxed">
            Heavyweight tees and shop-day hoodies with the blackletter T. Printed when you order,
            shipped anywhere in the US.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
            <a
              href="#shop"
              className="group tl-btn-energy rounded-full px-7 py-3.5 font-semibold text-black shadow-[0_0_40px_-10px_rgba(244,141,23,0.8)]"
            >
              Shop the collection{' '}
              <span className="inline-block group-hover:translate-y-0.5 transition-transform" aria-hidden>
                &darr;
              </span>
            </a>
            <a
              href="#get-the-app"
              className="rounded-full border border-white/25 hover:border-white hover:text-white bg-[#07070d]/30 hover:bg-white/5 px-7 py-3.5 font-medium transition-colors"
            >
              Get the free app
            </a>
          </div>
          <p className="mt-8 text-xs tracking-[0.2em] text-white/45">
            FROM {storeLowest} · UNISEX {sizeRange(featured) || 'SIZES'} · SECURE CHECKOUT
          </p>
        </div>

        {/* Desktop: an editorial collage — the chair, the street, the hoodie. */}
        <div className="hidden md:block md:col-span-6 relative h-[620px] lg:h-[660px]">
          <figure className="absolute right-0 top-0 w-[74%] h-[86%] rounded-3xl overflow-hidden border border-white/10">
            <img src={HERO_CHAIR.src} alt={HERO_CHAIR.alt} className="tl-photo w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07070d]/70 via-transparent to-transparent" />
            <figcaption className="absolute top-5 left-5 rounded-full bg-[#07070d]/70 backdrop-blur px-3 py-1.5 text-[11px] tracking-[0.35em] text-white/85">THE CHAIR</figcaption>
          </figure>
          <figure className="absolute left-0 bottom-0 w-[50%] aspect-[4/3] rounded-2xl overflow-hidden border-4 border-[#07070d] shadow-2xl">
            <img src={HERO_STREET.src} alt={HERO_STREET.alt} className="tl-photo w-full h-full object-cover object-[58%_40%]" />
            <figcaption className="absolute top-4 left-4 rounded-full bg-[#07070d]/70 backdrop-blur px-3 py-1.5 text-[11px] tracking-[0.35em] text-white/85">THE STREET</figcaption>
          </figure>
          <button
            type="button"
            onClick={() => onSelect(featured)}
            className="group absolute right-5 bottom-[18%] w-64 flex items-center gap-3 rounded-2xl p-3 pr-4 text-left bg-[#0c0c14]/85 backdrop-blur-md border border-white/10 hover:border-white/60 shadow-2xl transition-colors"
          >
            <span className="w-16 h-16 rounded-xl overflow-hidden shrink-0" style={{ background: GARMENT_BACKDROP }}>
              <img src={garmentImage(featured)} alt="" className="w-full h-full object-contain p-1" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold truncate">{featured.name}</span>
              <span className="block text-xs text-white/50 mt-0.5">
                from {lowest} · <span className="tl-text-warm group-hover:underline">Shop</span>
              </span>
            </span>
          </button>
          <p
            className="absolute -right-1 top-1/2 -translate-y-1/2 translate-x-full pl-3 text-[10px] tracking-[0.45em] text-white/25 [writing-mode:vertical-rl] hidden xl:block"
            aria-hidden
          >
            PEOPLE OVER PROFIT
          </p>
        </div>
      </div>
    </section>
  );
}

function ValuesTicker() {
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {BRAND_VALUES.map((value) => (
        <li key={value} className="flex items-center gap-6 pr-6 whitespace-nowrap">
          <span className="font-display font-extrabold uppercase tracking-[-0.01em] text-lg sm:text-2xl">{value}</span>
          <TMark className="w-5 h-5 text-white" />
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label="What Tatulogue stands for" className="border-y border-white/[0.08] bg-[#0b0b12] overflow-hidden py-5">
      <div className="tl-marquee flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}

// ── Product grid ───────────────────────────────────────────────────────

function ProductCard({ product, onSelect }: { product: Product; onSelect: (p: Product) => void }) {
  const sizes = productSizes(product);
  const range = sizeRange(product);
  // A tee whose design is on the back (a labelled detail view) leads with
  // that print: its front is only a small chest logo. Other products keep
  // their garment shot.
  const backFirst = Boolean(product.detail_label && product.detail_image);
  // Phones show two cards a row, so the card tightens there: smaller type,
  // the two labels stacked in one corner, the price under the name, and the
  // size chips left to the size label (it already names the range).
  return (
    <article className="tl-card group relative tl-surface rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col">
      <div
        className="relative sm:aspect-square overflow-hidden"
        style={{ background: backFirst ? '#07070d' : GARMENT_BACKDROP }}
      >
        {/* Phones: the labels sit above the picture, so they never cover the
            print. From sm up they float over its top corners. */}
        <span className="relative z-10 flex flex-wrap gap-1 px-2.5 pt-2.5 sm:absolute sm:top-4 sm:left-4 sm:right-4 sm:p-0 sm:justify-between">
          {range && (
            <span className="rounded-full border border-white/10 sm:border-0 bg-[#07070d]/70 backdrop-blur px-2 py-1 sm:px-3 sm:py-1.5 text-[9px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.15em] text-white/80">
              {sizes.length > 1 ? `UNISEX ${range}` : range.toUpperCase()}
            </span>
          )}
          <span className="rounded-full border border-white/10 sm:border-0 bg-[#07070d]/70 backdrop-blur px-2 py-1 sm:px-3 sm:py-1.5 text-[9px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.15em] text-white/80">
            PRINTED TO ORDER
          </span>
        </span>
        <div className="relative aspect-square sm:absolute sm:inset-0">
          <img
            src={backFirst ? product.detail_image : garmentImage(product)}
            alt={backFirst ? `${product.detail_label} print of ${product.name}` : `${product.name}, front`}
            loading="lazy"
            className={`tl-card-img absolute inset-0 w-full h-full object-contain ${
              backFirst ? 'p-2.5 sm:px-12 sm:pt-16 sm:pb-8' : 'p-2 sm:p-10'
            }`}
          />
        </div>
      </div>
      <div className="p-3.5 sm:p-7 flex flex-col gap-3 sm:gap-5 flex-1">
        <div className="min-w-0">
          <h3 className="font-display font-extrabold text-[15px] sm:text-2xl leading-tight tracking-[-0.02em] tl-group-warm transition-colors">
            {/* The button covers the whole card (after:inset-0) so the card is one target. */}
            <button
              type="button"
              data-product-card
              onClick={() => onSelect(product)}
              className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {product.name}
            </button>
          </h3>
          {product.tagline && (
            <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm leading-snug text-white/50 line-clamp-2 sm:line-clamp-none">
              {product.tagline}
            </p>
          )}
        </div>
        <p
          className="hidden sm:flex flex-wrap gap-1.5"
          aria-label={`Sizes ${sizes.join(', ')}`}
        >
          {sizes.map((s) => (
            <span key={s} className="rounded-md border border-white/10 px-2 py-0.5 text-[11px] text-white/50">
              {s}
            </span>
          ))}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 sm:gap-4 pt-3 sm:pt-5 border-t border-white/[0.08]">
          <p className="font-display font-extrabold text-lg sm:text-2xl leading-none whitespace-nowrap">
            <span className="font-body font-normal text-[11px] sm:text-xs text-white/40 mr-1">from</span>
            {formatShortPrice(minPriceCents(product))}
          </p>
          <span className="shrink-0 text-[11px] sm:text-sm font-semibold tl-text-warm whitespace-nowrap" aria-hidden>
            Choose size <span className="inline-block group-hover:translate-x-1 transition-transform">&rarr;</span>
          </span>
        </div>
      </div>
    </article>
  );
}

const TRUST_POINTS: { icon: 'print' | 'truck' | 'lock' | 'heart'; title: string; body: string }[] = [
  { icon: 'print', title: 'Printed on demand', body: 'Made when you order it. No warehouse, no leftovers.' },
  { icon: 'truck', title: 'Ships anywhere in the US', body: 'Live shipping rate and delivery estimate before you pay.' },
  { icon: 'lock', title: 'Secure checkout', body: 'Payments run on Stripe. Your card never touches our site.' },
  { icon: 'heart', title: 'People Over Profit', body: 'A commitment to give back 50% of all profits to the tattoo community.' },
];

function ProductGrid({ products, onSelect }: { products: Product[]; onSelect: (p: Product) => void }) {
  return (
    <section id="shop" className="relative max-w-7xl mx-auto px-4 sm:px-8 pt-14 sm:pt-28 pb-20 scroll-mt-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
        <div>
          <p className="tl-text-grad-blue text-xs sm:text-sm tracking-[0.35em] font-medium mb-4">THE COLLECTION</p>
          <h2 className="font-display font-black tracking-[-0.035em] leading-[0.95] text-4xl sm:text-6xl">Wear the T.</h2>
        </div>
        <p className="max-w-sm text-sm sm:text-base text-white/50 leading-relaxed">
          The blackletter T from the Tatulogue mark, made for convention floors, flights between guest
          spots, and everything after the session.
        </p>
      </div>

      <div className={`grid grid-cols-2 gap-3 sm:gap-6 ${products.length >= 3 ? 'lg:grid-cols-3' : ''}`}>
        {products.map((product) => (
          <ProductCard key={product.slug} product={product} onSelect={onSelect} />
        ))}
      </div>

      <ul className="mt-10 grid gap-px sm:grid-cols-2 lg:grid-cols-4 rounded-2xl overflow-hidden border border-white/[0.08] bg-white/[0.08]">
        {TRUST_POINTS.map((point) => (
          <li key={point.title} className="bg-[#0b0b12] p-5 sm:p-6 flex gap-4">
            <span className="text-white mt-0.5">
              <LineIcon name={point.icon} />
            </span>
            <span>
              <span className="block font-semibold text-sm">{point.title}</span>
              <span className="block mt-1 text-sm text-white/45 leading-relaxed">{point.body}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── Brand story ────────────────────────────────────────────────────────

const PILLARS = [
  {
    title: 'No AI content.',
    body: 'Tatulogue runs on a rule of no AI content. Protect the art, protect the artist.',
  },
  {
    title: 'People Over Profit.',
    body: 'Social media has turned into a machine that caters to investors. We think it should give back to the people who make it worth scrolling.',
  },
  {
    title: '50% of all profits, back.',
    body: 'We have a commitment to give back 50% of all profits to the tattoo community.',
  },
];

function BrandStory() {
  return (
    <section className="relative overflow-hidden border-t border-white/[0.08]">
      <TMark className="absolute -right-24 -top-10 w-[30rem] h-[30rem] text-white/[0.03] pointer-events-none" />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-24 sm:py-32 grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="tl-text-grad-blue text-xs sm:text-sm tracking-[0.35em] font-medium mb-5">WHY WEAR IT</p>
          <h2 className="font-display font-black tracking-[-0.035em] leading-[0.95] text-4xl sm:text-5xl">
            More than a logo on a shirt.
          </h2>
          <p className="mt-6 max-w-md text-white/55 leading-relaxed">
            Tatulogue is the alternative social media for tattooers and tattoo culture. The shirt is how
            you rep it on the street.
          </p>
        </div>
        <ol className="lg:col-span-7 divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {PILLARS.map((pillar, i) => (
            <li key={pillar.title} className="py-7 sm:py-8 grid grid-cols-[3rem_1fr] sm:grid-cols-[4.5rem_1fr] gap-4">
              <span className="font-display font-black text-2xl sm:text-3xl text-white/20">{String(i + 1).padStart(2, '0')}</span>
              <span>
                <span className="block font-display font-extrabold text-2xl sm:text-3xl tracking-[-0.02em]">{pillar.title}</span>
                <span className="block mt-2 text-white/55 leading-relaxed max-w-lg">{pillar.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ── Get the app ────────────────────────────────────────────────────────

function GetTheApp() {
  return (
    <section id="get-the-app" data-app-bar-yield className="max-w-7xl mx-auto px-5 sm:px-8 pb-24 sm:pb-32 scroll-mt-20">
      <div className="relative tl-surface rounded-3xl overflow-hidden tl-grain grid md:grid-cols-12 items-stretch">
        <div
          className="absolute -top-32 -left-24 w-[36rem] h-[36rem] blur-[120px] rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(43,88,118,0.4), rgba(244,141,23,0.12) 55%, transparent 75%)' }}
          aria-hidden
        />
        <div className="relative md:col-span-7 p-7 sm:p-12 lg:p-16">
          <p className="text-xs sm:text-sm tracking-[0.35em] font-medium mb-5 tl-text-warm">THE APP</p>
          <h2 className="font-display font-black tracking-[-0.035em] leading-[0.95] text-4xl sm:text-5xl lg:text-6xl">
            Rep it on the street. Find your artist in the app.
          </h2>
          <p className="mt-6 max-w-lg text-white/60 leading-relaxed">
            Tatulogue is the free social app for tattoo culture. Find artists by style and location,
            follow the work, and watch Bangers, short tattoo videos. No AI content.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row gap-3 sm:gap-4">
            <a
              href={appStoreUrl('store_app_block')}
              data-app-cta="store_app_block"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackAppClick('ios', 'store_app_block')}
              className="tl-btn-energy inline-flex items-center justify-center gap-3 rounded-xl px-6 py-4 font-semibold text-black shadow-[0_0_30px_-8px_rgba(244,141,23,0.7)]"
            >
              <AppleIcon />
              Download on the App Store
            </a>
            <a
              href={playStoreUrl('store_app_block')}
              data-app-cta="store_app_block"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackAppClick('android', 'store_app_block')}
              className="tl-btn-blue inline-flex items-center justify-center gap-3 rounded-xl px-6 py-4 font-semibold text-white"
            >
              <AndroidIcon />
              Get it on Google Play
            </a>
          </div>
          <p className="mt-6 text-sm text-white/45">
            Free on iPhone and Android. On a computer?{' '}
            <a
              href={webAppUrl(storeAppTag('store_app_block'), 'store_app_block')}
              data-app-cta="store_app_block"
              onClick={() => trackAppClick('web', 'store_app_block')}
              className="text-white/80 underline underline-offset-4 tl-hover-warm"
            >
              Join on the web
            </a>
            .
          </p>
        </div>
        <div className="relative md:col-span-5 min-h-[280px] sm:min-h-[340px]">
          <img
            src="/phone.png"
            alt="Hand holding a phone open to the Tatulogue sign-up screen"
            loading="lazy"
            className="absolute bottom-0 right-0 h-full max-h-[460px] w-auto object-contain object-right-bottom"
          />
        </div>
      </div>
    </section>
  );
}

// ── FAQ ────────────────────────────────────────────────────────────────

const FAQS = [
  {
    q: 'Where do you ship?',
    a: 'Anywhere in the United States. Enter your state and ZIP in the cart, and the checkout page shows the live shipping rate and a delivery estimate before you pay.',
  },
  {
    q: 'How is it made?',
    a: 'Every piece is printed on demand by our print partner, Printful, after you order it. Nothing sits in a warehouse and nothing goes to waste.',
  },
  {
    q: 'How do sizes fit?',
    a: 'Tees and hoodies are unisex. Order your usual size, or go one size up for a roomier fit.',
  },
  {
    q: 'Is checkout secure?',
    a: 'Yes. Payment runs on Stripe’s secure checkout page, so your card details go straight to Stripe and never touch our site.',
  },
];

function StoreFaq() {
  return (
    <section className="max-w-3xl mx-auto px-5 sm:px-8 pb-24 sm:pb-32">
      <h2 className="font-display font-black tracking-[-0.03em] text-3xl sm:text-4xl mb-8">Good to know</h2>
      <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {FAQS.map((item) => (
          <details key={item.q} className="tl-faq group py-1">
            <summary className="flex items-center justify-between gap-6 py-5 cursor-pointer text-lg font-semibold">
              {item.q}
              <span className="tl-faq-plus text-2xl font-light text-white/50 transition-transform" aria-hidden>
                +
              </span>
            </summary>
            <p className="pb-6 -mt-1 text-white/55 leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// ── Product detail panel ───────────────────────────────────────────────

function ProductDetail({
  product,
  onClose,
  onAdded,
}: {
  product: Product;
  onClose: () => void;
  onAdded: () => void;
}) {
  const { add } = useCart();
  const colors = useMemo(() => uniqueInOrder(product.variants.map((v) => v.color)), [product]);
  const [color, setColor] = useState(colors[0] ?? '');
  const sizes = useMemo(
    () => uniqueInOrder(product.variants.filter((v) => !color || v.color === color).map((v) => v.size)),
    [product, color]
  );
  const [size, setSize] = useState(sizes[0] ?? '');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  // A tee whose design is on the back opens on its back: the shirt seen
  // from behind where Printful's picture of it exists, else the back print
  // the product card showed. Other products open on the garment.
  const [view, setView] = useState<'garment' | 'back' | 'detail'>(
    product.back_image ? 'back' : product.detail_label && product.detail_image ? 'detail' : 'garment'
  );

  useEffect(() => {
    if (!sizes.includes(size)) setSize(sizes[0] ?? '');
  }, [sizes, size]);

  const variant =
    product.variants.find((v) => (!color || v.color === color) && (!size || v.size === size)) ??
    product.variants[0];
  const basePrice = minPriceCents(product);

  function priceForSize(s: string): number | undefined {
    return product.variants.find((v) => (!color || v.color === color) && v.size === s)?.price_cents;
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    track('view_item', {
      currency: 'USD',
      value: basePrice / 100,
      items: [{ item_id: product.slug, item_name: product.name, price: basePrice / 100 }],
    });
  }, [product, basePrice]);

  function handleAdd() {
    add(
      {
        sync_variant_id: variant.sync_variant_id,
        product_slug: product.slug,
        name: product.name,
        variant_name: variant.name,
        price_cents: variant.price_cents,
        // A back-print tee is told apart by its back: all four share the same
        // front (a small chest logo), so the cart line shows the back print.
        image: cartImage(product, variant),
      },
      qty
    );
    track('add_to_cart', {
      currency: 'USD',
      value: (variant.price_cents * qty) / 100,
      items: [
        {
          item_id: product.slug,
          item_name: product.name,
          item_variant: variant.name,
          price: variant.price_cents / 100,
          quantity: qty,
        },
      ],
    });
    setAdded(true);
    // Close the product modal and reveal the cart so the add is obvious.
    onAdded();
  }

  // A labelled detail view (a back print) is a whole design, so it gets
  // visible captions and less padding than the small chest mark.
  const labelledDetail = Boolean(product.detail_label);
  // A product with no front picture of its own (its garment image is the
  // detail image itself) shows that one view alone, never a "Front" button
  // that would show the back.
  const garmentSrc = variant?.image || product.thumbnail;
  const hasOwnFront = Boolean(garmentSrc) && garmentSrc !== product.detail_image;
  // With a picture of the shirt's back, Back shows that shirt and the flat
  // print becomes a close-up called Print.
  const backSrc = hasOwnFront ? product.back_image : undefined;
  const views: { key: 'garment' | 'back' | 'detail'; label: string }[] = product.detail_image && hasOwnFront
    ? [
        { key: 'garment', label: 'Front' },
        ...(backSrc ? [{ key: 'back' as const, label: 'Back' }] : []),
        { key: 'detail', label: backSrc ? 'Print' : product.detail_label || 'The mark' },
      ]
    : [];
  function viewSrc(key: 'garment' | 'back' | 'detail'): string | undefined {
    if (key === 'detail') return product.detail_image;
    if (key === 'back' && backSrc) return backSrc;
    return variant?.image || product.thumbnail;
  }
  const showsBack = view === 'back' && Boolean(backSrc);
  const showsPrint = !showsBack && (view === 'detail' || view === 'back' || !hasOwnFront) && Boolean(product.detail_image);
  const detailAlt = labelledDetail
    ? `${product.detail_label} print of ${product.name}`
    : `The blackletter T printed on the ${product.name}`;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-6">
      <button type="button" aria-label="Close product details" onClick={onClose} className="absolute inset-0 bg-[#07070d]/80 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="relative w-full sm:max-w-5xl max-h-[94svh] overflow-y-auto overscroll-contain tl-surface bg-[#0c0c14] rounded-t-3xl sm:rounded-3xl"
      >
        <span className="sm:hidden block mx-auto mt-2.5 -mb-1 h-1 w-10 rounded-full bg-white/20" aria-hidden />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full border border-white/15 bg-[#07070d]/70 text-white/70 hover:text-white hover:border-white transition-colors"
        >
          ✕
        </button>

        <div className="grid md:grid-cols-2">
          <div className="p-3 sm:p-4 md:pr-0 md:sticky md:top-0 md:self-start">
            <div
              className="relative aspect-[5/4] md:aspect-square rounded-2xl overflow-hidden"
              style={{ background: showsPrint ? '#07070d' : GARMENT_BACKDROP }}
            >
              {showsBack ? (
                <img
                  src={backSrc}
                  alt={`${product.name}, back`}
                  className="absolute inset-0 w-full h-full object-contain p-6 sm:p-10"
                />
              ) : showsPrint ? (
                <img
                  src={product.detail_image}
                  alt={detailAlt}
                  className={`absolute inset-0 w-full h-full object-contain ${
                    labelledDetail ? 'p-4 sm:p-6' : 'p-12 sm:p-16'
                  }`}
                />
              ) : (
                <img
                  src={variant.image || product.thumbnail}
                  alt={`${product.name}, ${variant.name}`}
                  className="absolute inset-0 w-full h-full object-contain p-6 sm:p-10"
                />
              )}
            </div>
            {views.length > 0 && (
              <div className="mt-3 flex gap-3" role="group" aria-label="Product images">
                {views.map((v) => {
                  const thumb = (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => setView(v.key)}
                      aria-pressed={view === v.key}
                      className={`relative w-14 h-14 sm:w-20 sm:h-20 rounded-xl overflow-hidden border transition-colors ${
                        view === v.key ? 'border-white' : 'border-white/10 hover:border-white/40'
                      }`}
                      style={{ background: v.key === 'detail' ? '#07070d' : GARMENT_BACKDROP }}
                    >
                      <img
                        src={viewSrc(v.key)}
                        alt=""
                        className={`w-full h-full object-contain ${
                          v.key === 'detail' ? (labelledDetail ? 'p-1' : 'p-4') : 'p-1.5'
                        }`}
                      />
                      <span className="sr-only">{v.label}</span>
                    </button>
                  );
                  if (!labelledDetail) return thumb;
                  return (
                    <div key={v.key} className="flex flex-col items-center gap-1.5">
                      {thumb}
                      <span
                        aria-hidden="true"
                        className={`text-[11px] tracking-[0.2em] uppercase ${
                          view === v.key ? 'tl-text-warm' : 'text-white/50'
                        }`}
                      >
                        {v.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-5 pt-3 pb-0 sm:p-10 flex flex-col gap-6 sm:gap-7">
            <div>
              <p className="tl-text-grad-blue text-xs tracking-[0.3em] font-medium mb-3">THE COLLECTION</p>
              <h2 className="font-display font-black text-3xl sm:text-4xl tracking-[-0.03em] leading-[1.02] pr-12">
                {product.name}
              </h2>
              {product.tagline && <p className="mt-2 text-white/60">{product.tagline}</p>}
              <p className="mt-3 sm:mt-5 font-display font-extrabold text-3xl">{formatPrice(variant.price_cents)}</p>
            </div>

            {colors.length > 0 && (
              <fieldset>
                <legend className="text-xs tracking-[0.2em] text-white/40 mb-2.5">COLOR</legend>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-pressed={c === color}
                      className={`rounded-full border px-4 py-2 text-sm transition-colors min-h-[44px] ${
                        c === color
                          ? 'border-white text-white'
                          : 'border-white/15 text-white/60 hover:border-white/40'
                      }`}
                      style={c === color ? { background: GRAD_BLUE } : undefined}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {sizes.length > 0 && sizes[0] !== '' && (
              <fieldset>
                <legend className="text-xs tracking-[0.2em] text-white/40 mb-2.5">SIZE</legend>
                <div className="grid grid-cols-6 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
                  {sizes.map((s) => {
                    const price = priceForSize(s);
                    const extra = price !== undefined && price > basePrice ? price - basePrice : 0;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSize(s)}
                        aria-pressed={s === size}
                        aria-label={extra ? `${s}, ${formatPrice(price as number)}` : s}
                        className={`rounded-xl border px-1 sm:px-3.5 py-2 text-sm transition-colors sm:min-w-[56px] min-h-[48px] flex flex-col items-center justify-center leading-tight ${
                          s === size
                            ? 'border-white text-white'
                            : 'border-white/15 text-white/70 hover:border-white/40'
                        }`}
                        style={s === size ? { background: GRAD_BLUE } : undefined}
                      >
                        <span className="font-semibold">{s}</span>
                        {extra > 0 && <span className="text-[10px] text-white/50">+{formatShortPrice(extra)}</span>}
                      </button>
                    );
                  })}
                </div>
                {sizes.length > 1 && (
                  <p className="mt-3 text-xs text-white/45">Unisex fit. Order your usual size, or size up for a roomier fit.</p>
                )}
              </fieldset>
            )}

            {/* On phones this row sticks to the bottom of the sheet while you scroll. */}
            <div className="sticky bottom-0 z-10 -mx-5 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#0c0c14]/95 backdrop-blur border-t border-white/[0.08] flex items-center gap-3 md:static md:mx-0 md:p-0 md:bg-transparent md:backdrop-blur-none md:border-0">
              <QtyStepper qty={qty} onChange={setQty} label={`Quantity of ${product.name}`} />
              <button
                type="button"
                onClick={handleAdd}
                className="tl-btn-energy flex-1 py-4 rounded-xl text-black font-bold shadow-[0_0_30px_-8px_rgba(244,141,23,0.7)]"
              >
                {added ? 'Added ✓' : `Add to cart · ${formatPrice(variant.price_cents * qty)}`}
              </button>
            </div>

            <ul className="grid gap-2.5 text-sm text-white/60">
              {TRUST_POINTS.slice(0, 3).map((point) => (
                <li key={point.title} className="flex items-center gap-3">
                  <span className="text-white">
                    <LineIcon name={point.icon} />
                  </span>
                  {point.title}
                </li>
              ))}
            </ul>

            <div className="border-t border-white/[0.08] pt-6 pb-8 md:pb-0">
              <p className="text-sm text-white/55 leading-relaxed">{product.description}</p>
              {product.details && product.details.length > 0 && (
                <ul className="mt-4 grid gap-1.5 text-sm text-white/55">
                  {product.details.map((d) => (
                    <li key={d} className="flex gap-2.5">
                      <span className="tl-text-warm" aria-hidden>
                        —
                      </span>
                      {d}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function QtyStepper({
  qty,
  onChange,
  label,
}: {
  qty: number;
  onChange: (qty: number) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-white/15" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(Math.max(1, qty - 1))}
        aria-label="Decrease quantity"
        className="w-11 h-11 text-white/60 hover:text-white transition-colors"
      >
        −
      </button>
      <span className="min-w-[1.5rem] text-center text-sm font-semibold" aria-live="polite">{qty}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(MAX_ITEM_QTY, qty + 1))}
        disabled={qty >= MAX_ITEM_QTY}
        aria-label="Increase quantity"
        className="w-11 h-11 text-white/60 hover:text-white transition-colors disabled:opacity-30 disabled:hover:text-white/60"
      >
        +
      </button>
    </div>
  );
}

// ── Cart drawer ────────────────────────────────────────────────────────

function CartLine({ item }: { item: CartItem }) {
  const { setQty, remove } = useCart();
  return (
    <li className="flex gap-4 py-5 border-b border-white/[0.08]">
      <img
        src={item.image}
        alt={item.name}
        className="w-20 h-20 shrink-0 rounded-xl object-contain p-1 border border-white/[0.08]"
        // Site-hosted pictures are print artwork on black (the back-print tees);
        // Printful's are garment shots, which need the lighter backdrop.
        style={{ background: item.image.startsWith('/') ? '#07070d' : GARMENT_BACKDROP }}
      />
      <div className="flex-1 min-w-0">
        <p className="font-semibold leading-snug truncate">{item.name}</p>
        <p className="text-sm text-white/40 mt-0.5">{item.variant_name}</p>
        <div className="flex items-center justify-between mt-3">
          <QtyStepper
            qty={item.qty}
            onChange={(q) => setQty(item.sync_variant_id, q)}
            label={`Quantity of ${item.name}`}
          />
          <button
            type="button"
            onClick={() => remove(item.sync_variant_id)}
            className="text-xs text-white/40 tl-hover-warm transition-colors underline underline-offset-2 min-h-[44px]"
          >
            Remove
          </button>
        </div>
      </div>
      <p className="font-semibold text-sm whitespace-nowrap">{formatPrice(item.price_cents * item.qty)}</p>
    </li>
  );
}

function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, subtotalCents } = useCart();
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stateCode, setStateCode] = useState('');
  const [zip, setZip] = useState('');

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SHIPPING_STORAGE_KEY);
      if (!raw) return;
      const saved: { state_code?: unknown; zip?: unknown } = JSON.parse(raw);
      if (typeof saved.state_code === 'string') setStateCode(saved.state_code);
      if (typeof saved.zip === 'string') setZip(saved.zip);
    } catch {
      // Corrupt or inaccessible storage — fall back to empty fields.
    }
  }, []);

  function persistShipping(nextStateCode: string, nextZip: string) {
    try {
      window.localStorage.setItem(
        SHIPPING_STORAGE_KEY,
        JSON.stringify({ state_code: nextStateCode, zip: nextZip })
      );
    } catch {
      // Storage unavailable (private mode) — fields still work for this session.
    }
  }

  function handleStateChange(next: string) {
    setStateCode(next);
    persistShipping(next, zip);
  }

  function handleZipChange(next: string) {
    setZip(next);
    persistShipping(stateCode, next);
  }

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isShippingValid = stateCode !== '' && ZIP_PATTERN.test(zip);

  async function handleCheckout() {
    setError(null);
    setCheckingOut(true);
    track('begin_checkout', {
      currency: 'USD',
      value: subtotalCents / 100,
      items: items.map((i) => ({
        item_id: i.product_slug,
        item_name: i.name,
        item_variant: i.variant_name,
        price: i.price_cents / 100,
        quantity: i.qty,
      })),
    });
    try {
      await startCheckout(
        items.map((i) => ({ sync_variant_id: i.sync_variant_id, quantity: i.qty })),
        { state_code: stateCode, zip }
      );
      // Redirecting — keep the spinner up until the browser navigates.
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed. Please try again.');
      setCheckingOut(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70]">
      <button type="button" aria-label="Close cart" onClick={onClose} className="absolute inset-0 bg-[#07070d]/80 backdrop-blur-sm" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="absolute right-0 inset-y-0 w-full max-w-md bg-[#0c0c14] border-l border-white/[0.08] flex flex-col"
      >
        <div className="flex items-center justify-between px-6 h-16 border-b border-white/[0.08]">
          <h2 className="font-display font-extrabold text-xl tracking-[-0.02em]">Your cart</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-11 h-11 rounded-full border border-white/15 text-white/70 hover:text-white hover:border-white transition-colors"
          >
            ✕
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
            <TMark className="w-12 h-12 text-white/15" />
            <p className="text-white/40">Your cart is empty.</p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/20 hover:border-white hover:text-white px-6 py-3 text-sm font-medium transition-colors"
            >
              Keep browsing
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto px-6">
              {items.map((item) => (
                <CartLine key={item.sync_variant_id} item={item} />
              ))}
            </ul>
            <div className="px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] border-t border-white/[0.08] bg-[#0a0a11] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-white/50 text-sm">Subtotal</span>
                <span className="font-display font-extrabold text-xl">{formatPrice(subtotalCents)}</span>
              </div>
              <fieldset>
                <legend className="text-xs tracking-[0.2em] text-white/40 mb-2.5">SHIPPING</legend>
                <div className="flex gap-3">
                  <select
                    value={stateCode}
                    onChange={(e) => handleStateChange(e.target.value)}
                    aria-label="US state"
                    className="flex-1 min-w-0 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm text-white focus:border-white focus:outline-none [&>option]:bg-[#0c0c14]"
                  >
                    <option value="">State</option>
                    {US_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={zip}
                    onChange={(e) => handleZipChange(e.target.value.trim())}
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="ZIP"
                    aria-label="ZIP code"
                    className="w-28 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-white focus:outline-none"
                  />
                </div>
              </fieldset>
              <p className="text-xs text-white/40">
                Shipping calculated at Printful&apos;s live rate — enter state + ZIP.
              </p>
              {error && (
                <p role="alert" className="text-sm text-white border border-white/30 bg-white/[0.06] rounded-xl px-4 py-3">
                  {error}
                </p>
              )}
              <button
                type="button"
                onClick={handleCheckout}
                disabled={checkingOut || items.length === 0 || !isShippingValid}
                className={`tl-btn-energy w-full py-4 rounded-xl text-white font-bold shadow-[0_0_30px_-8px_rgba(244,141,23,0.7)] flex items-center justify-center gap-2.5 ${
                  // Waiting on state + ZIP reads as plainly not ready yet; the
                  // redirect spinner stays bright.
                  checkingOut ? 'disabled:opacity-80' : 'disabled:opacity-40 disabled:saturate-50 disabled:shadow-none disabled:cursor-not-allowed'
                }`}
              >
                {checkingOut && <span className="tl-spinner" aria-hidden />}
                {checkingOut ? 'Redirecting…' : 'Checkout'}
              </button>
              <p className="flex items-center justify-center gap-2 text-xs text-white/40">
                <LineIcon name="lock" />
                Secure checkout by Stripe · Ships within the US
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

// ── Page shell ─────────────────────────────────────────────────────────

function StoreUI({ products }: { products: Product[] }) {
  const [selected, setSelected] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Deep-link a product via /store#slug (single static route, no dynamic params).
  useEffect(() => {
    const slug = window.location.hash.slice(1);
    if (slug) setSelected(products.find((p) => p.slug === slug) ?? null);
  }, [products]);

  function handleSelect(product: Product) {
    setSelected(product);
    window.history.replaceState(null, '', `#${product.slug}`);
  }

  function handleCloseDetail() {
    setSelected(null);
    window.history.replaceState(null, '', window.location.pathname);
  }

  // Feature the hoodie in the hero when it exists; otherwise the first product.
  const featured = products.find((p) => p.slug === 'tatulogue-hoodie') ?? products[0];

  // data-app-bar-avoid: the desktop app card (AppBar) keeps clear of the store's
  // columns, so it never sits on a product card's name.
  return (
    <main data-app-bar-avoid className="min-h-screen bg-[#07070d] text-white overflow-x-hidden antialiased font-body">
      <BrandStyles />
      <StoreNav onOpenCart={() => setCartOpen(true)} />

      {products.length === 0 ? (
        <ComingSoonHero />
      ) : (
        <>
          <StoreHero featured={featured} products={products} onSelect={handleSelect} />
          <ValuesTicker />
          <ProductGrid products={products} onSelect={handleSelect} />
          <BrandStory />
          <GetTheApp />
          <StoreFaq />
        </>
      )}

      <StoreFooter />

      {selected && (
        <ProductDetail
          product={selected}
          onClose={handleCloseDetail}
          onAdded={() => {
            handleCloseDetail();
            setCartOpen(true);
          }}
        />
      )}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </main>
  );
}

export default function StoreClient({ products }: { products: Product[] }) {
  return (
    <CartProvider>
      <StoreUI products={products} />
    </CartProvider>
  );
}
