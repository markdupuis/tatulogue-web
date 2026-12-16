import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { webAppUrl } from '@/lib/appLinks';
import { getAllPostMeta } from '@/lib/blog';
import { jsonLd } from '@/lib/cities';
import {
  MEANINGS_ES,
  MEANINGS_ES_SRC,
  MEANINGS_ES_URL,
  MEANINGS_EN_URL,
  meaningEsPath,
} from '@/lib/tattooMeaningsEs';

// The Spanish (Mexico) tattoo meanings index, for tattoo fans in Mexico. The
// English index is /tattoo-meanings; the two name each other with hreflang.
// Everything inside <article lang="es-MX"> reads in Spanish, and the site's
// app bar (components/site/AppBar.tsx) picks that up: the Spanish phone
// banner and the Spanish desktop QR card. The header and footer stay English,
// as on the Spanish blog posts; lang="es-MX" on the header sends its phone
// button to the Mexican App Store.

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';
const SRC = MEANINGS_ES_SRC;
// Every app link on this page goes through the /app smart link under SRC;
// cc=mx opens the Mexican App Store on iPhones.
const APP_HREF = `/app?src=${SRC}&cc=mx`;
const SITE_URL = 'https://tatulogue.com';

const posts = new Map(getAllPostMeta('blog').map(p => [p.slug, p]));
// Only list guides whose post exists, so a half-added entry never links to a 404.
const guides = MEANINGS_ES.filter(m => posts.has(m.slug));

const TITLE = 'Significado de los tatuajes: mariposa, rosa y dragón | Tatulogue';
const DESCRIPTION =
  'Qué significa un tatuaje de mariposa, de rosa o de dragón según cada cultura y cada estilo de tatuaje, con la fuente de cada dato. Para fans del tatuaje en México.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: MEANINGS_ES_URL,
    languages: { 'en-US': MEANINGS_EN_URL, 'es-MX': MEANINGS_ES_URL, 'x-default': MEANINGS_EN_URL },
  },
  openGraph: {
    title: 'Significado de los tatuajes, símbolo por símbolo',
    description: DESCRIPTION,
    url: MEANINGS_ES_URL,
    siteName: 'Tatulogue',
    type: 'website',
    locale: 'es_MX',
  },
};

const breadcrumb = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Significado de los tatuajes', item: MEANINGS_ES_URL },
  ],
};

const itemList = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Significado de los tatuajes',
  url: MEANINGS_ES_URL,
  inLanguage: 'es-MX',
  itemListElement: guides.map((g, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: `Significado del tatuaje de ${g.symbol.toLowerCase()}`,
    url: `${SITE_URL}${meaningEsPath(g)}`,
  })),
};

const CTA_LABELS = {
  downloadOn: 'Descárgala en el',
  getItOn: 'Disponible en',
  orWeb: 'O únete en la web',
  scan: 'Escanea con tu celular',
};

export default function SignificadoDeLosTatuajesPage() {
  const web = webAppUrl({ medium: 'meanings_page_es', campaign: SRC, content: 'index' }, SRC);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />

      <SiteHeader source={SRC} webHref={web} lang="es-MX" />

      {/* data-app-bar-avoid: the desktop app card (AppBar) keeps clear of this page's columns. */}
      <article lang="es-MX" data-app-bar-avoid>
        <section className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
          <div
            className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
            aria-hidden
          />
          <div className="relative max-w-5xl mx-auto px-6">
            <nav aria-label="Ruta" className="mb-6 text-xs text-white/45">
              <Link href="/" className="hover:text-white">Tatulogue</Link>
              <span className="mx-2">/</span>
              <span className="text-white/70">Significado de los tatuajes</span>
            </nav>
            <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">SIGNIFICADO DE LOS TATUAJES</p>
            <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
              ¿Qué significa tu tatuaje?
            </h1>
            <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
              El mismo símbolo no dice lo mismo en todos lados. Una rosa tradicional y una rosa fine line no dicen lo
              mismo, y un dragón japonés no es un dragón europeo. Cada guía explica un símbolo por cultura y por estilo
              de tatuaje, con la liga a la fuente de cada dato de historia o mitología.
            </p>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-6 py-14 space-y-14">
          <ul className="grid gap-5 md:grid-cols-2">
            {guides.map(g => {
              const post = posts.get(g.slug)!;
              return (
                <li key={g.slug}>
                  <Link
                    href={meaningEsPath(g)}
                    className="group flex h-full flex-col rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 transition-colors hover:border-white/25"
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-white/40 mb-2">{g.meanings.join(' · ')}</p>
                    <h2 className="font-display text-2xl font-black tracking-tight mb-3 tl-group-warm transition-colors">
                      Tatuaje de {g.symbol.toLowerCase()}: significado
                    </h2>
                    <p className="text-white/60 text-sm leading-relaxed mb-4">{post.description}</p>
                    <p className="mt-auto text-xs text-white/40 leading-relaxed">
                      Estilos: {g.styles.join(', ')} · {post.readTime} min de lectura
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>

          <section className="max-w-3xl">
            <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              El significado vive en el estilo
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                Casi todos los símbolos cargan más de un significado, y el estilo decide cuál se lee. Línea gruesa y pocos
                colores dicen una cosa; una espalda completa japonesa con nubes y olas dice otra. Así que primero elige el
                significado, y luego busca a un tatuador que haga ese símbolo, en ese estilo, cada semana. ¿No sabes qué
                estilo va contigo? Haz nuestro{' '}
                <Link href="/que-estilo-de-tatuaje-va-contigo" className={ACCENT}>
                  test de estilo de tatuaje
                </Link>
                : son siete preguntas.
              </p>
              <p>
                ¿Ya sabes qué te quieres hacer? Revisa{' '}
                <Link href="/blog/cuanto-cuesta-un-tatuaje-en-mexico" className={ACCENT}>
                  cuánto cuesta un tatuaje en México
                </Link>
                , calcula un rango en pesos con nuestra{' '}
                <Link href="/calculadora-de-precio-de-tatuajes" className={ACCENT}>
                  calculadora de precio de tatuajes
                </Link>{' '}
                y, cuando salgas del estudio, revisa los{' '}
                <Link href="/blog/cuidados-de-un-tatuaje-nuevo" className={ACCENT}>
                  cuidados de un tatuaje nuevo
                </Link>{' '}
                y el{' '}
                <Link href="/proceso-de-cicatrizacion-de-un-tatuaje" className={ACCENT}>
                  proceso de cicatrización, día por día
                </Link>
                .
              </p>
              <p>
                <a href={APP_HREF} data-app-cta={`${SRC}_text`} className="font-semibold tl-text-warm hover:opacity-75">
                  Descarga la app gratis y busca tatuador por estilo &rarr;
                </a>
              </p>
            </div>
          </section>

          <p className="text-xs text-white/40 max-w-3xl leading-relaxed">
            Cómo escribimos estas guías: cada dato de historia, mitología o religión liga a la fuente de donde sale, y
            usamos museos, enciclopedias, páginas de gobierno y libros publicados siempre que se puede. Cuando una fuente
            existe en español, ligamos esa; si no, ligamos la página en inglés y lo marcamos. Cuando no encontramos una
            fuente seria para un &ldquo;significado&rdquo; popular, lo decimos. También están en{' '}
            <a href={MEANINGS_EN_URL.replace(SITE_URL, '')} hrefLang="en" className={ACCENT}>
              inglés
            </a>
            .
          </p>
        </div>
      </article>

      <section
        lang="es-MX"
        className="border-t border-b border-white/[0.08] py-14"
        style={{ backgroundColor: '#0c0c14' }}
      >
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'meanings_page_es', campaign: SRC, content: 'index' }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            appStoreCountry="mx"
            labels={CTA_LABELS}
            webHref={web}
            webLabel="Únete gratis en la web"
            heading="¿Ya tienes tu símbolo? Encuentra a tu tatuador."
            body="Busca tatuadores por estilo y ubicación y mira su trabajo en Tatulogue. Gratis en iPhone y Android, y la app está en español."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
