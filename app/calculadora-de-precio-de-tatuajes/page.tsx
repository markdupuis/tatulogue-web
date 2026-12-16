import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { webAppUrl } from '@/lib/appLinks';
import { faqSchema, jsonLd } from '@/lib/cities';
import { MEXICO } from '@/lib/costEstimator';
import {
  ANTICIPOS,
  APP_HREF_ES,
  COST_EN_PATH,
  COST_EN_URL,
  COST_ES_SRC,
  COST_ES_URL,
  ESTUDIOS,
  FUENTES,
  MX_READ_ON,
  PRENSA,
  SITE_URL,
  SIZES_ES,
  TARIFAS,
  costFaqEs,
  estimar,
  pesos,
  rango,
  readOnWords,
} from '@/lib/costEstimatorEs';
import CalculadoraDePrecio from './CalculadoraDePrecio';

// The Spanish (Mexico) tattoo cost calculator, for tattoo fans in Mexico. The
// English calculator is /tattoo-cost-calculator; the two name each other with
// hreflang, and both get their peso ranges from estimate() in
// lib/costEstimator.js. Everything inside <article lang="es-MX"> reads in
// Spanish, and the site's app bar picks that up: the Spanish phone banner and
// the Spanish desktop QR card. The footer stays English, as on the other
// Spanish pages.

// The /app smart link's src for every app link on this page (src/worker.js
// logs it in app_link_visits); cc=mx opens the Mexican App Store on iPhones.
const SRC = COST_ES_SRC;
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const TITLE = 'Calculadora de precio de tatuajes en México (2026): cuánto cuesta tu tatuaje | Tatulogue';
const DESCRIPTION =
  'Calculadora gratis del precio de un tatuaje en México, en pesos. Elige tamaño, zona, estilo, color y detalle, y ve un rango hecho con dos guías de precios mexicanas, con precios de estudios al lado, que leímos y ligamos. Sin IA.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: COST_ES_URL,
    languages: { 'en-US': COST_EN_URL, 'es-MX': COST_ES_URL, 'x-default': COST_EN_URL },
  },
  openGraph: {
    title: 'Calculadora de precio de tatuajes en México, en pesos',
    description: DESCRIPTION,
    url: COST_ES_URL,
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
      { '@type': 'ListItem', position: 2, name: 'Calculadora de precio de tatuajes', item: COST_ES_URL },
    ],
  };
}

function pageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Calculadora de precio de tatuajes en México',
    description: DESCRIPTION,
    url: COST_ES_URL,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'MXN' },
    dateModified: MX_READ_ON,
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

function FuenteLink({ id }: { id: string }) {
  const s = FUENTES[id];
  return (
    <a href={s.href} target="_blank" rel="noopener" className={ACCENT}>
      {s.name}
    </a>
  );
}

export default function CalculadoraDePrecioDeTatuajesPage() {
  const faq = costFaqEs();
  const web = webAppUrl({ medium: 'cost_tool_es', campaign: SRC }, SRC);
  const readOn = readOnWords();
  const conPrecios = [...ESTUDIOS, ...PRENSA];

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
              <span className="text-white/70">Calculadora de precio de tatuajes</span>
            </nav>
            <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">HERRAMIENTA GRATIS · SIN IA</p>
            <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
              Calculadora de precio de tatuajes en México
            </h1>
            <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
              ¿Cuánto te va a costar tu tatuaje? Elige el tamaño, la zona, el estilo, la tinta y el detalle. Te damos un
              rango en pesos, paso a paso, con dos guías de precios para todo México que leímos el{' '}
              <time dateTime={MX_READ_ON}>{readOn}</time>, y al lado lo que cobran estudios que publican sus precios.
              Cada fuente tiene su liga abajo. El precio cambia mucho de un tatuador a otro y de una ciudad a otra, así
              que tómalo como una guía, no como una cotización.
            </p>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-6 py-12 space-y-16">
          <section aria-label="Calculadora">
            <CalculadoraDePrecio appHref={APP_HREF_ES} />
          </section>

          {/* Tabla por tamaño */}
          <section aria-labelledby="por-tamano">
            <h2 id="por-tamano" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Cuánto cuesta un tatuaje en México según el tamaño
            </h2>
            <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
              En negro y gris, con detalle normal, en el brazo o la pierna. La primera columna de precios es de donde
              parte la calculadora; las otras dos son lo que da cada guía.
            </p>
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03] text-left text-white/55">
                  <tr>
                    <th className="px-4 py-3 font-medium">Tamaño</th>
                    <th className="px-4 py-3 font-medium">Rango típico</th>
                    <th className="px-4 py-3 font-medium">Cronoshare</th>
                    <th className="px-4 py-3 font-medium">Finan.mx</th>
                  </tr>
                </thead>
                <tbody>
                  {SIZES_ES.map(s => {
                    const e = estimar({ size: s.id, placement: 'arm' });
                    const [c, f] = e.quotes!;
                    return (
                      <tr key={s.id} className="border-t border-white/[0.06]">
                        <td className="px-4 py-3">
                          <span className="font-semibold">{s.label}</span>
                          <span className="block text-xs text-white/45">{s.cm}</span>
                        </td>
                        <td className="px-4 py-3 tabular-nums whitespace-nowrap">{rango(e.low, e.high)}</td>
                        <td className="px-4 py-3 tabular-nums whitespace-nowrap text-white/60">{rango(c.low, c.high)}</td>
                        <td className="px-4 py-3 tabular-nums whitespace-nowrap text-white/60">
                          {rango(f.low, f.high)}
                          {f.plus ? '+' : ''}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Método */}
          <section aria-labelledby="como" className="max-w-3xl">
            <h2 id="como" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Cómo sacamos el rango
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                Sin IA, sin encuesta propia y sin promedios inventados. Leímos cada página de abajo el {readOn}, comprobamos
                cada cifra en dos lecturas y anotamos los precios tal como aparecen. Luego la calculadora hace cuatro pasos sencillos:
              </p>
              <ol className="space-y-2 list-decimal pl-5 marker:text-white">
                <li>
                  <strong className="text-white">Tamaño y tinta.</strong> Toma el rango de{' '}
                  <FuenteLink id="cronoshare" /> para tu tamaño (a color si eliges color y Cronoshare da un rango aparte
                  para ese tamaño) y el de <FuenteLink id="finan" />, que no separa el color, y se queda con el punto medio:
                  el promedio de sus precios más bajos y el promedio de sus precios más altos. En la espalda usa los precios de
                  espalda que da Cronoshare, menos en una pieza grande o de medio brazo: para esas no da precio de
                  espalda, así que se usa su tabla.
                </li>
                <li>
                  <strong className="text-white">Detalle.</strong> Lo sencillo se queda con la mitad baja de ese rango, lo
                  detallado con la mitad alta y lo normal con todo el rango.
                </li>
                <li>
                  <strong className="text-white">Mínimo.</strong> Nunca baja de {pesos(MEXICO.minimum)}, el precio más bajo
                  de Cronoshare; Finan.mx dice que la tarifa mínima de un estudio ronda entre $700 y $1,000. En manos y
                  dedos nunca baja de {pesos(MEXICO.floors.hands.min)}, en pies de {pesos(MEXICO.floors.feet.min)} y en cara
                  y cuello de {pesos(MEXICO.floors.head.min)}, lo que da Cronoshare para esas zonas.
                </li>
                <li>
                  <strong className="text-white">Redondeo.</strong> De $50 en $50.
                </li>
              </ol>
              <p>
                El estilo, las costillas, los codos y las rodillas no tienen un paso propio: ninguna fuente mexicana que
                leímos les da un precio o un recargo propio, así que lo explicamos con palabras y el rango no cambia. La propina no está
                incluida. Las dos guías no dicen lo mismo, sobre todo en piezas grandes: Finan.mx pone una manga o una
                espalda completa entre {pesos(MEXICO.finan['full-sleeve'].any[0])} y{' '}
                {pesos(MEXICO.finan['full-sleeve'].any[1])} o más, y Cronoshare todo el brazo entre{' '}
                {pesos(MEXICO.sizes['full-sleeve'].any![0])} y {pesos(MEXICO.sizes['full-sleeve'].any![1])}. Por eso
                mostramos las dos.
              </p>
              <p>
                Es la misma calculadora que nuestra versión en inglés en modo México, con los mismos números. In English:{' '}
                <Link href={COST_EN_PATH} className={ACCENT} hrefLang="en">
                  tattoo cost calculator
                </Link>
                .
              </p>
            </div>
          </section>

          {/* Estudios */}
          <section aria-labelledby="estudios" className="max-w-4xl">
            <h2 id="estudios" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Lo que cobran estudios que publican sus precios
            </h2>
            <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
              Pocos estudios publican precios; estos sí, en su propia página o en su página de reservas. Son unos cuantos
              estudios, no una encuesta, y no entran en el rango de la calculadora: sirven para comparar. Algunos de zonas
              turísticas o caras, como Ink Society en Cancún o GAR Tattoo en la Condesa, quedan arriba de las guías, y
              Finan.mx dice que en ciudades del interior o lejos de los
              centros urbanos el mínimo y la hora pueden salir entre 20% y 35% más baratos. Revisa la página del estudio
              antes de hacer tu presupuesto: los precios cambian.
            </p>
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03] text-left text-white/55">
                  <tr>
                    <th className="px-4 py-3 font-medium">Estudio o fuente</th>
                    <th className="px-4 py-3 font-medium">Qué publica, en pesos</th>
                  </tr>
                </thead>
                <tbody>
                  {conPrecios.map(e => {
                    const s = FUENTES[e.source];
                    return (
                      <tr key={e.source} className="border-t border-white/[0.06] align-top">
                        <td className="px-4 py-3">
                          <FuenteLink id={e.source} />
                          <span className="block text-xs text-white/45">{s.where}</span>
                          {s.pages ? (
                            <span className="block text-xs text-white/45">
                              Precios en:{' '}
                              {s.pages.map((href, i) => (
                                <span key={href}>
                                  {i > 0 ? ' · ' : ''}
                                  <a href={href} target="_blank" rel="noopener" className="underline hover:text-white">
                                    {href.split('/').pop()}
                                  </a>
                                </span>
                              ))}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-white/75">
                          <ul className="space-y-1">
                            {e.prices.map(p => (
                              <li key={p}>{p}</li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm text-white/50 leading-relaxed max-w-3xl">
              No encontramos precios publicados por estudios de Puebla, Querétaro, Tijuana o Mérida. Si vives ahí, pide dos
              o tres cotizaciones y compara.
            </p>
          </section>

          {/* Por hora y por día */}
          <section aria-labelledby="hora" className="max-w-4xl">
            <h2 id="hora" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Cuánto cobra un tatuador por hora o por sesión
            </h2>
            <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
              Las piezas chicas se cobran por pieza o por el mínimo; las grandes, muchas veces por hora o por sesión. Esto
              es lo que publican:
            </p>
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03] text-left text-white/55">
                  <tr>
                    <th className="px-4 py-3 font-medium">Fuente</th>
                    <th className="px-4 py-3 font-medium">Por hora</th>
                    <th className="px-4 py-3 font-medium">Por día o sesión</th>
                  </tr>
                </thead>
                <tbody>
                  {TARIFAS.map(t => (
                    <tr key={t.source} className="border-t border-white/[0.06] align-top">
                      <td className="px-4 py-3">
                        <FuenteLink id={t.source} />
                        <span className="block text-xs text-white/45">{FUENTES[t.source].where}</span>
                      </td>
                      <td className="px-4 py-3 text-white/75">{t.hora}</td>
                      <td className="px-4 py-3 text-white/75">{t.dia}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Anticipo */}
          <section aria-labelledby="anticipo" className="max-w-4xl">
            <h2 id="anticipo" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              ¿Cuánto es el anticipo?
            </h2>
            <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
              Casi todos los estudios piden anticipo para apartar tu cita. Antes de pagar, pregunta cuánto es, si se
              descuenta del total y qué pasa si necesitas mover la fecha.
            </p>
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03] text-left text-white/55">
                  <tr>
                    <th className="px-4 py-3 font-medium">Fuente</th>
                    <th className="px-4 py-3 font-medium">Anticipo</th>
                    <th className="px-4 py-3 font-medium">Reglas</th>
                  </tr>
                </thead>
                <tbody>
                  {ANTICIPOS.map(a => (
                    <tr key={a.source} className="border-t border-white/[0.06] align-top">
                      <td className="px-4 py-3">
                        <FuenteLink id={a.source} />
                        <span className="block text-xs text-white/45">{FUENTES[a.source].where}</span>
                      </td>
                      <td className="px-4 py-3 text-white/75 whitespace-nowrap">{a.monto}</td>
                      <td className="px-4 py-3 text-white/75">{a.reglas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Del rango a la cotización */}
          <section aria-labelledby="cotizacion" className="max-w-3xl">
            <h2 id="cotizacion" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Del rango a una cotización de verdad
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                Solo tu tatuador puede ponerle precio a tu pieza. Mándale tu idea, el tamaño en centímetros, la zona y unas
                cuantas imágenes de referencia, y pregúntale si cobra por pieza, por hora o por sesión, y cuál es su mínimo.
              </p>
              <p>
                En la app de Tatulogue entra a Buscar, luego a Filtros avanzados, y elige un Estilo de tatuaje. Escribe tu
                ciudad en Ubicación o toca &ldquo;Artistas cerca de mí&rdquo;. Ve el Portafolio de cada tatuador y usa el
                botón Mensaje de su perfil para pedir cotización. La app es gratis y está en español. La comunidad en México
                apenas empieza.
              </p>
              <p>
                Para lo demás: en{' '}
                <Link href="/blog/cuanto-cuesta-un-tatuaje-en-mexico" className={ACCENT}>
                  cuánto cuesta un tatuaje en México
                </Link>{' '}
                te contamos más sobre propina y regateo; el{' '}
                <Link href="/donde-duele-mas-tatuarse" className={ACCENT}>
                  mapa del dolor
                </Link>{' '}
                te dice dónde duele más tatuarse; el{' '}
                <Link href="/que-estilo-de-tatuaje-va-contigo" className={ACCENT}>
                  test de estilo de tatuaje
                </Link>{' '}
                te ayuda a decidir el estilo; y la{' '}
                <Link href="/proceso-de-cicatrizacion-de-un-tatuaje" className={ACCENT}>
                  línea de tiempo de cicatrización
                </Link>{' '}
                te dice qué es normal día con día después de tatuarte.
              </p>
              <p>
                <a href={APP_HREF_ES} data-app-cta="es_calculadora_buscar" className={`${ACCENT} font-semibold`}>
                  Busca a tu tatuador en la app de Tatulogue &rarr;
                </a>
              </p>
            </div>
          </section>

          {/* Preguntas */}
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

          {/* Fuentes */}
          <section aria-labelledby="fuentes" className="max-w-4xl">
            <h2 id="fuentes" className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">
              Fuentes, leídas el {readOn}
            </h2>
            <ul className="space-y-2 text-sm text-white/60">
              {Object.entries(FUENTES).map(([id, s]) => (
                <li key={id}>
                  <a href={s.href} target="_blank" rel="noopener" className={ACCENT}>
                    {s.name}
                  </a>{' '}
                  · {s.where} · {s.kind} · {s.dated}
                  {s.method ? ` · ${s.method}` : ''}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-white/40 leading-relaxed">
              Donde una página se contradice, lo decimos: Cronoshare pone su promedio nacional entre $700 y $7,000 en un
              recuadro y entre $700 y $8,000 en el texto. Las dos guías no son de estudios: Cronoshare es una plataforma de
              cotizaciones y Finan.mx un sitio de finanzas personales que ofrece opciones de préstamo, aunque dice que no presta directamente. Comet Tattoo Studio da tamaños que se enciman (mini hasta 6 cm,
              mediano de 4 a 8 cm). ¿Algo está mal o desactualizado? Avísanos en nuestra{' '}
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
              tag={{ medium: 'cost_tool_es', campaign: SRC }}
              src={SRC}
              placement={SRC}
              qrSrc={SRC}
              appStoreCountry="mx"
              labels={CTA_LABELS}
              webHref={web}
              webLabel="Únete gratis en la web"
              heading={<>¿Ya tienes tu rango? Busca a tu tatuador.</>}
              body="Busca tatuadores por estilo y ubicación, mira su portafolio y mándales mensaje para pedir cotización. Gratis en iPhone y Android, y la app está en español."
            />
          </div>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
