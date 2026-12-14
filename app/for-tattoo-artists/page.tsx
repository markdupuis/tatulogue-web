import type { Metadata } from 'next';
import InlineStyle from '@/components/site/InlineStyle';
import ForArtists, { FOR_ARTISTS_STYLES, forArtistsWebHref } from '@/components/site/ForArtists';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { faqSchema, jsonLd } from '@/lib/cities';
import { EN, ES_PATH, SITE_URL } from '@/lib/forArtists';

// "For tattoo artists": why and how an artist joins Tatulogue, from the
// owner's own pitch to artists, kept to what the app does today (see
// lib/forArtists.js). The Spanish page is /app-para-tatuadores; the two name
// each other with hreflang.

const URL = `${SITE_URL}${EN.path}`;
const ES_URL = `${SITE_URL}${ES_PATH}`;

export const metadata: Metadata = {
  title: EN.title,
  description: EN.description,
  alternates: {
    canonical: URL,
    languages: { 'en-US': URL, 'es-MX': ES_URL, 'x-default': URL },
  },
  openGraph: {
    title: EN.ogTitle,
    description: EN.description,
    url: URL,
    siteName: 'Tatulogue',
    type: 'website',
    images: [{ url: `${SITE_URL}/images/bg-artists.jpg` }],
  },
  twitter: { card: 'summary_large_image', title: EN.ogTitle, description: EN.description },
};

function breadcrumbSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: EN.breadcrumb, item: URL },
    ],
  };
}

export default function ForTattooArtistsPage() {
  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES + FOR_ARTISTS_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(EN.faq)) }} />

      <SiteHeader source={EN.src} webHref={forArtistsWebHref(EN)} />

      <article data-app-bar-avoid>
        <ForArtists copy={EN} />
      </article>

      <SiteFooter />
    </main>
  );
}
