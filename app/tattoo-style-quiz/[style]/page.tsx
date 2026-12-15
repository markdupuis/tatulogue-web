import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { jsonLd } from '@/lib/cities';
import { STYLE_TOTALS, getStyle, styleCopy, stylePath, stylesCountedOnIso, stylesCountedOnLong } from '@/lib/styles';
import {
  QUIZ_PATH,
  QUIZ_URL,
  RESULTS,
  RESULT_SLUGS,
  SHARE_CARD,
  SITE_URL,
  resultMeta,
  resultSrc,
} from '@/lib/styleQuiz';
import { esResultPathFor, esResultUrlFor } from '@/lib/styleQuizEs';
import ShareResult from '../ShareResult';

// One page per quiz result, at /tattoo-style-quiz/<slug>: the quiz opens it
// on the last answer, and it is the link people share. Its title, description
// and share card (public/images/share/quiz/<slug>.jpg) name the style, so a
// shared result shows what the sharer got. Only styles with a style page get
// one. Kept out of search (noindex, follow): the style pages are the pages to
// rank, and these are for sharing. Each names its Spanish twin
// (/que-estilo-de-tatuaje-va-contigo/<slug-es>) with hreflang, and the twin
// names it back.

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

export function generateStaticParams() {
  return RESULT_SLUGS.filter(slug => getStyle(slug)).map(slug => ({ style: slug }));
}

export function generateMetadata({ params }: { params: { style: string } }): Metadata {
  const meta = resultMeta(params.style);
  if (!meta || !getStyle(params.style)) return {};
  const es = esResultUrlFor(params.style);
  return {
    title: meta.title,
    description: meta.description,
    alternates: es
      ? { canonical: meta.url, languages: { 'en-US': meta.url, 'es-MX': es, 'x-default': meta.url } }
      : { canonical: meta.url },
    robots: { index: false, follow: true },
    openGraph: {
      title: meta.ogTitle,
      description: meta.description,
      url: meta.url,
      siteName: 'Tatulogue',
      type: 'website',
      images: [{ url: meta.image, ...SHARE_CARD, alt: meta.imageAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.ogTitle,
      description: meta.description,
      images: [meta.image],
    },
  };
}

function breadcrumbSchema(slug: string, name: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Tattoo style quiz', item: QUIZ_URL },
      { '@type': 'ListItem', position: 3, name, item: `${QUIZ_URL}/${slug}` },
    ],
  };
}

export default function QuizResultPage({ params }: { params: { style: string } }) {
  const r = RESULTS[params.style];
  const s = getStyle(params.style);
  const meta = resultMeta(params.style);
  if (!r || !s || !meta) notFound();

  const copy = styleCopy(s);
  const src = resultSrc(params.style);
  const appHref = smartLinkUrl(src);
  const web = webAppUrl({ medium: 'quiz_tool', campaign: src, content: params.style }, src);
  const shareText = `My tattoo style is ${r.short}. Which tattoo style suits you?`;
  const others = RESULT_SLUGS.filter(o => o !== params.style && getStyle(o));

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema(params.style, r.short)) }} />

      <SiteHeader source={src} webHref={web} />

      <section data-app-bar-avoid className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-white/45">
            <Link href="/" className="hover:text-white">Tatulogue</Link>
            <span className="mx-2">/</span>
            <Link href={QUIZ_PATH} className="hover:text-white">Tattoo style quiz</Link>
            <span className="mx-2">/</span>
            <span className="text-white/70">{r.short}</span>
          </nav>
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">TATTOO STYLE QUIZ · RESULT</p>
          <h1 className="font-display text-5xl md:text-7xl font-black tracking-tight leading-[0.95] mb-4 max-w-4xl">
            {r.short}
          </h1>
          <p className="font-display text-xl md:text-2xl font-black tracking-tight text-white/85 mb-5 max-w-3xl">{r.tagline}</p>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">{r.blurb}</p>
          <p className="mt-4 text-white/60 max-w-2xl leading-relaxed">Suits you if {copy.suits}</p>

          <div className="mt-8">
            <ShareResult url={meta.url} text={shareText} />
          </div>
          <p className="mt-4 text-sm text-white/55">
            Not your result?{' '}
            <Link href={QUIZ_PATH} className={`${ACCENT} font-semibold`}>
              Take the quiz and find your style &rarr;
            </Link>
          </p>
        </div>
      </section>

      <div data-app-bar-avoid className="max-w-5xl mx-auto px-6 py-12 space-y-14">
        <section aria-labelledby="next" className="max-w-3xl">
          <h2 id="next" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Find a {copy.inSentence} artist
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              {s.artists} of the {STYLE_TOTALS.verified_artists} verified artists in the Tatulogue app tag{' '}
              {copy.inSentence} (counted <time dateTime={stylesCountedOnIso()}>{stylesCountedOnLong()}</time>). Our{' '}
              <Link href={stylePath(s)} className={`${ACCENT} font-semibold`}>
                {copy.display} page
              </Link>{' '}
              covers what the style is, how it holds up and what to ask before you book.
            </p>
            <p>
              In Tatulogue, open Search, then Advanced Filters, and choose &ldquo;{s.name}&rdquo; under Tattoo Style. Add
              your city, go through each artist&apos;s Portfolio for healed work, and use the Message button on their profile
              to ask about your piece.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href={appHref}
                data-app-cta="tool_quiz_result"
                className="tl-btn-energy inline-flex rounded-full px-6 py-3.5 text-sm font-semibold text-black shadow-[0_0_40px_-8px_rgba(244,141,23,0.8)]"
              >
                See {copy.inSentence} work in the app &rarr;
              </a>
              <Link href={stylePath(s)} className={`${ACCENT} text-sm font-semibold`}>
                Read about {copy.inSentence} tattoos &rarr;
              </Link>
            </div>
            <p className="text-sm text-white/45">Free on iPhone and Android. A free account (18+) is needed to browse.</p>
          </div>
        </section>

        <section aria-labelledby="ask" className="max-w-3xl">
          <h2 id="ask" className="font-display text-xl md:text-2xl font-black tracking-tight mb-3">
            What to ask a {copy.inSentence} artist
          </h2>
          <ol className="space-y-2 list-decimal pl-5 text-white/65 leading-relaxed marker:text-white">
            {copy.ask.map(q => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="others">
          <h2 id="others" className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">
            The other results
          </h2>
          <ul className="flex flex-wrap gap-2.5">
            {others.map(o => (
              <li key={o}>
                <Link
                  href={stylePath(getStyle(o)!)}
                  className="inline-flex rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm text-white/80 transition-colors hover:border-white/35 hover:text-white"
                >
                  {RESULTS[o].short}
                </Link>
              </li>
            ))}
          </ul>
          {esResultPathFor(params.style) ? (
            <p className="mt-6 text-sm text-white/45">
              En español:{' '}
              <Link href={esResultPathFor(params.style)!} className="underline hover:text-white" hrefLang="es">
                mi estilo de tatuaje
              </Link>
            </p>
          ) : null}
        </section>
      </div>

      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'quiz_tool', campaign: src, content: params.style }}
            src={src}
            placement={src}
            qrSrc={src}
            heading={<>Find your {copy.inSentence} artist.</>}
            body={`Filter by ${copy.inSentence}, add your city, go through the work, follow the artists you like and message them to book. Free on iPhone and Android.`}
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

