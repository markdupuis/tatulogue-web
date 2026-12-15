import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { faqSchema, jsonLd, styleWords } from '@/lib/cities';
import { artistPath, listName, styleDirectoryArtists } from '@/lib/artistPages';
import {
  STYLES_PATH,
  STYLE_TOTALS,
  getStyle,
  getStyles,
  largestGroupsSentence,
  styleBlogGuide,
  styleBreadcrumbSchema,
  styleCopy,
  styleFaq,
  styleInCities,
  stylePageFor,
  stylePageSchema,
  stylePath,
  styleSrc,
  styleUrl,
  stylesCountedMonth,
  stylesCountedOnIso,
  stylesCountedOnLong,
  type SourcedLine,
  type StyleRecord,
} from '@/lib/styles';

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

export function generateStaticParams() {
  return getStyles().map(s => ({ style: s.slug }));
}

function describe(s: StyleRecord): string {
  const copy = styleCopy(s);
  const start = copy.artistFocus?.summary ?? `${copy.display} tattoos: what the style is, how it holds up and what to ask before you book.`;
  return `${start} ${s.artists} verified artists on Tatulogue do it (${stylesCountedMonth()}).`;
}

export function generateMetadata({ params }: { params: { style: string } }): Metadata {
  const s = getStyle(params.style);
  if (!s) return {};
  const copy = styleCopy(s);
  const title = copy.artistFocus?.title ?? `${copy.display} Tattoos: What the Style Is & Who Does It | Tatulogue`;
  const description = describe(s);
  return {
    title,
    description,
    alternates: { canonical: styleUrl(s) },
    openGraph: {
      title: copy.artistFocus?.heading ?? `${copy.display} tattoos`,
      description,
      url: styleUrl(s),
      siteName: 'Tatulogue',
      type: 'website',
    },
  };
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
      <p className="font-display text-2xl sm:text-3xl font-black tracking-tight">{value}</p>
      <p className="text-xs sm:text-sm text-white/55 leading-snug">{label}</p>
    </div>
  );
}

function Sourced({ line }: { line: SourcedLine }) {
  return (
    <p>
      {line.text}
      {line.source && (
        <>
          {' '}
          <a href={line.source.href} target="_blank" rel="noopener" className={`${ACCENT} text-sm whitespace-nowrap`}>
            {line.source.label} ↗
          </a>
        </>
      )}
    </p>
  );
}

function tagLink(name: string) {
  const page = stylePageFor(name);
  return page ? (
    <Link href={stylePath(page)} className={ACCENT}>
      {styleWords(name)}
    </Link>
  ) : (
    <>{styleWords(name)}</>
  );
}

export default function StylePage({ params }: { params: { style: string } }) {
  const s = getStyle(params.style);
  if (!s) notFound();

  const copy = styleCopy(s);
  const src = styleSrc(s);
  const appHref = smartLinkUrl(src);
  const web = webAppUrl({ medium: 'style_page', campaign: src, content: s.slug }, src);
  const faq = styleFaq(s);
  const cities = styleInCities(s);
  const guide = styleBlogGuide(s);
  const others = getStyles().filter(o => o.slug !== s.slug);
  const listed = styleDirectoryArtists(s.name);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(styleBreadcrumbSchema(s)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(stylePageSchema(s, describe(s))) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faq)) }} />

      <SiteHeader source={src} webHref={web} />

      {/* Hero */}
      <section className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-white/45">
            <Link href="/" className="hover:text-white">Tatulogue</Link>
            <span className="mx-2">/</span>
            <Link href={STYLES_PATH} className="hover:text-white">Tattoo styles</Link>
            <span className="mx-2">/</span>
            <span className="text-white/70">{copy.display}</span>
          </nav>
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">TATTOO STYLES · {copy.display.toUpperCase()}</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            {copy.artistFocus?.heading ?? `${copy.display} tattoos`}
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">{copy.lead}</p>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl">
            <Stat value={s.artists} label={`of ${STYLE_TOTALS.verified_artists} verified artists tag it`} />
            <Stat value={s.artistsWithWork} label="with work posted in the app" />
            <Stat value={s.regions} label="US states and Canadian provinces" />
            <Stat value={s.walkIns} label="say they take walk-ins" />
          </div>
          <p className="mt-3 text-sm text-white/45">
            Counted on <time dateTime={stylesCountedOnIso()}>{stylesCountedOnLong()}</time> from verified artist profiles in
            the Tatulogue app.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={appHref}
              data-app-cta={`${src}_hero`}
              className="tl-btn-energy inline-flex rounded-full px-6 py-3.5 text-sm font-semibold text-black shadow-[0_0_40px_-8px_rgba(244,141,23,0.8)]"
            >
              See {copy.inSentence} work in the app &rarr;
            </a>
            <p className="text-sm text-white/50 max-w-xs">Free on iPhone and Android. A free account (18+) is needed to browse.</p>
          </div>
          <p className="mt-6 text-sm text-white/55">
            Not sure {copy.inSentence} is your style?{' '}
            <Link href="/tattoo-style-quiz" className={`${ACCENT} font-semibold`}>
              Take the 7-question tattoo style quiz &rarr;
            </Link>
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14 space-y-16">
        {/* What it is */}
        <section aria-labelledby="what" className="max-w-3xl">
          <h2 id="what" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            What is a {copy.inSentence} tattoo?
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            {copy.whatItIs.map(l => (
              <Sourced key={l.text.slice(0, 24)} line={l} />
            ))}
            <p className="text-sm text-white/45">Also searched as: {copy.alsoCalled.join(', ')}.</p>
          </div>
        </section>

        {/* How it holds up */}
        <section aria-labelledby="aging" className="max-w-3xl">
          <h2 id="aging" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            How it holds up
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            {copy.aging.map(l => (
              <Sourced key={l.text.slice(0, 24)} line={l} />
            ))}
            <p className="text-sm text-white/45">
              Placement, sun and aftercare matter for every style. Our{' '}
              <Link href="/blog/how-tattoos-age" className={ACCENT}>
                guide to how tattoos age
              </Link>{' '}
              and{' '}
              <Link href="/blog/tattoo-styles-guide-2026" className={ACCENT}>
                tattoo styles guide
              </Link>
              {' '}go further.
              {guide ? (
                <>
                  {' '}Also on the blog:{' '}
                  <Link href={guide.href} className={ACCENT}>
                    {guide.label}
                  </Link>
                  .
                </>
              ) : null}
            </p>
          </div>
        </section>

        {/* Suits */}
        <section aria-labelledby="suits" className="grid gap-5 md:grid-cols-2 max-w-4xl">
          <h2 id="suits" className="sr-only">
            Is {copy.inSentence} right for you?
          </h2>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
            <p className="tl-text-warm text-sm font-semibold mb-1.5">Suits you if</p>
            <p className="text-white/65 text-sm leading-relaxed">{copy.suits}</p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
            <p className="tl-text-warm text-sm font-semibold mb-1.5">Think twice if</p>
            <p className="text-white/65 text-sm leading-relaxed">{copy.thinkTwice}</p>
          </div>
        </section>

        {/* What to ask */}
        <section aria-labelledby="ask" className="max-w-3xl">
          <h2 id="ask" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            What to ask a {copy.inSentence} artist
          </h2>
          <ol className="space-y-3 text-white/70 leading-relaxed list-decimal pl-5 marker:text-white">
            {copy.ask.map(q => (
              <li key={q}>{q}</li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-white/45">
            Ask in your first message, and bring references. Our checklist on{' '}
            <Link href="/blog/how-to-vet-a-tattoo-artist" className={ACCENT}>
              how to vet a tattoo artist
            </Link>{' '}
            covers the rest, and{' '}
            <Link href="/blog/how-much-do-tattoos-cost" className={ACCENT}>
              what tattoos cost
            </Link>{' '}
            helps you go in knowing the numbers. For a range on your own idea, try our{' '}
            <Link href="/tattoo-cost-calculator" className={ACCENT}>
              tattoo cost calculator
            </Link>
            .
          </p>
        </section>

        {/* Who does it on Tatulogue */}
        <section aria-labelledby="who">
          <h2 id="who" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            {copy.display} artists on Tatulogue
          </h2>
          <div className="grid gap-10 md:grid-cols-2">
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                {s.artists} of the {STYLE_TOTALS.verified_artists} verified artists in the app tag {copy.inSentence}, in{' '}
                {s.regions} US states and Canadian provinces. {s.artistsWithWork} of them have work posted, {s.posts} posts
                in all. {largestGroupsSentence(s)}
              </p>
              <p>
                Artists pick their own tags, and most pick several. The ones who tag {copy.inSentence} most often also tag{' '}
                {s.alsoTag.map((t, i) => (
                  <span key={t.name}>
                    {i > 0 ? (i === s.alsoTag.length - 1 ? ' and ' : ', ') : ''}
                    {tagLink(t.name)} ({t.artists})
                  </span>
                ))}
                .
              </p>
            </div>
            {cities.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-white/40 mb-4">
                  In our city pages · {stylesCountedMonth()}
                </p>
                <ul className="space-y-2.5">
                  {cities.map(c => (
                    <li key={c.city.slug} className="flex items-baseline justify-between gap-4 text-sm">
                      <Link href={c.href} className={ACCENT}>
                        Tattoo artists in {c.city.city}, {c.city.state}
                      </Link>
                      <span className="tabular-nums text-white/55 whitespace-nowrap">
                        {c.artists} of {c.city.artists} tag it
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Every verified artist who tags it, with a page on this site */}
        {listed.length > 0 && (
          <section aria-labelledby="artists">
            <h2 id="artists" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Verified {copy.inSentence} tattoo artists
            </h2>
            <p className="text-white/60 leading-relaxed max-w-3xl mb-6">
              Every verified artist who tags {copy.inSentence}, with their town. Each page shows their styles and shop,
              and opens their work in the app. Busiest first, by posts in the app.
            </p>
            <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              {listed.map(a => (
                <li key={a.slug} className="text-white/70">
                  <Link href={artistPath(a)} className={ACCENT}>
                    {listName(a)}
                  </Link>
                  <span className="text-white/45">
                    {' '}
                    · {a.city}, {a.state}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* How to find one */}
        <section aria-labelledby="find" className="max-w-3xl">
          <h2 id="find" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            How to find a {copy.inSentence} artist near you
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              In Tatulogue, open Search, then Advanced Filters, and choose &ldquo;{s.name}&rdquo; under Tattoo Style. Type
              your city under Location and pick it from the list, or tap &ldquo;Artists Near Me&rdquo; to use your
              phone&apos;s location for that search, with a radius you set.
            </p>
            <p>
              Go through each artist&apos;s Portfolio and look for this style done more than once, with healed shots. The
              &ldquo;Verified Artist&rdquo; badge means Tatulogue checked their documents; it doesn&apos;t grade the art.
              Every profile has a Message button, so you can ask about your piece right in the app.{' '}
              {s.walkIns > 0
                ? `${s.walkIns} of the ${s.artists} say they take walk-ins: turn on “Accepts Walk-ins” under Shop Availability in Advanced Filters.`
                : 'None say they take walk-ins yet, so plan to book ahead.'}
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq" className="max-w-3xl">
          <h2 id="faq" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-6">
            Questions people ask
          </h2>
          <dl className="space-y-6">
            {faq.map(item => (
              <div key={item.q}>
                <dt className="font-semibold text-white mb-1.5">{item.q}</dt>
                <dd className="text-white/65 leading-relaxed">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* App call-out */}
      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'style_page', campaign: src, content: s.slug }}
            src={src}
            placement={src}
            qrSrc={src}
            heading={<>Find your {copy.inSentence} artist.</>}
            body={`Filter by ${copy.inSentence}, add your city, go through the work, follow the artists you like and message them to book. Free on iPhone and Android.`}
          />
        </div>
      </section>

      {/* Other styles */}
      <section className="max-w-5xl mx-auto px-6 py-14">
        <h2 className="font-display text-xl font-black tracking-tight mb-4">Other styles</h2>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {others.map(o => (
            <li key={o.slug}>
              <Link href={stylePath(o)} className={ACCENT}>
                {styleCopy(o).display} tattoos
              </Link>
              <span className="text-white/40"> · {o.artists}</span>
            </li>
          ))}
          <li>
            <Link href={STYLES_PATH} className={ACCENT}>
              All styles →
            </Link>
          </li>
        </ul>
        <p className="mt-6 text-xs text-white/40 max-w-3xl leading-relaxed">
          How we count: verified artist profiles in the Tatulogue app that tag {s.name}, as of {stylesCountedOnLong()}.
          Artists still waiting on verification aren&apos;t counted, though some may already show up in the app&apos;s
          search. Style tags are the artists&apos; own. Something off? Tell us on our{' '}
          <Link href="/contact" className="underline hover:text-white">
            contact page
          </Link>
          .
        </p>
      </section>

      <SiteFooter />
    </main>
  );
}
