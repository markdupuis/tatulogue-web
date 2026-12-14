'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { appStoreUrl, playStoreUrl, srcTag, webAppUrl, type AppPlatform, type CtaTag } from '@/lib/appLinks';
import { blogBannerHref, blogBannerLang, blogBannerSrc, blogBannerText, showsBlogBanner } from '@/lib/blogBanner';

// A light, dismissible "get the app" bar on every public page.
// Phones: one tap to the right store. Desktop: a QR code to scan with a phone,
// and "Join on the web" for the web app.
// It also reports every click on an element with data-app-cta to Google
// Analytics as the event "app_cta_click", so every install path on the site
// can be measured, including the ones rendered on the server.
// On a blog post, on a phone-sized screen, the bar is the slimmer blog banner
// instead (lib/blogBanner.js): its link is counted as src=blog_banner, and
// dismissing either one hides both, so a reader never gets two app bars.
// On a post in Spanish (its <article lang="es-MX">) the banner reads in
// Spanish and counts as src=blog_banner_es.

const DISMISS_KEY = 'tl_app_bar_dismissed_at';
const DISMISS_DAYS = 14;
// Staff pages.
const HIDDEN_PREFIXES = ['/admin'];
// A page's own "get the app" block can carry data-app-bar-yield: while one is on
// screen the bar steps aside, so the visitor never sees two sets of app buttons
// at once (the store's "Get the app" section does this).
const YIELD_SELECTOR = '[data-app-bar-yield]';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

function clientPlatform(): AppPlatform {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
  // iPadOS Safari reports itself as a Mac; touch gives it away.
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

// Mobile Safari shows Apple's own Smart App Banner (the apple-itunes-app meta
// tag in app/layout.tsx), so the bar stays out of its way there. In-app
// browsers (Instagram, Facebook, TikTok...) and other iOS browsers don't show
// Apple's banner, so they get the bar.
function showsAppleBanner(): boolean {
  const ua = navigator.userAgent || '';
  if (!/iPhone|iPod/i.test(ua)) return false;
  if (!/Safari\//.test(ua)) return false;
  return !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|TikTok|musical_ly|Bytedance|GSA\//.test(ua);
}

function destinationOf(href: string): string {
  if (href.includes('apps.apple.com')) return 'app_store';
  // The App Store badges go through the /app smart link (lib/appStoreLink.js).
  if (/[?&]store=ios\b/.test(href)) return 'app_store';
  if (href.includes('play.google.com')) return 'google_play';
  if (href.includes('app.tatulogue.com')) return 'web_app';
  if (/tatulogue\.com\/app\b|^\/app\b/.test(href)) return 'smart_link';
  return 'other';
}

function recentlyDismissed(): boolean {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

export default function AppBar({ qrSvg }: { qrSvg: string }) {
  const pathname = usePathname() || '/';
  const [platform, setPlatform] = useState<AppPlatform | null>(null);
  const [open, setOpen] = useState(false);
  const [yielding, setYielding] = useState(false);
  const [blogBanner, setBlogBanner] = useState(false);
  // The post's own language, from its <article lang> (components/site/PostPage.tsx).
  const [postLang, setPostLang] = useState<string | null>(null);

  const hiddenHere = HIDDEN_PREFIXES.some(p => pathname === p || pathname.startsWith(`${p}/`));

  // Click tracking for every [data-app-cta] link on the page.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const el = (e.target as Element | null)?.closest?.('[data-app-cta]') as HTMLAnchorElement | null;
      if (!el) return;
      window.gtag?.('event', 'app_cta_click', {
        cta_placement: el.dataset.appCta,
        cta_destination: destinationOf(el.getAttribute('href') || ''),
        page_path: window.location.pathname,
      });
    }
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);

  // Step aside while the page's own app block is on screen.
  useEffect(() => {
    if (hiddenHere || typeof IntersectionObserver === 'undefined') return;
    const blocks = Array.from(document.querySelectorAll(YIELD_SELECTOR));
    if (blocks.length === 0) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setYielding(visible.size > 0);
    });
    blocks.forEach(b => observer.observe(b));
    return () => observer.disconnect();
  }, [hiddenHere, pathname]);

  useEffect(() => {
    if (hiddenHere) return;
    const p = clientPlatform();
    if (p === 'ios' && showsAppleBanner()) return;
    if (recentlyDismissed()) return;
    setPlatform(p);
    setBlogBanner(showsBlogBanner({ pathname, platform: p, viewportWidth: window.innerWidth }));
    setPostLang(document.querySelector('article[lang]')?.getAttribute('lang') ?? null);

    // Wait until the visitor starts reading, so the bar never covers the hero.
    // On desktop the floating card steps aside at the very end of the page,
    // so it never sits on the footer links, and while any other QR code on the
    // page (marked data-app-qr, like the home hero's scan card or a post's end
    // CTA) is on screen, so there is only ever one code to scan.
    let waited = false;
    const qrOnScreen = new Set<Element>();
    const reveal = () => {
      const nearEnd =
        p === 'desktop' &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 280;
      if (nearEnd || qrOnScreen.size > 0) setOpen(false);
      else if (waited || window.scrollY > 240) setOpen(true);
    };

    // Hidden blocks (display: none below their breakpoint) never intersect,
    // so they don't hold the card back on sizes where they aren't shown.
    const qrBlocks = p === 'desktop' ? Array.from(document.querySelectorAll('[data-app-qr]')) : [];
    let io: IntersectionObserver | null = null;
    if (qrBlocks.length > 0 && 'IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) qrOnScreen.add(e.target);
          else qrOnScreen.delete(e.target);
        });
        reveal();
      });
      // The observer reports every block once right away; the first reveal
      // waits for that, so the card never flashes in over a visible code.
      qrBlocks.forEach((el) => io!.observe(el));
    }

    const timer = window.setTimeout(() => {
      waited = true;
      reveal();
    }, 8000);
    window.addEventListener('scroll', reveal, { passive: true });
    if (!io) reveal();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', reveal);
      io?.disconnect();
    };
  }, [hiddenHere, pathname]);

  if (hiddenHere || !platform) return null;

  function dismiss() {
    setOpen(false);
    setPlatform(null);
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Private windows can block storage; the bar just comes back next visit.
    }
  }

  // "/blog/what-is-tatulogue" -> "blog_what-is-tatulogue", so the tag reads cleanly in store reports.
  const page = pathname.replace(/^\/+|\/+$/g, '').replace(/\//g, '_') || 'home';
  const tag: CtaTag = { medium: 'app_bar', campaign: 'sticky_app_bar', content: page };
  const font = { fontFamily: "'Space Grotesk', system-ui, sans-serif" };
  const slide = open && !yielding ? 'translate-y-0 opacity-100' : 'translate-y-[140%] opacity-0 pointer-events-none';

  if (platform === 'desktop') {
    return (
      <aside
        aria-label="Get the Tatulogue app"
        style={font}
        className={`fixed bottom-5 right-5 z-40 w-[23rem] max-w-[calc(100vw-2.5rem)] transition-all duration-500 ease-out ${slide}`}
      >
        <div className="relative flex items-center gap-4 rounded-2xl border border-white/[0.1] bg-[#0c0c14]/95 p-3.5 pr-4 text-white shadow-[0_18px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
          <div
            className="h-[92px] w-[92px] flex-shrink-0 overflow-hidden rounded-xl bg-white p-0.5"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-snug">Get the app on your phone</p>
            <p className="mt-1 text-xs leading-relaxed text-white/55">Point your camera at the code. Free on iPhone and Android.</p>
            <a
              href={webAppUrl(tag)}
              data-app-cta="app_bar"
              target="_blank"
              rel="noopener"
              className="mt-2 inline-block text-sm font-semibold text-[#F5AF19] hover:text-white transition-colors"
            >
              Or join on the web &rarr;
            </a>
          </div>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss"
            className="absolute right-2 top-1.5 px-1.5 text-lg leading-none text-white/35 hover:text-white transition-colors"
          >
            &times;
          </button>
        </div>
      </aside>
    );
  }

  if (blogBanner) {
    // Slim, one row, fixed to the bottom: it covers nothing until the reader
    // scrolls, and the spacer at the end of the page keeps the footer clear.
    const spanish = blogBannerLang(postLang) === 'es';
    const words = blogBannerText(postLang);
    const bannerSrc = blogBannerSrc(postLang);
    return (
      <>
        <div aria-hidden className="h-16" style={{ backgroundColor: '#07070d' }} />
        <aside
          aria-label={words.label}
          data-blog-banner=""
          lang={spanish ? postLang ?? undefined : undefined}
          style={{ ...font, paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
          className={`fixed inset-x-0 bottom-0 z-40 px-2.5 transition-all duration-500 ease-out ${slide}`}
        >
          <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#0c0c14]/95 py-1.5 pl-2 pr-1.5 text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,0.9)] backdrop-blur-xl">
            <img src="/images/qr-logo.png" alt="" width={28} height={28} className="h-7 w-7 flex-shrink-0 rounded-[7px]" />
            <p className="min-w-0 flex-1 truncate text-[13px] leading-tight">
              <span className="font-semibold">{words.title}</span>
              <span className="text-white/55"> &middot; {words.sub}</span>
            </p>
            <a
              href={blogBannerHref(postLang)}
              data-app-cta={bannerSrc}
              className="flex-shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #F12711, #F5AF19)' }}
            >
              {words.button}
            </a>
            <button
              type="button"
              onClick={dismiss}
              aria-label={words.dismiss}
              className="flex-shrink-0 px-1.5 text-lg leading-none text-white/40 hover:text-white transition-colors"
            >
              &times;
            </button>
          </div>
        </aside>
      </>
    );
  }

  // On iPhone the bar's button is this page's App Store badge: "bar_<page>".
  const storeHref = platform === 'ios' ? appStoreUrl(srcTag('bar', page)) : playStoreUrl(tag);
  return (
    <>
      <div aria-hidden className="h-24" style={{ backgroundColor: '#07070d' }} />
      <aside
        aria-label="Get the Tatulogue app"
        style={{ ...font, paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        className={`fixed inset-x-0 bottom-0 z-40 px-3 transition-all duration-500 ease-out ${slide}`}
      >
        <div className="flex items-center gap-3 rounded-2xl border border-white/[0.1] bg-[#0c0c14]/95 p-2.5 pl-3 text-white shadow-[0_12px_40px_-8px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          <img src="/images/qr-logo.png" alt="" width={40} height={40} className="h-10 w-10 flex-shrink-0 rounded-[10px]" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-tight">Tatulogue is free</p>
            <p className="truncate text-xs text-white/55">
              {platform === 'ios' ? 'On the App Store' : 'On Google Play'} &middot; No AI. Real artists.
            </p>
          </div>
          <a
            href={storeHref}
            data-app-cta="app_bar"
            className="flex-shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-white"
            style={{ background: 'linear-gradient(135deg, #F12711, #F5AF19)' }}
          >
            Get the app
          </a>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss"
            className="flex-shrink-0 px-1 text-xl leading-none text-white/40 hover:text-white transition-colors"
          >
            &times;
          </button>
        </div>
      </aside>
    </>
  );
}
