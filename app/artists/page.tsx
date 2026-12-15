import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { INDEX_PATH, jsonLd } from '@/lib/cities';
import { STYLES_PATH } from '@/lib/styles';
import {
  DIRECTORY_URL,
  SITE_URL,
  artistPath,
  countryName,
  directoryByRegion,
  directoryCountedOn,
  getDirectory,
  listName,
} from '@/lib/artistPages';

// Every verified artist with a page on the site, by state and province, so
// each page is one click from a page search engines already know.

// Links and small accent text are white: the owner's colours are gradients,
// orange to red and blue with black, with black and white; rule 5 of the
// project's brand/colors.md makes small accent text white (no light blue).
// The same as the artist pages (components/site/DirectoryArtistPage.tsx).
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';
const SRC = 'artist_index';

const count = getDirectory().artists.length;
const title = 'Verified Tattoo Artists by State | Tatulogue';
const description = `${count} verified tattoo artists in the US and Canada, by state and city, with their styles and shop. Find one near you and see their work on Tatulogue.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: DIRECTORY_URL },
  openGraph: { title, description, url: DIRECTORY_URL, siteName: 'Tatulogue', type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
};

function longDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

export default function ArtistsIndexPage() {
  const groups = directoryByRegion();
  const web = webAppUrl({ medium: 'artist_index', campaign: SRC }, SRC);
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Verified tattoo artists', item: DIRECTORY_URL },
    ],
  };

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb) }} />

      <SiteHeader source={SRC} webHref={web} />

      <section className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
        <div className="relative max-w-5xl mx-auto px-6">
          <p className="text-xs tracking-[0.3em] font-medium mb-5 text-white/70">VERIFIED TATTOO ARTISTS</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Tattoo artists on Tatulogue, by state
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
            {count} artists whose documents Tatulogue checked, each with their styles, city and shop. Pick one to see
            their page, or browse by{' '}
            <Link href={INDEX_PATH} className={ACCENT}>
              city
            </Link>{' '}
            or{' '}
            <Link href={STYLES_PATH} className={ACCENT}>
              style
            </Link>
            .
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={smartLinkUrl(SRC)}
              data-app-cta={`${SRC}_hero`}
              className="tl-btn-energy inline-flex rounded-full px-6 py-3.5 text-sm font-semibold text-black shadow-[0_0_40px_-8px_rgba(244,141,23,0.8)]"
            >
              See their work in the app &rarr;
            </a>
            <p className="text-sm text-white/50 max-w-xs">Free on iPhone and Android. A free account (18+) is needed to browse.</p>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14">
        <nav aria-label="States and provinces" className="mb-12 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {groups.map(g => (
            <a key={`${g.country}-${g.code}`} href={`#${g.country}-${g.code}`.toLowerCase()} className={ACCENT}>
              {g.region} <span className="text-white/40">{g.artists.length}</span>
            </a>
          ))}
        </nav>
        <div className="space-y-12">
          {groups.map(g => (
            <section key={`${g.country}-${g.code}`} id={`${g.country}-${g.code}`.toLowerCase()} aria-label={g.region} className="scroll-mt-24">
              <h2 className="font-display text-2xl font-black tracking-tight mb-4">
                {g.region}
                <span className="text-white/40 text-base font-medium"> · {countryName(g.country)}</span>
              </h2>
              <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2 text-sm">
                {g.artists.map(a => (
                  <li key={a.slug}>
                    <Link href={artistPath(a)} className={ACCENT}>
                      {listName(a)}
                    </Link>
                    <span className="text-white/45">
                      {' '}
                      · {a.city}
                      {a.styles.length > 0 ? ` · ${a.styles.slice(0, 2).join(', ')}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-12 text-xs text-white/40 max-w-3xl leading-relaxed">
          Artists whose verification passed in the Tatulogue app, as of{' '}
          <time dateTime={directoryCountedOn()}>{longDate(directoryCountedOn())}</time>. Each page shows only what the
          artist shares on their public profile. Is your page wrong, or do you want it taken down? Tell us on our{' '}
          <Link href="/contact" className="underline hover:text-white">
            contact page
          </Link>
          .
        </p>
      </div>

      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'artist_index', campaign: SRC }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            heading={<>Find your artist.</>}
            body="Search by style and city, go through the work, follow the artists you like and message them to book. Free on iPhone and Android."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
