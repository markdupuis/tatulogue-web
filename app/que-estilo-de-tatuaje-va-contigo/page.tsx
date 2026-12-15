import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { webAppUrl } from '@/lib/appLinks';
import { jsonLd } from '@/lib/cities';
import {
  APP_CC,
  QUESTIONS_ES,
  QUIZ_EN_PATH,
  QUIZ_EN_URL,
  QUIZ_ES_SHARE_IMAGE,
  QUIZ_ES_SRC,
  QUIZ_ES_URL,
  RESULTS_ES,
  RESULT_SLUGS_ES,
  SHARE_CARD,
  SITE_URL,
  appHrefEs,
  resultPathEs,
} from '@/lib/styleQuizEs';
import TestDeEstilo from './TestDeEstilo';

// The Spanish (Mexico) tattoo style quiz, for tattoo fans in Mexico. The
// English quiz is /tattoo-style-quiz; the two name each other with hreflang,
// and score the same answers the same way (lib/styleQuizEs.js uses the English
// quiz's points). Everything inside <article lang="es-MX"> reads in Spanish,
// and the site's app bar picks that up: the Spanish phone banner and the
// Spanish desktop QR card. The footer stays English, as on the other Spanish
// pages.

// The /app smart link's src for every app link on this page (src/worker.js
// logs it in app_link_visits); cc=mx opens the Mexican App Store on iPhones.
// Each result's own page uses its own src (resultSrcEs in lib/styleQuizEs.js).
const SRC = QUIZ_ES_SRC;
const APP_HREF = appHrefEs(SRC);
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const TITLE = '¿Qué estilo de tatuaje va contigo? Test gratis de 7 preguntas | Tatulogue';
const DESCRIPTION =
  'Siete preguntas rápidas sobre líneas, color, tamaño y vibra, y te decimos qué estilo de tatuaje va contigo, qué es y cómo encontrar a un tatuador que lo haga. Gratis, sin registro y sin IA.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: QUIZ_ES_URL,
    languages: { 'en-US': QUIZ_EN_URL, 'es-MX': QUIZ_ES_URL, 'x-default': QUIZ_EN_URL },
  },
  openGraph: {
    title: '¿Qué estilo de tatuaje va contigo? Haz el test',
    description: DESCRIPTION,
    url: QUIZ_ES_URL,
    siteName: 'Tatulogue',
    type: 'website',
    locale: 'es_MX',
    images: [{ url: `${SITE_URL}${QUIZ_ES_SHARE_IMAGE}`, ...SHARE_CARD, alt: '¿Qué estilo de tatuaje va contigo? Un test gratis de Tatulogue' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '¿Qué estilo de tatuaje va contigo? Haz el test',
    description: DESCRIPTION,
    images: [`${SITE_URL}${QUIZ_ES_SHARE_IMAGE}`],
  },
};

function breadcrumbSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Test de estilo de tatuaje', item: QUIZ_ES_URL },
    ],
  };
}

function pageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: '¿Qué estilo de tatuaje va contigo? Test',
    description: DESCRIPTION,
    url: QUIZ_ES_URL,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'MXN' },
    inLanguage: 'es-MX',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
  };
}

const CTA_LABELS = {
  downloadOn: 'Descárgala en el',
  getItOn: 'Disponible en',
  orWeb: 'O únete en la web',
  scan: 'Escanea con tu celular',
};

export default function QueEstiloDeTatuajeVaContigoPage() {
  const web = webAppUrl({ medium: 'quiz_tool_es', campaign: SRC }, SRC);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(pageSchema()) }} />

      <SiteHeader source={SRC} webHref={web} appCc="mx" lang="es-MX" />

      {/* data-app-bar-avoid: the desktop app card (AppBar) keeps clear of this page's columns. */}
      <article lang="es-MX" data-app-bar-avoid>
        <section className="relative overflow-hidden pt-28 sm:pt-32 pb-10 border-b border-white/8">
          <div
            className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
            aria-hidden
          />
          <div className="relative max-w-5xl mx-auto px-6">
            <nav aria-label="Ruta" className="mb-6 text-xs text-white/45">
              <Link href="/" className="hover:text-white">Tatulogue</Link>
              <span className="mx-2">/</span>
              <span className="text-white/70">Test de estilo de tatuaje</span>
            </nav>
            <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">TEST GRATIS · SIN IA</p>
            <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
              ¿Qué estilo de tatuaje va contigo?
            </h1>
            <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
              {QUESTIONS_ES.length} preguntas rápidas sobre las líneas, el color, el tamaño y la vibra que te gustan. Te
              decimos qué estilo va contigo, qué es y cómo encontrar a quien lo tatúe. Luego comparte tu resultado y mira
              qué les sale a tus amigos.
            </p>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-6 py-12 space-y-16">
          <section aria-label="Test" className="max-w-3xl">
            <TestDeEstilo />
          </section>

          {/* The styles */}
          <section aria-labelledby="estilos">
            <h2 id="estilos" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Los {RESULT_SLUGS_ES.length} estilos que te pueden salir
            </h2>
            <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
              Cada resultado es un estilo que puedes elegir en el filtro de estilos de la app de Tatulogue. Toca uno para
              ver qué es y qué preguntarle a tu tatuador.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {RESULT_SLUGS_ES.map(slug => (
                <li key={slug} className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
                  <Link href={resultPathEs(slug)} className="font-display text-lg font-black tracking-tight tl-hover-warm transition-colors">
                    {RESULTS_ES[slug].short}
                  </Link>
                  <p className="text-sm text-white/60 leading-snug mt-1">{RESULTS_ES[slug].tagline}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* How it works */}
          <section aria-labelledby="como" className="max-w-3xl">
            <h2 id="como" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Cómo elige el test tu estilo
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                Sin IA y sin guardar nada. Cada respuesta les da puntos a los estilos con los que encaja: las líneas gruesas
                cuentan para tradicional y blackwork, una cara cuenta para retrato, y las sombras suaves en gris para negro
                y gris y realismo. El estilo con más puntos es tu resultado. Tus respuestas se quedan en tu navegador; en el
                link que compartes solo va el resultado.
              </p>
              <p>
                Es un punto de partida, no una regla. Casi todos los tatuadores trabajan más de un estilo, y la mejor forma
                de decidir es ver trabajo ya sanado que te encante. Para planear lo demás, revisa nuestro{' '}
                <Link href="/donde-duele-mas-tatuarse" className={ACCENT}>
                  mapa del dolor
                </Link>
                , la{' '}
                <Link href="/proceso-de-cicatrizacion-de-un-tatuaje" className={ACCENT}>
                  línea de tiempo de cicatrización
                </Link>
                , el{' '}
                <Link href="/significado-de-los-tatuajes" className={ACCENT}>
                  significado de los tatuajes
                </Link>
                ,{' '}
                <Link href="/blog/cuanto-cuesta-un-tatuaje-en-mexico" className={ACCENT}>
                  cuánto cuesta un tatuaje en México
                </Link>{' '}
                y la{' '}
                <Link href="/calculadora-de-precio-de-tatuajes" className={ACCENT}>
                  calculadora de precio de tatuajes
                </Link>
                .
              </p>
              <p>
                Es el mismo test que nuestra versión en inglés, con las mismas preguntas y los mismos puntos. In English:{' '}
                <Link href={QUIZ_EN_PATH} className={ACCENT} hrefLang="en">
                  tattoo style quiz
                </Link>
                .
              </p>
              <p>
                <a href={APP_HREF} data-app-cta="es_test_estilo_buscar" className={`${ACCENT} font-semibold`}>
                  Busca tatuadores por estilo en la app de Tatulogue &rarr;
                </a>
              </p>
            </div>
          </section>
        </div>

        {/* App call-out */}
        <section data-app-bar-yield="" className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
          <div className="max-w-3xl mx-auto px-6">
            <AppCta
              tag={{ medium: 'quiz_tool_es', campaign: SRC }}
              src={SRC}
              placement={SRC}
              qrSrc={SRC}
              appStoreCountry={APP_CC}
              labels={CTA_LABELS}
              webHref={web}
              webLabel="Únete gratis en la web"
              heading={<>¿Ya sabes tu estilo? Busca a tu tatuador.</>}
              body="Busca tatuadores por estilo y ubicación, mira su trabajo, sigue a los que te gusten y mándales mensaje para agendar. Gratis en iPhone y Android, y la app está en español."
            />
          </div>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
