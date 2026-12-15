import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { webAppUrl } from '@/lib/appLinks';
import { faqSchema, jsonLd } from '@/lib/cities';
import {
  LEVELS,
  RATING_SOURCES,
  READ_ON,
  SOURCES,
  VOTE_RULE,
  levelOf,
  painFaq,
  rankedSpots,
  readOnWords,
  scoreSpread,
} from '@/lib/painChartEs';
import MapaDelDolor from './MapaDelDolor';
import { paintStyle } from '@/lib/chartColours';

// The Spanish (Mexico) tattoo pain chart, for tattoo fans in Mexico. The
// English chart is /tattoo-pain-chart; the two name each other with hreflang,
// and both show the same levels from the same sources (lib/painChart.js).
// Everything inside <article lang="es-MX"> reads in Spanish, and the site's app
// bar (components/site/AppBar.tsx) picks that up: the Spanish phone banner and
// the Spanish desktop QR card. The header and footer stay English, as on the
// Spanish healing timeline.

const SITE_URL = 'https://tatulogue.com';
const PAIN_PATH = '/donde-duele-mas-tatuarse';
const PAIN_URL = `${SITE_URL}${PAIN_PATH}`;
const EN_URL = `${SITE_URL}/tattoo-pain-chart`;
// The /app smart link's src for every app link on this page (src/worker.js
// logs it in app_link_visits); cc=mx opens the Mexican App Store on iPhones.
const SRC = 'es_dolor_tatuaje_mx';
const APP_HREF = `/app?src=${SRC}&cc=mx`;
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const TITLE = '¿Dónde duele más tatuarse? Mapa del dolor del tatuaje por zona | Tatulogue';
const DESCRIPTION =
  'Mapa del dolor del tatuaje, gratis: toca una zona del cuerpo y mira qué tanto suele doler y por qué, de las zonas que más duelen a las menos dolorosas. Con cinco tablas de dolor publicadas. Sin IA.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: PAIN_URL,
    languages: { 'en-US': EN_URL, 'es-MX': PAIN_URL, 'x-default': EN_URL },
  },
  openGraph: {
    title: 'Mapa del dolor del tatuaje: toca una zona y ve cuánto duele',
    description: DESCRIPTION,
    url: PAIN_URL,
    siteName: 'Tatulogue',
    type: 'website',
    locale: 'es_MX',
  },
};

function breadcrumbSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Dónde duele más tatuarse', item: PAIN_URL },
    ],
  };
}

function pageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Mapa del dolor del tatuaje por zona',
    description: DESCRIPTION,
    url: PAIN_URL,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'MXN' },
    dateModified: READ_ON,
    inLanguage: 'es-MX',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
  };
}

function printedScore(id: string): string {
  const spot = rankedSpots().find(s => s.id === id);
  const sp = spot ? scoreSpread(spot) : null;
  if (!sp) return '';
  return sp.low === sp.high ? `${sp.low}/10` : `${sp.low} a ${sp.high}/10`;
}

const CTA_LABELS = {
  downloadOn: 'Descárgala en el',
  getItOn: 'Disponible en',
  orWeb: 'O únete en la web',
  scan: 'Escanea con tu celular',
};

export default function DondeDueleMasTatuarsePage() {
  const faq = painFaq();
  const web = webAppUrl({ medium: 'pain_tool_es', campaign: SRC }, SRC);
  const ranked = rankedSpots();
  const readOn = readOnWords();

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(pageSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faq)) }} />

      <SiteHeader source={SRC} webHref={web} appCc="mx" lang="es-MX" />

      {/* data-app-bar-avoid: the desktop app card (AppBar) keeps clear of this page's columns. */}
      <article lang="es-MX" data-app-bar-avoid>
        {/* Hero */}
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
              <span className="text-white/70">Dónde duele más tatuarse</span>
            </nav>
            <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">HERRAMIENTA GRATIS · SIN IA</p>
            <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
              ¿Dónde duele más tatuarse? Mapa del dolor por zona
            </h1>
            <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
              ¿Cuánto te va a doler tu tatuaje? Toca una zona del cuerpo para ver qué tanto suele doler y por qué: hueso
              bajo la piel, terminaciones nerviosas, piel delgada o grasa que amortigua. Cada nivel sale de hasta cinco
              tablas de dolor de tatuajes publicadas, que leímos el <time dateTime={READ_ON}>{readOn}</time>. Todas están
              en inglés y con su link abajo. El dolor cambia de persona a persona, así que tómalo como una guía.
            </p>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-6 py-12 space-y-16">
          <section aria-label="Mapa del dolor">
            <MapaDelDolor appHref={APP_HREF} />
          </section>

          {/* Full table */}
          <section aria-labelledby="por-zona">
            <h2 id="por-zona" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Zonas del cuerpo donde más duele un tatuaje, y donde menos
            </h2>
            <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
              Todas las zonas del mapa en una sola tabla, de la que más duele a la que menos. La última columna muestra
              los números sobre 10 que dan Removery y Zensa, donde califican la zona; las otras tres fuentes solo
              ordenan las zonas en grupos.
            </p>
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03] text-left text-white/55">
                  <tr>
                    <th className="px-4 py-3 font-medium">Zona</th>
                    <th className="px-4 py-3 font-medium">Nivel</th>
                    <th className="px-4 py-3 font-medium">Fuentes que la califican</th>
                    <th className="px-4 py-3 font-medium">Números que dan</th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.map(s => {
                    const l = levelOf(s);
                    return (
                      <tr key={s.id} className="border-t border-white/[0.06]">
                        <td className="px-4 py-3 font-semibold">{s.label}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-block w-2.5 h-2.5 rounded-full mr-2 align-middle" style={paintStyle(l.paint)} aria-hidden />
                          {l.label}
                        </td>
                        <td className="px-4 py-3 text-white/60 tabular-nums">
                          {s.ratings.length} de {RATING_SOURCES.length}
                        </td>
                        <td className="px-4 py-3 text-white/60 tabular-nums whitespace-nowrap">{printedScore(s.id) || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Why */}
          <section aria-labelledby="por-que" className="max-w-3xl">
            <h2 id="por-que" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Por qué unas zonas duelen más que otras
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                Las fuentes coinciden en las razones, aunque no siempre en las zonas.{' '}
                <a href={SOURCES.healthline.href} hrefLang="en" target="_blank" rel="noopener" className={ACCENT}>
                  Healthline
                </a>{' '}
                lo resume así: los lugares que más duelen son los que tienen menos grasa, más terminaciones nerviosas y la
                piel más delgada, y las zonas huesudas suelen doler mucho. Las que duelen menos tienen algo de grasa,
                pocas terminaciones nerviosas y no están cerca del hueso.
              </p>
              <ul className="space-y-2 list-disc pl-5 marker:text-white">
                <li>
                  <strong className="text-white">Hueso justo debajo de la piel.</strong> Costillas, columna, codos,
                  espinillas, tobillos, manos y pies: hay poco entre la aguja y el hueso.
                </li>
                <li>
                  <strong className="text-white">Terminaciones nerviosas.</strong> La axila, la ingle, la parte interna del
                  brazo, la parte interna de la muñeca y la parte de atrás de la rodilla tienen muchas, dicen las fuentes.
                </li>
                <li>
                  <strong className="text-white">Piel delgada.</strong> La parte interna de los brazos, las muñecas, las
                  espinillas y los pies tienen la piel delgada; la espalda la tiene bastante gruesa, y en parte por eso sale
                  baja.
                </li>
                <li>
                  <strong className="text-white">Amortiguación.</strong> La grasa y el músculo amortiguan la aguja. La parte
                  externa del muslo, la parte externa del brazo, el hombro y el antebrazo salen bajos por eso.
                </li>
              </ul>
            </div>
          </section>

          {/* What else changes it */}
          <section aria-labelledby="que-mas" className="max-w-3xl">
            <h2 id="que-mas" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Qué más cambia cuánto te duele
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                La zona es solo una parte. En un{' '}
                <a href={SOURCES.witkos.href} hrefLang="en" target="_blank" rel="noopener" className={ACCENT}>
                  estudio de 2020 con 1,092 adultos tatuados
                </a>
                , lo que aumentó el dolor durante el tatuaje fue un mayor nivel de estudios, el tiempo, el nivel de estrés
                y haber tomado analgésicos antes de la sesión. Los autores también incluyen
                el sangrado, aunque ese resultado quedó en el límite (p = 0.052). Mujeres y hombres reportaron el mismo
                dolor durante el tatuaje; las mujeres reportaron más después.
              </p>
              <p>
                Healthline agrega tu propia tolerancia al dolor, y que quienes ya tienen tatuajes pueden tener un umbral
                de dolor a la presión más alto. Un tatuador de mano pesada puede hacer que duela más, sombrear con varias
                agujas a la vez suele doler más que una sola línea, y distraerte ayuda.
              </p>
              <p>
                Para el día de la cita, Zensa dice que llegues después de dormir bien toda la noche y de hacer una comida
                completa, Removery que tomes descansos en una sesión larga, y Removery, Zensa y Kingpin dicen que no tomes alcohol: Removery
                y Zensa porque puede hacer la sangre más líquida, Kingpin porque puede aumentar el sangrado. Algunos
                locales de tatuaje ofrecen crema anestésica para ponerse en la piel antes de tatuar, comenta Kingpin.
                Nuestro consejo: pregúntale a tu tatuador antes de usar cualquiera. La molestia y la hinchazón pueden durar hasta una semana, dice Medical News Today; si el dolor
                sigue o empeora, ve al médico. Para lo que sigue, revisa nuestra{' '}
                <Link href="/proceso-de-cicatrizacion-de-un-tatuaje" className={ACCENT}>
                  línea de tiempo de cicatrización, día por día
                </Link>{' '}
                y la guía de{' '}
                <Link href="/blog/cuidados-de-un-tatuaje-nuevo" className={ACCENT}>
                  cuidados de un tatuaje nuevo
                </Link>
                .
              </p>
            </div>
          </section>

          {/* Method */}
          <section aria-labelledby="como" className="max-w-3xl">
            <h2 id="como" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Cómo sacamos los niveles
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                Sin IA y sin una encuesta propia. El {readOn} leímos cinco tablas de dolor de tatuajes publicadas, todas
                en inglés, y anotamos cómo califica cada una cada zona, tal como aparece en su página. Dos dan un número sobre 10;
                tres solo ordenan las zonas en grupos. Luego cada calificación se vuelve un voto:
              </p>
              <ol className="space-y-2 list-decimal pl-5 marker:text-white">
                <li>
                  <strong className="text-white">Números.</strong> Menos de {VOTE_RULE.middleFrom} sobre 10 es un voto
                  bajo, de {VOTE_RULE.middleFrom} a 7 un voto medio, y {VOTE_RULE.higherFrom} o más un voto alto. Un rango
                  como 7-8 cuenta por su punto medio.
                </li>
                <li>
                  <strong className="text-white">Grupos.</strong> El grupo menos doloroso de una página es un voto bajo, su
                  grupo más doloroso un voto alto, y un grupo intermedio un voto medio.
                </li>
                <li>
                  <strong className="text-white">Nivel.</strong> El nivel de la zona es el punto medio (la mediana) de sus
                  votos, así que donde varias tablas califican una zona, una calificación rara no la puede jalar. Con un
                  número par de votos puede caer entre dos escalones, y por eso hay {LEVELS.length} niveles, de{' '}
                  {LEVELS[0].label.toLowerCase()} a {LEVELS[LEVELS.length - 1].label.toLowerCase()}.
                </li>
              </ol>
              <p>
                Kingpin califica &ldquo;Thighs&rdquo; (muslos) y &ldquo;Upper Arm&rdquo; (parte de arriba del brazo) completos; los contamos
                para la parte externa del muslo y del brazo, porque las otras fuentes califican aparte la parte interna, y
                más alto. Al tocar una zona ves lo que dice cada fuente con sus propias palabras, y si las fuentes no
                coinciden o si solo una califica la zona. Es el mismo mapa que nuestra versión en inglés, con los mismos
                niveles. In English:{' '}
                <Link href="/tattoo-pain-chart" className={ACCENT} hrefLang="en">
                  tattoo pain chart
                </Link>
                .
              </p>
            </div>
          </section>

          {/* Find an artist */}
          <section aria-labelledby="tatuador" className="max-w-3xl">
            <h2 id="tatuador" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              ¿Ya elegiste la zona? Busca a tu tatuador
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                Un buen tatuador hace más llevadera una zona difícil: sabe cuánto trabajar antes de un descanso y cómo va
                a quedar el diseño ahí. Pregúntale por la zona antes de agendar tu cita.
              </p>
              <p>
                En Tatulogue buscas tatuadores por estilo y ubicación y ves su trabajo. La app es gratis y está en
                español. La comunidad en México apenas empieza, así que si tu tatuador todavía no está, pásale{' '}
                <Link href="/app-para-tatuadores" className={ACCENT}>
                  esta página para tatuadores
                </Link>
                . Para el presupuesto, mira{' '}
                <Link href="/blog/cuanto-cuesta-un-tatuaje-en-mexico" className={ACCENT}>
                  cuánto cuesta un tatuaje en México
                </Link>
                , con precios en pesos, o usa la{' '}
                <Link href="/tattoo-cost-calculator?region=mx" className={ACCENT}>
                  calculadora de precio en modo México
                </Link>{' '}
                (por ahora en inglés, con precios en pesos). ¿Todavía no decides el estilo? Haz nuestro{' '}
                <Link href="/que-estilo-de-tatuaje-va-contigo" className={ACCENT}>
                  test de estilo de tatuaje
                </Link>
                .
              </p>
              <p>
                <a href={APP_HREF} data-app-cta="es_dolor_buscar" className={`${ACCENT} font-semibold`}>
                  Busca a tu tatuador en la app de Tatulogue &rarr;
                </a>
              </p>
            </div>
          </section>

          {/* FAQ */}
          <section aria-labelledby="preguntas" className="max-w-3xl">
            <h2 id="preguntas" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-6">
              Preguntas frecuentes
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

          {/* Sources */}
          <section aria-labelledby="fuentes" className="max-w-4xl">
            <h2 id="fuentes" className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">
              Fuentes, todas en inglés y leídas el {readOn}
            </h2>
            <ul className="space-y-2 text-sm text-white/60">
              {Object.entries(SOURCES).map(([id, s]) => (
                <li key={id}>
                  <a href={s.href} hrefLang={s.lang} target="_blank" rel="noopener" className={ACCENT}>
                    {s.name}
                  </a>
                  , &ldquo;{s.title}&rdquo; · {s.kind} · {s.dated} · {s.scale}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-white/40 leading-relaxed">
              Donde una página se contradice, lo decimos: Removery pone el esternón (8 de 10) entre sus zonas menos
              dolorosas y las rodillas (también 8) entre las más dolorosas. Zensa vende crema anestésica. Este mapa es una
              guía hecha con fuentes publicadas, no un consejo médico. ¿Algo está mal o desactualizado? Avísanos en
              nuestra{' '}
              <Link href="/contact" className="underline hover:text-white">
                página de contacto
              </Link>
              .
            </p>
          </section>
        </div>

        {/* App call-out; the site's app bar steps aside while it is on screen. */}
        <section data-app-bar-yield="" className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
          <div className="max-w-3xl mx-auto px-6">
            <AppCta
              tag={{ medium: 'pain_tool_es', campaign: SRC }}
              src={SRC}
              placement={SRC}
              qrSrc={SRC}
              appStoreCountry="mx"
              labels={CTA_LABELS}
              webHref={web}
              webLabel="Únete gratis en la web"
              heading={<>¿Ya sabes la zona? Busca a tu tatuador.</>}
              body="Busca tatuadores por estilo y ubicación y mira su trabajo en Tatulogue. Gratis en iPhone y Android, y la app está en español."
            />
          </div>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
