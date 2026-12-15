import type { Metadata } from 'next';
import Link from 'next/link';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import AppCta from '@/components/site/AppCta';
import ShopKitClient from './ShopKitClient';

// /shop-kit: a free, printable kit for tattoo artists and shops (a counter card
// and a poster) whose QR code sends clients into the app through the /app smart
// link, tagged src=shopkit-card / shopkit-poster (or a shop's own tag).
// Every claim here is one the site already makes (About page, home page).

const TITLE = 'Free Tattoo Shop Kit: Printable Counter Card & Poster | Tatulogue';
const DESCRIPTION =
  'A free counter card and poster for tattoo artists and shops. Print it, put it by the till, and your clients scan straight into Tatulogue, the free tattoo app. No AI content.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: 'https://tatulogue.com/shop-kit' },
  openGraph: {
    title: 'Free shop kit for tattoo artists | Tatulogue',
    description: DESCRIPTION,
    url: 'https://tatulogue.com/shop-kit',
    siteName: 'Tatulogue',
    type: 'website',
    images: [{ url: 'https://tatulogue.com/shop-kit/tatulogue-counter-card.png', width: 1200, height: 1800 }],
  },
  twitter: { card: 'summary_large_image', title: 'Free shop kit for tattoo artists | Tatulogue', description: DESCRIPTION },
};

const FOR_CLIENTS = [
  {
    name: 'Find an artist by style',
    detail: 'One-touch search for nearby artists by the style they want, plus filters.',
  },
  {
    name: 'Follow the work',
    detail: 'A feed of work from the artists they follow, and a For You feed that puts nearby artists first.',
  },
  {
    name: 'Bangers and articles',
    detail: 'Short tattoo videos, and articles on tattoo culture organized by topic.',
  },
  {
    name: 'No AI content',
    detail: 'A rule of no AI content. Protect the art, protect the artist.',
  },
];

const FOR_ARTISTS = [
  {
    name: 'Get found without gaming an algorithm',
    detail: 'Discovery puts nearby artists first, so good work gets found by people looking for that style.',
  },
  {
    name: 'Get verified',
    detail: 'Upload your ID and your bloodborne pathogens or business document. Once our team checks them, your profile gets the Verified Artist badge and opens topics just for verified artists.',
  },
  {
    name: 'Free, and built for tattooers',
    detail: 'No cost to join. People over profit: an alternative social app with features designed for tattoo culture.',
  },
];

const STEPS = [
  { n: '1', title: 'Add your shop name', detail: 'Optional. It goes on the bottom line, and gives your code its own tag.' },
  { n: '2', title: 'Download and print', detail: 'Print at actual size (100%). Card stock or photo paper at home, or any print shop.' },
  { n: '3', title: 'Put it where clients wait', detail: 'By the till, on the station mirror, in the window. They scan, the code sends them to the right app store.' },
];

const FAQ = [
  {
    q: 'What does it cost?',
    a: 'Nothing. The files are free to print, and the app is free for clients and artists.',
  },
  {
    q: 'Where does the code go?',
    a: 'To tatulogue.com/app. On an iPhone it opens the App Store, on Android it opens Google Play, and on a computer it shows a page to scan with a phone or join on the web.',
  },
  {
    q: 'What happens to my shop name?',
    a: 'Your browser makes your files. The name is printed on them and goes, as a short tag, into the code’s link. This page doesn’t send or store it.',
  },
  {
    q: 'Can I get a different size or design?',
    a: 'Tell us what would work in your shop.',
    link: { href: '/contact', label: 'Contact us' },
  },
];

export default function ShopKitPage() {
  return (
    <main className="min-h-screen antialiased font-body text-white overflow-x-hidden" style={{ backgroundColor: '#07070d' }}>
      <link href={FONT_LINK} rel="stylesheet" />
      {/* Raw HTML, not a text child: React escapes the CSS's quote marks on the
          server, which breaks hydration (React errors #425, #418, #423). */}
      <style dangerouslySetInnerHTML={{ __html: SITE_STYLES }} />
      <SiteHeader />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div
          className="absolute -top-24 right-[-10rem] w-[36rem] h-[36rem] rounded-full blur-[150px] pointer-events-none"
          style={{ background: 'rgba(244,141,23,0.22)' }}
        />
        <div
          className="absolute bottom-[-12rem] left-[-10rem] w-[32rem] h-[32rem] rounded-full blur-[150px] pointer-events-none"
          style={{ background: 'rgba(43,88,118,0.3)' }}
        />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-32 pb-12 sm:pt-40 sm:pb-16">
          <p className="text-xs tracking-[0.3em] font-medium mb-5 text-white/70">FREE SHOP KIT · FOR ARTISTS</p>
          <h1 className="font-display font-black leading-[0.95] tracking-[-0.035em] text-5xl sm:text-7xl max-w-4xl">
            Put Tatulogue on your counter.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-white/65 leading-relaxed">
            A counter card and a poster, free to print. Your clients scan the code, get the free tattoo app, and find
            artists by style and location. Takes a minute to set up, and costs nothing.
          </p>
          <a
            href="#kit"
            className="mt-8 inline-block tl-btn-energy rounded-full px-7 py-3.5 font-semibold text-black shadow-[0_0_40px_-10px_rgba(244,141,23,0.8)]"
          >
            Get the files &darr;
          </a>
        </div>
      </section>

      {/* ── The kit ── */}
      <section id="kit" className="relative max-w-6xl mx-auto px-5 sm:px-8 py-10 scroll-mt-20">
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.03em] mb-8">Make your kit</h2>
        <ShopKitClient />
      </section>

      {/* ── How to use it ── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.03em] mb-8">Three steps</h2>
        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full tl-btn-energy font-display font-black">
                {s.n}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-white/60 leading-relaxed">{s.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Why ── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16 grid gap-12 lg:grid-cols-2">
        <div>
          <p className="text-xs tracking-[0.3em] font-medium mb-4 text-white/70">WHAT YOUR CLIENTS GET</p>
          <h2 className="font-display font-extrabold text-3xl tracking-[-0.03em] mb-6">A better way to find their next artist</h2>
          <ul className="space-y-5">
            {FOR_CLIENTS.map((f) => (
              <li key={f.name} className="border-l-2 pl-4 [border-image:linear-gradient(180deg,#F48D17,#F12711)_1]">
                <h3 className="font-semibold">{f.name}</h3>
                <p className="mt-1 text-sm text-white/60 leading-relaxed">{f.detail}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs tracking-[0.3em] font-medium mb-4 text-white/70">WHAT&apos;S IN IT FOR YOU</p>
          <h2 className="font-display font-extrabold text-3xl tracking-[-0.03em] mb-6">Your clients, one scan from your work</h2>
          <ul className="space-y-5">
            {FOR_ARTISTS.map((f) => (
              <li key={f.name} className="border-l-2 pl-4 [border-image:linear-gradient(180deg,#2B5876,#000000)_1]">
                <h3 className="font-semibold">{f.name}</h3>
                <p className="mt-1 text-sm text-white/60 leading-relaxed">{f.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="max-w-3xl mx-auto px-5 sm:px-8 py-16">
        <h2 className="font-display font-extrabold text-3xl tracking-[-0.03em] mb-8">Questions</h2>
        <dl className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          {FAQ.map((f) => (
            <div key={f.q} className="py-5">
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-2 text-sm text-white/60 leading-relaxed">
                {f.a}{' '}
                {f.link && (
                  <Link href={f.link.href} className="text-white underline decoration-white/40 hover:decoration-white transition-colors">
                    {f.link.label}
                  </Link>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── Not on it yet ── */}
      <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-24">
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.03] p-8 sm:p-12">
          <AppCta
            tag={{ medium: 'shop_kit', campaign: 'shop_kit_page' }}
            src="shop_kit_page"
            placement="shop_kit_end"
            heading="Not on Tatulogue yet?"
            body="Make your profile before the cards go out, so the clients who scan can find you. Free on iPhone, Android and the web."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
