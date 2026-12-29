import Link from 'next/link';
import { webAppUrl } from '@/lib/appLinks';
import { headerAppHref, headerButtonText, headerStoreCountry } from '@/lib/headerLink';
import HtmlLang from './HtmlLang';

export const FONT_LINK =
  'https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,300;0,600;0,800;0,900;1,800&family=Space+Grotesk:wght@300;400;500;700&display=swap';

export const SITE_STYLES = `
  .font-display { font-family: 'Archivo', system-ui, sans-serif; }
  .font-body { font-family: 'Space Grotesk', system-ui, sans-serif; }
  .tl-btn-energy { background: linear-gradient(135deg, #F12711, #F5AF19); transition: filter .35s ease; }
  .tl-btn-energy:hover { filter: brightness(1.08) saturate(1.1); }
`;

/**
 * lang is the page's language: a Spanish one ("es", "es-MX") gives the phone
 * button the Mexican App Store (cc=mx) unless appCc says otherwise, and any
 * language but English keeps <html lang> on it during in-site navigation
 * (HtmlLang).
 */
export function SiteHeader({
  source,
  webHref,
  appCc,
  lang,
}: { source?: string; webHref?: string; appCc?: string; lang?: string } = {}) {
  const cc = appCc ?? headerStoreCountry(lang);
  return (
    <header className="fixed top-0 inset-x-0 z-50">
      {lang && !/^en(-|$)/i.test(lang) && <HtmlLang lang={lang} />}
      <div className="backdrop-blur-xl bg-[#07070d]/60 border-b border-white/[0.08]">
        <nav className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="font-display font-black tracking-[-0.04em] text-xl sm:text-2xl">TATULOGUE</Link>
          <div className="hidden md:flex items-center gap-9 text-sm text-white/60">
            <Link href="/for-tattoo-artists" className="hover:text-white transition-colors">For artists</Link>
            <Link href="/blog" className="hover:text-white transition-colors">Articles</Link>
            <Link href="/investors" className="hover:text-white transition-colors">Investors</Link>
            <Link href="/store" className="hover:text-white transition-colors">Store</Link>
            <Link href="/about" className="hover:text-white transition-colors">About</Link>
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
          </div>
          <HeaderJoinButton source={source} webHref={webHref} appCc={cc} lang={lang} />
        </nav>
      </div>
    </header>
  );
}

const HEADER_BTN =
  'tl-btn-energy rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-[0_0_30px_-6px_rgba(241,39,17,0.7)]';

/**
 * The header's call to action. Phones get "Get the app", which goes through the
 * /app smart link (src/worker.js) to the right store; wider screens get "Join
 * free", which opens the web app. Pure markup, so it works on every page,
 * server-rendered or not. appCc picks the App Store country for iPhones
 * (SiteHeader passes "mx" on Spanish pages, like their own app links); without
 * it the link is as before (lib/headerLink.js). lang picks the words: on a
 * Spanish page both buttons read in Spanish (SiteHeader passes its lang).
 */
export function HeaderJoinButton({
  webHref,
  source = 'header',
  appCc,
  lang,
}: { webHref?: string; source?: string; appCc?: string; lang?: string }) {
  const web = webHref ?? webAppUrl({ medium: 'header', campaign: 'header_join' });
  const appHref = headerAppHref(source, appCc);
  const words = headerButtonText(lang);
  return (
    <>
      <a href={appHref} data-app-cta="header" className={`md:hidden ${HEADER_BTN}`}>
        {words.app}
      </a>
      <a href={web} data-app-cta="header" className={`hidden md:inline-block ${HEADER_BTN}`}>
        {words.web}
      </a>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
          <Link href="/" className="font-display font-black tracking-[-0.04em] text-2xl">TATULOGUE</Link>
          <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/50">
            <Link href="/blog" className="hover:text-white transition-colors">Articles</Link>
            <Link href="/for-tattoo-artists" className="hover:text-white transition-colors">For tattoo artists</Link>
            <Link href="/alternative-social-media" className="hover:text-white transition-colors">Alternative social media</Link>
            <Link href="/tattoo-conventions-2027" className="hover:text-white transition-colors">Conventions 2027</Link>
            <Link href="/tattoo-artists" className="hover:text-white transition-colors">Artists by city</Link>
            <Link href="/tattoo-styles" className="hover:text-white transition-colors">Artists by style</Link>
            <Link href="/tattoo-healing-timeline" className="hover:text-white transition-colors">Tattoo healing timeline</Link>
            <Link href="/tattoo-cost-calculator" className="hover:text-white transition-colors">Tattoo cost calculator</Link>
            <Link href="/tattoo-pain-chart" className="hover:text-white transition-colors">Tattoo pain chart</Link>
            <Link href="/tattoo-style-quiz" className="hover:text-white transition-colors">Tattoo style quiz</Link>
            <Link href="/tattoo-meanings" className="hover:text-white transition-colors">Tattoo meanings</Link>
            <Link href="/changelog" className="hover:text-white transition-colors">Changelog</Link>
            <Link href="/investors" className="hover:text-white transition-colors">Investors</Link>
            <Link href="/store" className="hover:text-white transition-colors">Store</Link>
            <Link href="/shop-kit" className="hover:text-white transition-colors">Free shop kit</Link>
            <Link href="/about" className="hover:text-white transition-colors">About</Link>
            <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
          </nav>
        </div>
        <p className="mt-10 text-xs text-white/30">
          &copy; 2026 TATULOGUE. Tattoo culture, education, and the artists shaping it.
        </p>
      </div>
    </footer>
  );
}
