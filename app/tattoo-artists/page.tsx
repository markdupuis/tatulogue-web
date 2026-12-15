import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import {
  COUNT_THRESHOLD,
  INDEX_URL,
  TOTALS,
  breadcrumbSchema,
  cityPath,
  cityUrl,
  citySrc,
  countedMonth,
  countedOnIso,
  countedOnLong,
  getCities,
  jsonLd,
  styleWords,
  topStyles,
  townList,
} from '@/lib/cities';

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const cities = getCities();
const SRC = citySrc('index');

const DESCRIPTION = `Verified tattoo artists by city: ${cities
  .map(c => `${c.city} (${c.artists})`)
  .join(', ')}. The styles they do and how to book them. Counted ${countedMonth()}.`;

export const metadata: Metadata = {
  title: 'Tattoo Artists by City: Verified Artists & Styles | Tatulogue',
  description: DESCRIPTION,
  alternates: { canonical: INDEX_URL },
  openGraph: {
    title: 'Tattoo artists by city',
    description: DESCRIPTION,
    url: INDEX_URL,
    siteName: 'Tatulogue',
    type: 'website',
  },
};

const itemList = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Tattoo artists by city',
  url: INDEX_URL,
  itemListElement: cities.map((c, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: `Tattoo artists in ${c.city}, ${c.stateName}`,
    url: cityUrl(c),
  })),
};

export default function TattooArtistsByCityPage() {
  const web = webAppUrl({ medium: 'city_page', campaign: SRC, content: 'index' }, SRC);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />

      <SiteHeader source={SRC} webHref={web} />

      <section className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">TATTOO ARTISTS BY CITY</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Find a tattoo artist in your city
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
            Tatulogue has {TOTALS.verified_artists} verified tattoo artists across {TOTALS.us_states} US states and{' '}
            {TOTALS.canadian_provinces} Canadian provinces. A city gets its own page here once at least{' '}
            {COUNT_THRESHOLD} verified artists work in it or right next to it, so every page has real work to show.
          </p>
          <p className="mt-4 text-sm text-white/45">
            Counted on <time dateTime={countedOnIso()}>{countedOnLong()}</time>.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14 space-y-14">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {cities.map(c => (
            <li key={c.slug}>
              <Link
                href={cityPath(c)}
                className="group flex h-full flex-col rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 transition-colors hover:border-white/25"
              >
                <p className="text-xs uppercase tracking-[0.2em] text-white/40 mb-2">{c.stateName}</p>
                <h2 className="font-display text-2xl font-black tracking-tight mb-1 tl-group-warm transition-colors">
                  {c.city}
                </h2>
                <p className="text-white/70 text-sm mb-4">
                  <span className="font-semibold text-white">{c.artists}</span> verified artists ·{' '}
                  {c.artistsWithWork} with work posted
                </p>
                <p className="text-white/55 text-sm leading-relaxed mb-4">
                  Most tagged: {topStyles(c, 3).map(s => styleWords(s.name)).join(', ')}.
                </p>
                <p className="mt-auto text-xs text-white/40 leading-relaxed">{townList(c)}</p>
              </Link>
            </li>
          ))}
        </ul>

        <section className="max-w-3xl">
          <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">Your city isn&apos;t here yet?</h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              You can search any city in the app. These pages only cover the cities with enough verified artists to be
              worth a page. In Tatulogue, open Search and type your city, or tap &ldquo;Artists Near Me&rdquo; and set a
              radius. Pick a Tattoo Style to cut the list down to people who do what you want, or start from{' '}
              <Link href="/tattoo-styles" className={ACCENT}>
                tattoo artists by style
              </Link>
              .
            </p>
            <p>
              Before you book anyone, read{' '}
              <Link href="/blog/how-to-find-a-tattoo-artist-near-me" className={ACCENT}>
                how to find a tattoo artist near you
              </Link>{' '}
              and{' '}
              <Link href="/blog/how-to-vet-a-tattoo-artist" className={ACCENT}>
                how to vet a tattoo artist
              </Link>
              . Planning a trip around a show? The{' '}
              <Link href="/tattoo-conventions-2027" className={ACCENT}>
                2027 conventions calendar
              </Link>{' '}
              has every one by month.
            </p>
            <p>
              <a href={smartLinkUrl(SRC)} data-app-cta={`${SRC}_text`} className="font-semibold tl-text-warm hover:opacity-75">
                Get the free app and search your city &rarr;
              </a>
            </p>
          </div>
        </section>

        <p className="text-xs text-white/40 max-w-3xl leading-relaxed">
          How we count: verified artist profiles in the Tatulogue app, by the shop city on their profile, as of{' '}
          {countedOnLong()}. Artists still waiting on verification aren&apos;t counted. Tattoo artists can sign up in the
          app and send their documents for verification there.
        </p>
      </div>

      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'city_page', campaign: SRC, content: 'index' }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            heading="Search any city by style."
            body="Tatulogue lets you find tattoo artists by style and location, see their work, follow the ones you like and message them. Free on iPhone and Android."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
