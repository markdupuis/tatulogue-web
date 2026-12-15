import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { webAppUrl } from '@/lib/appLinks';
import { jsonLd } from '@/lib/cities';
import { getStyle, stylePath } from '@/lib/styles';
import {
  APP_CC,
  QUIZ_ES_PATH,
  QUIZ_ES_URL,
  RESULTS_ES,
  RESULT_SLUGS_ES,
  SHARE_CARD,
  SITE_URL,
  appHrefEs,
  enResultPathFor,
  enResultUrlFor,
  resultMetaEs,
  resultPathEs,
  resultSrcEs,
} from '@/lib/styleQuizEs';
import ShareResult from '../../tattoo-style-quiz/ShareResult';

// One page per Spanish quiz result, at /que-estilo-de-tatuaje-va-contigo/<slug>:
// the Spanish quiz opens it on the last answer, and it is the link people
// share. Its title, description and share card
// (public/images/share/quiz-es/<slug>.jpg) name the style in Spanish, so a
// shared result shows what the sharer got. Each one names its English twin
// (/tattoo-style-quiz/<slug>) with hreflang, and the twin names it back. Only
// styles with a style page get one. Kept out of search (noindex, follow), as
// the English results are: these are for sharing.

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const CTA_LABELS = {
  downloadOn: 'Descárgala en el',
  getItOn: 'Disponible en',
  orWeb: 'O únete en la web',
  scan: 'Escanea con tu celular',
};

const SHARE_LABELS = { share: 'Compartir mi resultado', copied: 'Link copiado', copyPrompt: 'Copia este link:' };

export function generateStaticParams() {
  return RESULT_SLUGS_ES.filter(slug => getStyle(RESULTS_ES[slug].en)).map(slug => ({ estilo: slug }));
}

export function generateMetadata({ params }: { params: { estilo: string } }): Metadata {
  const meta = resultMetaEs(params.estilo);
  const r = RESULTS_ES[params.estilo];
  if (!meta || !r || !getStyle(r.en)) return {};
  const en = enResultUrlFor(params.estilo)!;
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: meta.url, languages: { 'en-US': en, 'es-MX': meta.url, 'x-default': en } },
    robots: { index: false, follow: true },
    openGraph: {
      title: meta.ogTitle,
      description: meta.description,
      url: meta.url,
      siteName: 'Tatulogue',
      type: 'website',
      locale: 'es_MX',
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
      { '@type': 'ListItem', position: 2, name: 'Test de estilo de tatuaje', item: QUIZ_ES_URL },
      { '@type': 'ListItem', position: 3, name, item: `${QUIZ_ES_URL}/${slug}` },
    ],
  };
}

export default function ResultadoDelTestPage({ params }: { params: { estilo: string } }) {
  const r = RESULTS_ES[params.estilo];
  const s = r ? getStyle(r.en) : undefined;
  const meta = resultMetaEs(params.estilo);
  if (!r || !s || !meta) notFound();

  const src = resultSrcEs(params.estilo);
  const appHref = appHrefEs(src);
  const web = webAppUrl({ medium: 'quiz_tool_es', campaign: src, content: params.estilo }, src);
  const shareText = `Mi estilo de tatuaje es ${r.short}. ¿Qué estilo de tatuaje va contigo?`;
  const others = RESULT_SLUGS_ES.filter(o => o !== params.estilo && getStyle(RESULTS_ES[o].en));
  // The app shows the Spanish label on a phone in Spanish and the stored English name on one in English.
  const englishName = s.name !== r.name ? s.name : null;

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema(params.estilo, r.short)) }} />

      <SiteHeader source={src} webHref={web} appCc="mx" lang="es-MX" />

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
              <Link href={QUIZ_ES_PATH} className="hover:text-white">Test de estilo de tatuaje</Link>
              <span className="mx-2">/</span>
              <span className="text-white/70">{r.short}</span>
            </nav>
            <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">TEST DE ESTILO DE TATUAJE · RESULTADO</p>
            <h1 className="font-display text-5xl md:text-7xl font-black tracking-tight leading-[0.95] mb-4 max-w-4xl">
              {r.short}
            </h1>
            <p className="font-display text-xl md:text-2xl font-black tracking-tight text-white/85 mb-5 max-w-3xl">{r.tagline}</p>
            <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">{r.blurb}</p>
            <p className="mt-4 text-white/60 max-w-2xl leading-relaxed">Te va si {r.suits}</p>

            <div className="mt-8">
              <ShareResult url={meta.url} text={shareText} labels={SHARE_LABELS} />
            </div>
            <p className="mt-4 text-sm text-white/55">
              ¿No es tu resultado?{' '}
              <Link href={QUIZ_ES_PATH} className={`${ACCENT} font-semibold`}>
                Haz el test y descubre tu estilo &rarr;
              </Link>
            </p>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-6 py-12 space-y-14">
          <section aria-labelledby="tatuador" className="max-w-3xl">
            <h2 id="tatuador" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Busca a tu tatuador de {r.inSentence}
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                En Tatulogue, abre Buscar, luego Filtros avanzados, y elige &ldquo;{r.name}&rdquo; en Estilo de tatuaje
                {englishName ? <> (si tu celular está en inglés, aparece como &ldquo;{englishName}&rdquo;)</> : null}.
                Agrega tu ciudad, revisa el Portafolio de cada tatuador buscando trabajo ya sanado, y usa el botón Mensaje
                de su perfil para preguntarle por tu pieza.
              </p>
              <p>
                La comunidad en México apenas empieza, así que si tu tatuador todavía no está, pásale{' '}
                <Link href="/app-para-tatuadores" className={ACCENT}>
                  esta página para tatuadores
                </Link>
                .
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <a
                  href={appHref}
                  data-app-cta="es_test_estilo_resultado"
                  className="tl-btn-energy inline-flex rounded-full px-6 py-3.5 text-sm font-semibold text-black shadow-[0_0_40px_-8px_rgba(244,141,23,0.8)]"
                >
                  Mira trabajos de {r.inSentence} en la app &rarr;
                </a>
                <Link href={stylePath(s)} className={`${ACCENT} text-sm font-semibold`} hrefLang="en">
                  Más sobre este estilo (en inglés) &rarr;
                </Link>
              </div>
              <p className="text-sm text-white/45">
                Gratis en iPhone y Android, y la app está en español. Necesitas una cuenta gratis (para mayores de 18) para explorar.
              </p>
            </div>
          </section>

          <section aria-labelledby="preguntale" className="max-w-3xl">
            <h2 id="preguntale" className="font-display text-xl md:text-2xl font-black tracking-tight mb-3">
              Qué preguntarle a tu tatuador
            </h2>
            <ol className="space-y-2 list-decimal pl-5 text-white/65 leading-relaxed marker:text-white">
              {r.ask.map(q => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="otros">
            <h2 id="otros" className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">
              Los otros resultados
            </h2>
            <ul className="flex flex-wrap gap-2.5">
              {others.map(o => (
                <li key={o}>
                  <Link
                    href={resultPathEs(o)}
                    className="inline-flex rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm text-white/80 transition-colors hover:border-white/35 hover:text-white"
                  >
                    {RESULTS_ES[o].short}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-white/45">
              In English:{' '}
              <Link href={enResultPathFor(params.estilo)!} className="underline hover:text-white" hrefLang="en">
                my tattoo style is {s.name}
              </Link>
            </p>
          </section>
        </div>

        <section data-app-bar-yield="" className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
          <div className="max-w-3xl mx-auto px-6">
            <AppCta
              tag={{ medium: 'quiz_tool_es', campaign: src, content: params.estilo }}
              src={src}
              placement={src}
              qrSrc={src}
              appStoreCountry={APP_CC}
              labels={CTA_LABELS}
              webHref={web}
              webLabel="Únete gratis en la web"
              heading={<>Encuentra a tu tatuador de {r.inSentence}.</>}
              body={`Filtra por ${r.name}, agrega tu ciudad, mira su trabajo, sigue a los tatuadores que te gusten y mándales mensaje para agendar. Gratis en iPhone y Android.`}
            />
          </div>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
