import Link from 'next/link';
import AppCta, { type AppCtaLabels } from '@/components/site/AppCta';
import { webAppUrl } from '@/lib/appLinks';
import { appHref, linkParts } from '@/lib/forArtists';

// The body of the "For tattoo artists" pages: /for-tattoo-artists and the
// Spanish /app-para-tatuadores. Each page renders the header, footer and its
// own <article lang>; this fills the article from its copy (lib/forArtists.js).
//
// Looks: only the site's own styles. The orange-to-amber button is
// SITE_STYLES' tl-btn-energy (components/site/SiteChrome.tsx); the blue-to-violet
// "artist" gradient (#2B5876 to #4E4376) and .tl-surface are the ones the artist
// pages already use (app/artists/[slug]/page.tsx); the hero picture is the home
// page's own "For artists" picture (public/images/bg-artists.jpg).

export const FOR_ARTISTS_STYLES = `
  .tl-text-grad-blue {
    background: linear-gradient(135deg, #4E4376, #2B5876);
    -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .tl-surface { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); }
`;

type Item = { title: string; body: string };
type Read = { href: string; text: string };
export type ForArtistsCopy = {
  lang: string;
  path: string;
  src: string;
  breadcrumb: string;
  kicker: string;
  h1: string;
  lead: string[];
  heroApp: string;
  heroWeb: string;
  heroHow: string;
  mexico?: string;
  getTitle: string;
  get: Item[];
  stepsTitle: string;
  stepsLead: string;
  steps: Item[];
  ownedTitle: string;
  owned: string[];
  readTitle: string;
  read: Read[];
  faqTitle: string;
  faq: { q: string; a: string }[];
  ctaHeading: string;
  ctaBody: string;
  ctaWeb: string;
  otherLang: { label: string; text: string; href: string; hrefLang: string };
};

const ACCENT = 'text-[#9db8d4] hover:text-white transition-colors';
const HERO_BTN =
  'tl-btn-energy inline-block rounded-full px-7 py-3.5 font-semibold text-white shadow-[0_0_40px_-8px_rgba(241,39,17,0.8)]';

function Rich({ text }: { text: string }) {
  return (
    <>
      {linkParts(text).map((p, i) =>
        p.href ? (
          <Link key={i} href={p.href} className={ACCENT}>
            {p.text}
          </Link>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export function forArtistsWebHref(copy: ForArtistsCopy): string {
  return webAppUrl({ medium: 'for_artists', campaign: copy.src }, copy.src);
}

export default function ForArtists({
  copy,
  labels,
  appStoreCountry,
}: {
  copy: ForArtistsCopy;
  labels?: AppCtaLabels;
  appStoreCountry?: string;
}) {
  const app = appHref(copy);
  const web = forArtistsWebHref(copy);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden pt-28 sm:pt-36 pb-14 sm:pb-20 border-b border-white/[0.08]">
        <img
          src="/images/bg-artists.jpg"
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07070d] via-[#07070d]/80 to-[#07070d]/40" aria-hidden />
        <div className="relative max-w-5xl mx-auto px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-white/45">
            <Link href="/" className="hover:text-white">Tatulogue</Link>
            <span className="mx-2">/</span>
            <span className="text-white/70">{copy.breadcrumb}</span>
          </nav>
          <p className="tl-text-grad-blue text-xs sm:text-sm tracking-[0.3em] font-medium mb-5">{copy.kicker}</p>
          <h1 className="font-display text-5xl md:text-7xl font-black tracking-[-0.035em] leading-[0.95] mb-6 max-w-4xl">
            {copy.h1}
          </h1>
          <div className="space-y-4 max-w-2xl text-white/75 text-base sm:text-lg leading-relaxed">
            {copy.lead.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            {/* Phones go to their store through the /app smart link; wider screens open the web app. */}
            <a href={app} data-app-cta="for_artists_hero" className={`md:hidden ${HERO_BTN}`}>
              {copy.heroApp} &rarr;
            </a>
            <a href={web} data-app-cta="for_artists_hero" className={`hidden md:inline-block ${HERO_BTN}`}>
              {copy.heroWeb} &rarr;
            </a>
            <a
              href="#steps"
              className="rounded-full border border-white/20 px-7 py-3.5 font-medium text-white/80 hover:border-white/40 hover:text-white transition-colors"
            >
              {copy.heroHow}
            </a>
          </div>
          {copy.mexico && (
            <p className="mt-8 max-w-2xl rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-relaxed text-white/75">
              {copy.mexico}
            </p>
          )}
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14 sm:py-20 space-y-20">
        {/* What you get */}
        <section aria-labelledby="get">
          <h2 id="get" className="font-display text-3xl md:text-4xl font-black tracking-tight mb-8">
            {copy.getTitle}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {copy.get.map((g) => (
              <div key={g.title} className="tl-surface rounded-2xl p-6 sm:[&:last-child:nth-child(odd)]:col-span-2">
                <h3 className="font-display text-xl font-extrabold tracking-tight mb-2">{g.title}</h3>
                <p className="text-white/65 leading-relaxed">{g.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="steps" aria-labelledby="steps-h" className="scroll-mt-24">
          <h2 id="steps-h" className="font-display text-3xl md:text-4xl font-black tracking-tight mb-3">
            {copy.stepsTitle}
          </h2>
          <p className="text-white/60 mb-8">{copy.stepsLead}</p>
          <ol className="space-y-4">
            {copy.steps.map((s, i) => (
              <li key={s.title} className="flex gap-5 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
                <span
                  className="font-display text-3xl font-black leading-none tl-text-grad-blue shrink-0 w-8"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-extrabold tracking-tight mb-1">{s.title}</h3>
                  <p className="text-white/65 leading-relaxed">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Ownership */}
        <section aria-labelledby="owned" className="max-w-3xl">
          <h2 id="owned" className="font-display text-3xl md:text-4xl font-black tracking-tight mb-4">
            {copy.ownedTitle}
          </h2>
          <div className="space-y-4 text-white/70 text-lg leading-relaxed">
            {copy.owned.map((p) => (
              <p key={p}>
                <Rich text={p} />
              </p>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq" className="max-w-3xl">
          <h2 id="faq" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-6">
            {copy.faqTitle}
          </h2>
          <dl className="space-y-6">
            {copy.faq.map((item) => (
              <div key={item.q}>
                <dt className="font-semibold text-white mb-1.5">{item.q}</dt>
                <dd className="text-white/65 leading-relaxed">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Further reading */}
        <section aria-labelledby="read" className="max-w-3xl">
          <h2 id="read" className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">
            {copy.readTitle}
          </h2>
          <ul className="space-y-2">
            {copy.read.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className={ACCENT}>
                  {r.text} &rarr;
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-white/50">
            {copy.otherLang.label}{' '}
            <Link href={copy.otherLang.href} hrefLang={copy.otherLang.hrefLang} className={ACCENT}>
              {copy.otherLang.text}
            </Link>
          </p>
        </section>
      </div>

      {/* App call-out; the site's app bar steps aside while it is on screen. */}
      <section data-app-bar-yield="" className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'for_artists', campaign: copy.src }}
            src={copy.src}
            placement="for_artists_end"
            qrSrc={copy.src}
            appStoreCountry={appStoreCountry}
            labels={labels}
            webHref={web}
            webLabel={copy.ctaWeb}
            heading={copy.ctaHeading}
            body={copy.ctaBody}
          />
        </div>
      </section>
    </>
  );
}
