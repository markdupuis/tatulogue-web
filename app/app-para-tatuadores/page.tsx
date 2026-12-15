import type { Metadata } from 'next';
import InlineStyle from '@/components/site/InlineStyle';
import ForArtists, { FOR_ARTISTS_STYLES, forArtistsWebHref } from '@/components/site/ForArtists';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { faqSchema, jsonLd } from '@/lib/cities';
import { EN_PATH, ES, SITE_URL } from '@/lib/forArtists';

// "App para tatuadores": the Spanish (Mexico) page for tattoo artists. The
// English page is /for-tattoo-artists; the two name each other with hreflang.
// Everything inside <article lang="es-MX"> reads in Spanish, and the site's
// app bar (components/site/AppBar.tsx) picks that up. The header and footer
// stay English, as on the other Spanish pages. Every app link carries cc=mx,
// so iPhones open the Mexican App Store.

const URL = `${SITE_URL}${ES.path}`;
const EN_URL = `${SITE_URL}${EN_PATH}`;

export const metadata: Metadata = {
  title: ES.title,
  description: ES.description,
  alternates: {
    canonical: URL,
    languages: { 'en-US': EN_URL, 'es-MX': URL, 'x-default': EN_URL },
  },
  openGraph: {
    title: ES.ogTitle,
    description: ES.description,
    url: URL,
    siteName: 'Tatulogue',
    type: 'website',
    locale: 'es_MX',
    images: [{ url: `${SITE_URL}/images/bg-artists.jpg` }],
  },
  twitter: { card: 'summary_large_image', title: ES.ogTitle, description: ES.description },
};

const CTA_LABELS = {
  downloadOn: 'Descárgala en el',
  getItOn: 'Disponible en',
  orWeb: 'O únete en la web',
  scan: 'Escanea con tu celular',
};

function breadcrumbSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: ES.breadcrumb, item: URL },
    ],
  };
}

function faqEs() {
  return { ...faqSchema(ES.faq), inLanguage: 'es-MX' };
}

export default function AppParaTatuadoresPage() {
  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES + FOR_ARTISTS_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqEs()) }} />

      <SiteHeader source={ES.src} webHref={forArtistsWebHref(ES)} appCc="mx" lang="es-MX" />

      <article lang="es-MX" data-app-bar-avoid>
        <ForArtists copy={ES} labels={CTA_LABELS} appStoreCountry="mx" />
      </article>

      <SiteFooter />
    </main>
  );
}
