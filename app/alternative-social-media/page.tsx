import type { Metadata } from 'next';
import Link from 'next/link';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FOR_ARTISTS_STYLES } from '@/components/site/ForArtists';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { faqSchema, jsonLd } from '@/lib/cities';
import { SITE_URL, linkParts } from '@/lib/forArtists';
import {
  APPS,
  CHECKED_LABEL,
  CHECKED_ON,
  DESCRIPTION,
  FAQ,
  LEAD,
  OG_TITLE,
  OURS,
  OURS_TITLE,
  PATH,
  PICK,
  PICK_TITLE,
  READ,
  SRC,
  TITLE,
  WHY,
  WHY_TITLE,
} from '@/lib/altSocial';

// "Alternative social media": what it is, who owns the main apps, and where
// TATULOGUE fits. The words and their sources are in lib/altSocial.js.

const URL = `${SITE_URL}${PATH}`;
const IMAGE = '/images/bg-enthusiasts.jpg';
const ACCENT = 'text-[#9db8d4] hover:text-white transition-colors';
const HERO_BTN =
  'tl-btn-energy rounded-full px-7 py-3.5 font-semibold text-white shadow-[0_0_40px_-8px_rgba(241,39,17,0.8)]';
const H2 = 'font-display text-3xl md:text-4xl font-black tracking-tight';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    title: OG_TITLE,
    description: DESCRIPTION,
    url: URL,
    siteName: 'TATULOGUE',
    type: 'website',
    images: [{ url: `${SITE_URL}${IMAGE}` }],
  },
  twitter: { card: 'summary_large_image', title: OG_TITLE, description: DESCRIPTION },
};

const BREADCRUMB = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'TATULOGUE', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Alternative social media', item: URL },
  ],
};

function SmartLink({ href, children }: { href: string; children: React.ReactNode }) {
  return href.startsWith('/') ? (
    <Link href={href} className={ACCENT}>
      {children}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener" className={ACCENT}>
      {children}
    </a>
  );
}

function Rich({ text }: { text: string }) {
  return (
    <>
      {linkParts(text).map((p: { text: string; href?: string }, i: number) =>
        p.href ? (
          <SmartLink key={i} href={p.href}>
            {p.text}
          </SmartLink>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export default function AlternativeSocialMediaPage() {
  const web = webAppUrl({ medium: 'landing_page', campaign: SRC }, SRC);
  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES + FOR_ARTISTS_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(BREADCRUMB) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(FAQ)) }} />

      <SiteHeader source={SRC} webHref={web} />

      <article data-app-bar-avoid>
        <section className="relative overflow-hidden pt-28 sm:pt-36 pb-14 sm:pb-20 border-b border-white/[0.08]">
          <img src={IMAGE} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07070d] via-[#07070d]/80 to-[#07070d]/40" aria-hidden />
          <div className="relative max-w-5xl mx-auto px-6">
            <nav aria-label="Breadcrumb" className="mb-6 text-xs text-white/45">
              <Link href="/" className="hover:text-white">TATULOGUE</Link>
              <span className="mx-2">/</span>
              <span className="text-white/70">Alternative social media</span>
            </nav>
            <h1 className="font-display text-4xl sm:text-5xl md:text-7xl font-black tracking-[-0.035em] leading-[0.95] mb-6 max-w-4xl">
              Alternative social media, and who really owns it
            </h1>
            <div className="space-y-4 max-w-2xl text-white/75 text-base sm:text-lg leading-relaxed">
              {LEAD.map(p => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a href={smartLinkUrl(SRC)} data-app-cta="alt_social_hero" className={`md:hidden inline-block ${HERO_BTN}`}>
                Get TATULOGUE &rarr;
              </a>
              <a href={web} data-app-cta="alt_social_hero" className={`hidden md:inline-block ${HERO_BTN}`}>
                Join TATULOGUE free &rarr;
              </a>
              <a
                href="#compare"
                className="rounded-full border border-white/20 px-7 py-3.5 font-medium text-white/80 hover:border-white/40 hover:text-white transition-colors"
              >
                Compare them
              </a>
            </div>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-6 py-14 sm:py-20 space-y-20">
          <section aria-labelledby="why" className="max-w-3xl">
            <h2 id="why" className={`${H2} mb-5`}>{WHY_TITLE}</h2>
            <div className="space-y-4 text-white/70 text-lg leading-relaxed">
              {WHY.map(p => (
                <p key={p}>
                  <Rich text={p} />
                </p>
              ))}
            </div>
          </section>

          <section id="compare" aria-labelledby="compare-h" className="scroll-mt-24">
            <h2 id="compare-h" className={`${H2} mb-3`}>Alternative social media apps compared</h2>
            <p className="text-white/60 mb-8">
              Checked on <time dateTime={CHECKED_ON}>{CHECKED_LABEL}</time> against the pages linked under each one.
            </p>
            <div className="space-y-4">
              {APPS.map(a => (
                <div key={a.name} className="tl-surface rounded-2xl p-6 sm:p-8">
                  <h3 className="font-display text-2xl font-extrabold tracking-tight">{a.name}</h3>
                  <p className="text-white/75 mt-1 mb-5">{a.bestFor}</p>
                  <dl className="grid gap-5 md:grid-cols-3">
                    {[
                      ['Who owns it', a.owner],
                      ['Who pays for it', a.money],
                      ['What you see', a.feed],
                    ].map(([label, text]) => (
                      <div key={label}>
                        <dt className="text-sm font-semibold text-[#9db8d4] mb-1">{label}</dt>
                        <dd className="text-white/65 leading-relaxed">{text}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/45">
                    <span>Sources:</span>
                    {a.sources.map(s => (
                      <SmartLink key={s.href} href={s.href}>
                        {s.label}
                      </SmartLink>
                    ))}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="pick">
            <h2 id="pick" className={`${H2} mb-8`}>{PICK_TITLE}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {PICK.map(p => (
                <div key={p.title} className="tl-surface rounded-2xl p-6">
                  <h3 className="font-display text-xl font-extrabold tracking-tight mb-2">{p.title}</h3>
                  <p className="text-white/65 leading-relaxed">{p.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="ours" className="max-w-3xl">
            <h2 id="ours" className={`${H2} mb-5`}>{OURS_TITLE}</h2>
            <div className="space-y-4 text-white/70 text-lg leading-relaxed">
              {OURS.map(p => (
                <p key={p}>
                  <Rich text={p} />
                </p>
              ))}
            </div>
          </section>

          <section aria-labelledby="faq" className="max-w-3xl">
            <h2 id="faq" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-6">Questions people ask</h2>
            <dl className="space-y-6">
              {FAQ.map(item => (
                <div key={item.q}>
                  <dt className="font-semibold text-white mb-1.5">{item.q}</dt>
                  <dd className="text-white/65 leading-relaxed">{item.a}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="read" className="max-w-3xl">
            <h2 id="read" className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">Worth a read</h2>
            <ul className="space-y-2">
              {READ.map(r => (
                <li key={r.href}>
                  <Link href={r.href} className={ACCENT}>
                    {r.text} &rarr;
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section data-app-bar-yield="" className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
          <div className="max-w-3xl mx-auto px-6">
            <AppCta
              tag={{ medium: 'landing_page', campaign: SRC }}
              src={SRC}
              placement="alt_social_end"
              qrSrc={SRC}
              webHref={web}
              heading="Social media made for tattoo people."
              body="Follow tattooers, search by style and location, and see work made by people. Free on iPhone, Android and the web."
            />
          </div>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
