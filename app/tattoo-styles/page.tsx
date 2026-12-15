import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { jsonLd } from '@/lib/cities';
import {
  STYLES_URL,
  STYLE_THRESHOLD,
  STYLE_TOTALS,
  allStyleCounts,
  getStyles,
  percentOfVerified,
  stylePageFor,
  stylePath,
  styleBreadcrumbSchema,
  styleCopy,
  styleSrc,
  styleUrl,
  stylesCountedMonth,
  stylesCountedOnIso,
  stylesCountedOnLong,
} from '@/lib/styles';
import { styleGuide } from '@/lib/cities';

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';
const ENERGY_GRADIENT = 'linear-gradient(135deg, #F48D17, #F12711)';

const styles = getStyles();
const SRC = styleSrc('index');

const DESCRIPTION = `Tattoo styles explained, with how many verified Tatulogue artists do each: ${styles
  .map(s => `${styleCopy(s).inSentence} (${s.artists})`)
  .join(', ')}. What each looks like and what to ask before you book. Counted ${stylesCountedMonth()}.`;

export const metadata: Metadata = {
  title: 'Tattoo Styles Explained: Find an Artist by Style | Tatulogue',
  description: DESCRIPTION,
  alternates: { canonical: STYLES_URL },
  openGraph: {
    title: 'Tattoo styles, and the artists who do them',
    description: DESCRIPTION,
    url: STYLES_URL,
    siteName: 'Tatulogue',
    type: 'website',
  },
};

const itemList = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Tattoo styles',
  url: STYLES_URL,
  itemListElement: styles.map((s, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: `${styleCopy(s).display} tattoos`,
    url: styleUrl(s),
  })),
};

export default function TattooStylesPage() {
  const web = webAppUrl({ medium: 'style_page', campaign: SRC, content: 'index' }, SRC);
  const all = allStyleCounts();
  const max = all[0]?.artists ?? 1;

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(styleBreadcrumbSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />

      <SiteHeader source={SRC} webHref={web} />

      <section className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">TATTOO STYLES</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Find a tattoo artist by style
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
            Pick the style first, then the artist. Every verified artist on Tatulogue tags the styles they do, from a list
            of {STYLE_TOTALS.style_tags_in_app} in the app. A style gets its own page here once at least {STYLE_THRESHOLD}{' '}
            of our {STYLE_TOTALS.verified_artists} verified artists tag it.
          </p>
          <p className="mt-4 text-sm text-white/45">
            Counted on <time dateTime={stylesCountedOnIso()}>{stylesCountedOnLong()}</time>.
          </p>
          <p className="mt-6">
            <Link
              href="/tattoo-style-quiz"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm text-white/85 transition-colors hover:border-white/35 hover:text-white"
            >
              Not sure yet? Take the 7-question style quiz &rarr;
            </Link>
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14 space-y-14">
        <ul className="grid gap-5 md:grid-cols-3">
          {styles.map(s => {
            const copy = styleCopy(s);
            return (
              <li key={s.slug}>
                <Link
                  href={stylePath(s)}
                  className="group flex h-full flex-col rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 transition-colors hover:border-white/25"
                >
                  <p className="text-xs uppercase tracking-[0.2em] text-white/40 mb-2">
                    {percentOfVerified(s)}% of verified artists
                  </p>
                  <h2 className="font-display text-2xl font-black tracking-tight mb-1 tl-group-warm transition-colors">
                    {copy.display}
                  </h2>
                  <p className="text-white/70 text-sm mb-4">
                    <span className="font-semibold text-white">{s.artists}</span> verified artists ·{' '}
                    {s.artistsWithWork} with work posted
                  </p>
                  <p className="text-white/55 text-sm leading-relaxed mb-4">Suits you if {copy.suits}</p>
                  <p className="mt-auto text-xs text-white/40 leading-relaxed">Also called {copy.alsoCalled.join(', ')}</p>
                </Link>
              </li>
            );
          })}
        </ul>

        <section aria-labelledby="every-style">
          <h2 id="every-style" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Every style our artists tag
          </h2>
          <p className="text-white/60 leading-relaxed max-w-3xl mb-6">
            Most artists tag several styles, so these add up to more than {STYLE_TOTALS.verified_artists}. Styles below{' '}
            {STYLE_THRESHOLD} don&apos;t have a page yet, but you can still filter by any of them in the app.
          </p>
          <ul className="space-y-2.5 max-w-3xl">
            {all.map(st => {
              const page = stylePageFor(st.name);
              const guide = styleGuide(st.name);
              const pct = Math.round((st.artists / max) * 100);
              return (
                <li
                  key={st.name}
                  className="grid grid-cols-[minmax(0,10rem)_1fr_auto] sm:grid-cols-[13rem_1fr_auto] items-center gap-3 text-sm"
                >
                  <span className="truncate text-white/80">
                    {page ? (
                      <Link href={stylePath(page)} className={ACCENT}>
                        {st.name}
                      </Link>
                    ) : guide ? (
                      <Link href={guide.href} className={ACCENT} title={guide.label}>
                        {st.name}
                      </Link>
                    ) : (
                      st.name
                    )}
                  </span>
                  <span className="h-2 rounded-full bg-white/[0.06] overflow-hidden" aria-hidden>
                    <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: ENERGY_GRADIENT }} />
                  </span>
                  <span className="tabular-nums whitespace-nowrap text-white/55 text-right">{st.artists}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="max-w-3xl">
          <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">Not sure what you want yet?</h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              Start with our{' '}
              <Link href="/blog/tattoo-styles-guide-2026" className={ACCENT}>
                tattoo styles guide
              </Link>
              , which covers ten styles and how each tends to age. Then look at a lot of healed work. In Tatulogue, open
              Search, then Advanced Filters, and choose a Tattoo Style. Add your city under Location, or tap &ldquo;Artists
              Near Me&rdquo; and set a radius.
            </p>
            <p>
              Looking for someone close by? See{' '}
              <Link href="/tattoo-artists" className={ACCENT}>
                tattoo artists by city
              </Link>
              , and read{' '}
              <Link href="/blog/how-to-vet-a-tattoo-artist" className={ACCENT}>
                how to vet a tattoo artist
              </Link>{' '}
              before you book.
            </p>
            <p>
              <a href={smartLinkUrl(SRC)} data-app-cta={`${SRC}_text`} className="font-semibold tl-text-warm hover:opacity-75">
                Get the free app and search by style &rarr;
              </a>
            </p>
          </div>
        </section>

        <p className="text-xs text-white/40 max-w-3xl leading-relaxed">
          How we count: verified artist profiles in the Tatulogue app and the style tags they picked, as of{' '}
          {stylesCountedOnLong()}. Artists still waiting on verification aren&apos;t counted. Tattoo artists can sign up in
          the app and send their documents for verification there.
        </p>
      </div>

      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'style_page', campaign: SRC, content: 'index' }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            heading="Search artists by style."
            body="Tatulogue lets you find tattoo artists by style and location, see their work, follow the ones you like and message them. Free on iPhone and Android."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
