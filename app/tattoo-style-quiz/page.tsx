import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { jsonLd } from '@/lib/cities';
import { getStyle, stylePath } from '@/lib/styles';
import {
  QUESTIONS,
  QUIZ_SHARE_IMAGE,
  QUIZ_SRC,
  QUIZ_URL,
  RESULTS,
  RESULT_SLUGS,
  SHARE_CARD,
  SITE_URL,
} from '@/lib/styleQuiz';
import { QUIZ_ES_PATH, QUIZ_ES_URL } from '@/lib/styleQuizEs';
import StyleQuiz from './StyleQuiz';

// The /app smart link's src for every app link on this page (src/worker.js
// logs it in app_link_visits). Each result's own page uses its own src
// (resultSrc in lib/styleQuiz.js).
const SRC = QUIZ_SRC;
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const TITLE = 'Which Tattoo Style Suits You? Free 7-Question Quiz | Tatulogue';
const DESCRIPTION = `Seven quick questions about lines, colour, size and vibe, and you get the tattoo style that fits you, with what it is and how to find an artist who does it. Free, no sign-up, no AI.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // The Spanish (Mexico) version is /que-estilo-de-tatuaje-va-contigo.
  alternates: {
    canonical: QUIZ_URL,
    languages: { 'en-US': QUIZ_URL, 'es-MX': QUIZ_ES_URL, 'x-default': QUIZ_URL },
  },
  openGraph: {
    title: 'Which tattoo style suits you? Take the quiz',
    description: DESCRIPTION,
    url: QUIZ_URL,
    siteName: 'Tatulogue',
    type: 'website',
    images: [{ url: `${SITE_URL}${QUIZ_SHARE_IMAGE}`, ...SHARE_CARD, alt: 'Which tattoo style suits you? A free quiz from Tatulogue' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Which tattoo style suits you? Take the quiz',
    description: DESCRIPTION,
    images: [`${SITE_URL}${QUIZ_SHARE_IMAGE}`],
  },
};

function breadcrumbSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Tattoo style quiz', item: QUIZ_URL },
    ],
  };
}

function pageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Which tattoo style suits you? Quiz',
    description: DESCRIPTION,
    url: QUIZ_URL,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
  };
}

export default function TattooStyleQuizPage() {
  const appHref = smartLinkUrl(SRC);
  const web = webAppUrl({ medium: 'quiz_tool', campaign: SRC }, SRC);
  const styles = RESULT_SLUGS.map(slug => ({ slug, r: RESULTS[slug], page: getStyle(slug) })).filter(x => x.page);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(pageSchema()) }} />

      <SiteHeader source={SRC} webHref={web} />

      {/* Hero. data-app-bar-avoid here and on the body: the desktop app card (AppBar) keeps clear of their columns. */}
      <section data-app-bar-avoid className="relative overflow-hidden pt-28 sm:pt-32 pb-10 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-white/45">
            <Link href="/" className="hover:text-white">Tatulogue</Link>
            <span className="mx-2">/</span>
            <span className="text-white/70">Tattoo style quiz</span>
          </nav>
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">FREE QUIZ · NO AI</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Which tattoo style suits you?
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
            {QUESTIONS.length} quick questions about the lines, colour, size and feel you like. You get the style that fits,
            what it is, and where to find artists who do it. Then share your result and see what your friends get.
          </p>
        </div>
      </section>

      <div data-app-bar-avoid className="max-w-5xl mx-auto px-6 py-12 space-y-16">
        <section aria-label="Quiz" className="max-w-3xl">
          <StyleQuiz />
        </section>

        {/* The styles */}
        <section aria-labelledby="styles">
          <h2 id="styles" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            The {styles.length} styles you can get
          </h2>
          <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
            Each result is a style with its own page on Tatulogue: what it is, how it holds up, what to ask an artist,
            and how many verified artists in the app do it.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {styles.map(({ slug, r, page }) => (
              <li key={slug} className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                <Link href={stylePath(page!)} className="font-display text-lg font-black tracking-tight tl-hover-warm transition-colors">
                  {r.short}
                </Link>
                <p className="text-sm text-white/60 leading-snug mt-1">{r.tagline}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* How it works */}
        <section aria-labelledby="how" className="max-w-3xl">
          <h2 id="how" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            How the quiz picks your style
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              No AI and nothing saved. Each answer gives points to the styles it fits: thick lines count for traditional
              and blackwork, a face counts for portrait, soft grey shading for black and grey and realism. The style with
              the most points is your result. Your answers stay in your browser; only the result is in the link you share.
            </p>
            <p>
              It&apos;s a starting point, not a rule. Most artists work in more than one style, and the best way to decide is
              to look at healed work you love. For the rest of the planning, see our{' '}
              <Link href="/tattoo-pain-chart" className={ACCENT}>
                tattoo pain chart
              </Link>
              , the{' '}
              <Link href="/tattoo-cost-calculator" className={ACCENT}>
                tattoo cost calculator
              </Link>{' '}
              and the{' '}
              <Link href="/tattoo-healing-timeline" className={ACCENT}>
                tattoo healing timeline
              </Link>
              .
            </p>
            <p>
              En español:{' '}
              <Link href={QUIZ_ES_PATH} className={ACCENT} hrefLang="es">
                ¿Qué estilo de tatuaje va contigo?
              </Link>
              , the same quiz for Mexico.
            </p>
            <p>
              <a href={appHref} data-app-cta="tool_quiz_find" className={`${ACCENT} font-semibold`}>
                Find artists by style in the Tatulogue app &rarr;
              </a>
            </p>
          </div>
        </section>
      </div>

      {/* App call-out */}
      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'quiz_tool', campaign: SRC }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            heading={<>Know your style? Find your artist.</>}
            body="Filter artists by style, add your city, go through the work, follow the artists you like and message them to book. Free on iPhone and Android."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

