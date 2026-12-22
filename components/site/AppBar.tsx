'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { IPHONE_WEB_FIRST, appStoreUrl, playStoreUrl, srcTag, webAppUrl, type AppPlatform, type CtaTag } from '@/lib/appLinks';
import {
  appCardCampaign,
  appCardLayout,
  appCardSrc,
  appCardText,
  blogBannerHref,
  blogBannerLang,
  blogBannerSrc,
  blogBannerText,
  showsBlogBanner,
  type AppCardLayout,
} from '@/lib/blogBanner';
import { APP_CARD_END, pageContentRight } from '@/lib/appCardRoom';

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
// Spanish and counts as src=blog_banner_es; any other page in Spanish (the
// Spanish healing timeline) gets that Spanish banner on phones too.
// On a computer, the floating QR card reads in the post's language too: on a
// Spanish post its code is counted as src=app_bar_es and its web link as
// utm_campaign=sticky_app_bar_es. And on every page it keeps to the free
// margin beside the page's content (lib/appCardRoom.js measures where the
// text, pictures and boxes end): the full card if it fits, a narrow one if
// only that fits, none if neither does. Columns marked data-app-bar-avoid (a
// post's article, the tool pages, the meanings index pages, the store) count
// whole, padding aside, as before.

const DISMISS_KEY = 'tl_app_bar_dismissed_at';
const DISMISS_DAYS = 14;
// Staff pages.
const HIDDEN_PREFIXES = ['/admin'];
// A page's own "get the app" block can carry data-app-bar-yield: while one is on
// screen the bar steps aside, so the visitor never sees two sets of app buttons
// at once (the store's "Get the app" section does this).
const YIELD_SELECTOR = '[data-app-bar-yield]';
// Columns the desktop card keeps clear of whole: the centred columns of a post, a tool page or the store.
const AVOID_SELECTOR = '[data-app-bar-avoid] .mx-auto, .mx-auto[data-app-bar-avoid]';

// Where the page's content ends on the right, in CSS px, or null when there is
// nothing for the card to keep clear of: the furthest of the marked columns
// (inside their padding) and everything lib/appCardRoom.js finds on the page.
function contentRight(): number | null {
  const cols = Array.from(document.querySelectorAll<HTMLElement>(AVOID_SELECTOR));
  const edges = cols.map(el => el.getBoundingClientRect().right - (parseFloat(getComputedStyle(el).paddingRight) || 0));
  const found = pageContentRight(window);
  if (found !== null) edges.push(found);
  return edges.length ? Math.max(...edges) : null;
}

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
// Apple's banner, so they get the bar. While IPHONE_WEB_FIRST is on, the
// banner is left out (app/layout.tsx), so every iPhone gets the bar.
function showsAppleBanner(): boolean {
  if (IPHONE_WEB_FIRST) return false;
  const ua = navigator.userAgent || '';
  if (!/iPhone|iPod/i.test(ua)) return false;
  if (!/Safari\//.test(ua)) return false;
  return !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|Instagram|FBAN|FBAV|FB_IAB|Line\/|Snapchat|TikTok|musical_ly|Bytedance|GSA\//.test(ua);
}

function destinationOf(href: string): string {
  if (href.includes('apps.apple.com')) return 'app_store';
  // The store badges go through the /app smart link (lib/appStoreLink.js).
  if (/[?&]store=ios\b/.test(href)) return 'app_store';
  if (/[?&]store=android\b/.test(href)) return 'google_play';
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

export default function AppBar({ qrSvg, qrSvgEs }: { qrSvg: string; qrSvgEs: string }) {
  const pathname = usePathname() || '/';
  const [platform, setPlatform] = useState<AppPlatform | null>(null);
  const [open, setOpen] = useState(false);
  const [yielding, setYielding] = useState(false);
  const [blogBanner, setBlogBanner] = useState(false);
  // The post's own language, from its <article lang> (components/site/PostPage.tsx).
  const [postLang, setPostLang] = useState<string | null>(null);
  // Desktop only: which card fits beside a post's text.
  const [cardLayout, setCardLayout] = useState<AppCardLayout>('full');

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

  // Desktop: size the card to the free margin beside the page's content, and
  // again whenever the window or the page changes (pictures and fonts
  // loading, a tool's answer, the store's products).
  useEffect(() => {
    if (hiddenHere || platform !== 'desktop') return;
    let frame = 0;
    let last = 0;
    const measure = () => {
      frame = 0;
      last = Date.now();
      setCardLayout(appCardLayout({ viewportWidth: document.documentElement.clientWidth, contentRight: contentRight() }));
    };
    // At most about twice a second, and never while a measure is already due.
    let timer = 0;
    const soon = () => {
      if (frame || timer) return;
      const wait = Math.max(0, 500 - (Date.now() - last));
      timer = window.setTimeout(() => {
        timer = 0;
        frame = window.requestAnimationFrame(measure);
      }, wait);
    };
    measure();
    window.addEventListener('resize', soon);
    window.addEventListener('load', soon);
    document.fonts?.ready.then(soon);
    // The card's own changes (it sits in <body> too) are left out.
    const changes = new MutationObserver(records => {
      if (records.some(r => !(r.target instanceof Element && r.target.closest('[data-app-card]')))) soon();
    });
    changes.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] });
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
    sizes?.observe(document.body);
    return () => {
      window.removeEventListener('resize', soon);
      window.removeEventListener('load', soon);
      changes.disconnect();
      sizes?.disconnect();
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [hiddenHere, pathname, platform]);

  useEffect(() => {
    if (hiddenHere) return;
    const p = clientPlatform();
    if (p === 'ios' && showsAppleBanner()) return;
    if (recentlyDismissed()) return;
    setPlatform(p);
    const lang = document.querySelector('article[lang]')?.getAttribute('lang') ?? null;
    setBlogBanner(showsBlogBanner({ pathname, platform: p, viewportWidth: window.innerWidth, lang }));
    setPostLang(lang);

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
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - APP_CARD_END;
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
    // No room beside the page's content: no card.
    if (cardLayout === 'none') return null;
    const spanish = blogBannerLang(postLang) === 'es';
    const words = appCardText(postLang);
    const cardSrc = appCardSrc(postLang);
    const cardTag: CtaTag = { ...tag, campaign: appCardCampaign(postLang) };
    const qr = spanish ? qrSvgEs : qrSvg;
    const close = (
      <button
        type="button"
        onClick={dismiss}
        aria-label={words.dismiss}
        className="absolute right-2 top-1.5 px-1.5 text-lg leading-none text-white/35 hover:text-white transition-colors"
      >
        &times;
      </button>
    );
    if (cardLayout === 'compact') {
      return (
        <aside
          aria-label={words.label}
          data-app-card="compact"
          lang={spanish ? postLang ?? undefined : undefined}
          style={font}
          className={`fixed bottom-5 right-5 z-40 w-[11rem] transition-all duration-500 ease-out ${slide}`}
        >
          <div className="relative flex flex-col items-center rounded-2xl border border-white/[0.1] bg-[#0c0c14]/95 px-3 pb-3 pt-4 text-center text-white shadow-[0_18px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
            <div
              className="h-[100px] w-[100px] overflow-hidden rounded-xl bg-white p-0.5"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <p className="mt-2.5 text-sm font-semibold leading-snug">{words.shortTitle}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-white/55">{words.shortSub}</p>
            <a
              href={webAppUrl(cardTag)}
              data-app-cta={cardSrc}
              target="_blank"
              rel="noopener"
              className="mt-1.5 inline-block text-xs font-semibold text-[#F5AF19] hover:text-white transition-colors"
            >
              {words.shortWeb} &rarr;
            </a>
            {close}
          </div>
        </aside>
      );
    }
    return (
      <aside
        aria-label={words.label}
        data-app-card="full"
        lang={spanish ? postLang ?? undefined : undefined}
        style={font}
        className={`fixed bottom-5 right-5 z-40 w-[23rem] max-w-[calc(100vw-2.5rem)] transition-all duration-500 ease-out ${slide}`}
      >
        <div className="relative flex items-center gap-4 rounded-2xl border border-white/[0.1] bg-[#0c0c14]/95 p-3.5 pr-4 text-white shadow-[0_18px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
          <div
            className="h-[92px] w-[92px] flex-shrink-0 overflow-hidden rounded-xl bg-white p-0.5"
            dangerouslySetInnerHTML={{ __html: qr }}
          />
          <div className="min-w-0">
            <p className="text-[15px] font-semibold leading-snug">{words.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-white/55">{words.sub}</p>
            <a
              href={webAppUrl(cardTag)}
              data-app-cta={cardSrc}
              target="_blank"
              rel="noopener"
              className="mt-2 inline-block text-sm font-semibold text-[#F5AF19] hover:text-white transition-colors"
            >
              {words.web} &rarr;
            </a>
          </div>
          {close}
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

  // While IPHONE_WEB_FIRST is on, an iPhone's bar leads with the web app,
  // credited to "bar_<page>" like the store badge, and keeps the App Store as
  // a small link beside it.
  if (platform === 'ios' && IPHONE_WEB_FIRST) {
    const barSrc = srcTag('bar', page);
    return (
      <>
        <div aria-hidden className="h-24" style={{ backgroundColor: '#07070d' }} />
        <aside
          aria-label="Join Tatulogue free"
          style={{ ...font, paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
          className={`fixed inset-x-0 bottom-0 z-40 px-3 transition-all duration-500 ease-out ${slide}`}
        >
          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.1] bg-[#0c0c14]/95 p-2.5 pl-3 text-white shadow-[0_12px_40px_-8px_rgba(0,0,0,0.9)] backdrop-blur-xl">
            <img src="/images/qr-logo.png" alt="" width={40} height={40} className="h-10 w-10 flex-shrink-0 rounded-[10px]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-tight">Tatulogue is free</p>
              <p className="truncate text-xs text-white/55">
                On the web &middot;{' '}
                <a href={appStoreUrl(barSrc)} data-app-cta="app_bar" className="underline underline-offset-2">
                  or App Store
                </a>
              </p>
            </div>
            <a
              href={webAppUrl(tag, barSrc)}
              data-app-cta="app_bar"
              className="flex-shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #F48D17, #F12711)' }}
            >
              Join free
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

  // The bar's button is this page's store badge, App Store on iPhone and
  // Google Play elsewhere, both counted as "bar_<page>".
  const storeHref = platform === 'ios' ? appStoreUrl(srcTag('bar', page)) : playStoreUrl(srcTag('bar', page));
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
