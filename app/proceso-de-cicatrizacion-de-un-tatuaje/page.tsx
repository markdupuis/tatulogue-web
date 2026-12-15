import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { webAppUrl } from '@/lib/appLinks';
import { faqSchema, jsonLd } from '@/lib/cities';
import {
  READ_ON,
  SOURCES,
  STAGES,
  WARNINGS,
  citedSources,
  healingFaq,
  storedCopyPhrase,
  storedCopySources,
} from '@/lib/healingTimelineEs';
import LineaDeTiempo from './LineaDeTiempo';
import ListaConFuentes, { STAGE_COLOURS, SourceLinks } from './ListaConFuentes';
import { MARKERS, WARM_TINT_STRONG, paintStyle } from '@/lib/chartColours';

// The Spanish (Mexico) healing timeline, for tattoo fans in Mexico. The
// English tool is /tattoo-healing-timeline; the two name each other with
// hreflang. Everything inside <article lang="es-MX"> reads in Spanish, and the
// site's app bar (components/site/AppBar.tsx) picks that up: the Spanish phone
// banner and the Spanish desktop QR card. The header and footer stay English,
// as on the Spanish blog posts.

const SITE_URL = 'https://tatulogue.com';
const HEAL_PATH = '/proceso-de-cicatrizacion-de-un-tatuaje';
const HEAL_URL = `${SITE_URL}${HEAL_PATH}`;
const EN_URL = `${SITE_URL}/tattoo-healing-timeline`;
// The /app smart link's src for every app link on this page (src/worker.js
// logs it in app_link_visits); cc=mx opens the Mexican App Store on iPhones.
const SRC = 'es_cicatrizacion_tatuaje_mx';
const APP_HREF = `/app?src=${SRC}&cc=mx`;
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const TITLE = 'Proceso de cicatrización de un tatuaje día por día | Tatulogue';
const DESCRIPTION =
  'Gratis: elige el día que te tatuaste y ve qué es normal, qué hacer, qué evitar y cuándo ir al médico, día por día. Con fuentes de Mayo Clinic, la FDA, KidsHealth, la Secretaría de Salud del Edomex y más.';

function readOnLong(): string {
  return new Intl.DateTimeFormat('es-MX', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${READ_ON}T00:00:00Z`),
  );
}

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: HEAL_URL,
    languages: { 'en-US': EN_URL, 'es-MX': HEAL_URL, 'x-default': EN_URL },
  },
  openGraph: {
    title: 'Cicatrización de un tatuaje: qué es normal en tu día',
    description: DESCRIPTION,
    url: HEAL_URL,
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
      { '@type': 'ListItem', position: 2, name: 'Proceso de cicatrización de un tatuaje', item: HEAL_URL },
    ],
  };
}

function pageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Proceso de cicatrización de un tatuaje, día por día',
    description: DESCRIPTION,
    url: HEAL_URL,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'MXN' },
    dateModified: READ_ON,
    inLanguage: 'es-MX',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
    citation: citedSources().map(id => ({
      '@type': 'WebPage',
      name: SOURCES[id].title,
      url: SOURCES[id].href,
      inLanguage: SOURCES[id].lang,
      publisher: { '@type': 'Organization', name: SOURCES[id].name },
    })),
  };
}

// The warning boxes, strongest first: a wash of the orange-to-red gradient for
// "get help now", orange for "see a doctor", white for "check with your
// artist" (lib/chartColours.js). No flat red.
const WARNING_STYLE: Record<string, { border: string; bg: string; tint?: string; dot: string }> = {
  now: { border: 'border-[#F48D17]/60', bg: '', tint: WARM_TINT_STRONG, dot: MARKERS.now },
  doctor: { border: 'border-[#F48D17]/35', bg: 'bg-[#F48D17]/[0.05]', dot: MARKERS.doctor },
  check: { border: 'border-white/[0.10]', bg: 'bg-white/[0.03]', dot: MARKERS.check },
};

const CTA_LABELS = {
  downloadOn: 'Descárgala en el',
  getItOn: 'Disponible en',
  orWeb: 'O únete en la web',
  scan: 'Escanea con tu celular',
};

export default function ProcesoDeCicatrizacionPage() {
  const faq = healingFaq();
  const web = webAppUrl({ medium: 'heal_tool_es', campaign: SRC }, SRC);
  // Sources read from a stored copy, not live on READ_ON: the page says which.
  const copies = storedCopySources();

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
              <span className="text-white/70">Proceso de cicatrización de un tatuaje</span>
            </nav>
            <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">HERRAMIENTA GRATIS · SIN IA</p>
            <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
              Proceso de cicatrización de un tatuaje, día por día
            </h1>
            <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
              ¿Esto es normal? Elige el día que te tatuaste y ve en qué etapa de la cicatrización vas: qué es normal
              ahorita, qué hacer, qué evitar y las señales de que tienes que ir al médico. Cada línea de la herramienta y
              de las señales de alerta liga a la fuente de salud de donde sale, leída el{' '}
              <time dateTime={READ_ON}>{readOnLong()}</time>
              {copies.length > 0 && ' (o, donde lo decimos en las fuentes, en una copia guardada)'}. Los rangos de días son una guía aproximada. Lo que te diga
              tu tatuador va primero, y esto no es un consejo médico.
            </p>
          </div>
        </section>

        <div className="max-w-5xl mx-auto px-6 py-12 space-y-16">
          <section aria-label="Herramienta de cicatrización">
            <LineaDeTiempo appHref={APP_HREF} />
          </section>

          {/* Warning signs */}
          <section id="senales" aria-labelledby="senales-h" className="scroll-mt-24">
            <h2 id="senales-h" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Cuándo ir al médico, en cualquier etapa
            </h2>
            <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
              La AAD dice que es normal algo de enrojecimiento e hinchazón después de tatuarte. Las señales de abajo no lo
              son. No podemos decirte qué tienes, y ninguna página web puede: si tienes cualquiera de estas, que te
              revisen. En México, el número de emergencias es el 911.
            </p>
            <div className="grid gap-4">
              {WARNINGS.map(w => {
                const st = WARNING_STYLE[w.level];
                return (
                  <div key={w.level} className={`rounded-2xl border ${st.border} ${st.bg} p-6`} style={st.tint ? { backgroundImage: st.tint } : undefined}>
                    <h3 className="font-display text-xl font-black tracking-tight mb-2">{w.title}</h3>
                    <p className="text-white/70 text-sm leading-relaxed mb-4">
                      {w.lead}
                      {w.leadSrc.length > 0 && <SourceLinks src={w.leadSrc} />}
                    </p>
                    <ListaConFuentes lines={w.items} marker={st.dot} className="text-sm text-white/80" />
                    {w.more?.map(g => (
                      <div key={g.lead} className="mt-5">
                        <p className="text-white/70 text-sm leading-relaxed mb-3">
                          {g.lead}
                          {g.leadSrc.length > 0 && <SourceLinks src={g.leadSrc} />}
                        </p>
                        {g.local && (
                          <p className="mb-4 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-relaxed text-white">
                            {g.local.text}
                            <SourceLinks src={g.local.src} />
                          </p>
                        )}
                        <ListaConFuentes lines={g.items} marker={st.dot} className="text-sm text-white/80" />
                      </div>
                    ))}
                    {w.note && (
                      <p className="mt-4 text-sm text-white/60 leading-relaxed">
                        {w.note.text}
                        <SourceLinks src={w.note.src} />
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Every stage */}
          <section aria-labelledby="etapas">
            <h2 id="etapas" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Etapas de cicatrización de un tatuaje, día por día
            </h2>
            <p className="text-white/65 leading-relaxed max-w-3xl mb-8">
              Toda la línea de tiempo en un solo lugar. Los rangos de días son nuestra guía aproximada, no un cronómetro:
              Cleveland Clinic dice que el tiempo de cicatrización varía, que los tatuajes grandes pueden tardar unos meses
              en sanar por completo, y que los chicos en manos, muñecas o brazos probablemente sanen más rápido que los
              del pecho o la espalda.
            </p>
            <ol className="space-y-6">
              {STAGES.map((s, i) => (
                <li key={s.id} id={s.id} className="scroll-mt-24 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-1">
                    <span className="inline-block w-3 h-3 rounded-full self-center" style={paintStyle(STAGE_COLOURS[i])} aria-hidden />
                    <h3 className="font-display text-xl font-black tracking-tight">
                      {s.label}: {s.name}
                    </h3>
                  </div>
                  <p className="text-white/60 mb-5">{s.summary}</p>
                  <div className="grid gap-6 md:grid-cols-3 text-sm text-white/70">
                    <div>
                      <h4 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Normal</h4>
                      <ListaConFuentes lines={s.normal} marker={STAGE_COLOURS[i]} />
                    </div>
                    <div>
                      <h4 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Qué hacer</h4>
                      <ListaConFuentes lines={s.todo} marker={MARKERS.todo} />
                    </div>
                    <div>
                      <h4 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Qué evitar</h4>
                      <ListaConFuentes lines={s.avoid} marker={MARKERS.avoid} />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Method */}
          <section aria-labelledby="como" className="max-w-3xl">
            <h2 id="como" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Cómo lo hicimos
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                Nada en esta página se genera al momento: cada respuesta de la herramienta es una línea fija, escrita a
                partir de páginas de salud publicadas. Leímos las páginas en español de Mayo Clinic, la FDA y Nemours
                KidsHealth, el tríptico sobre tatuajes de la Secretaría de Salud del Estado de México, y las páginas sobre
                cuidados e infección de tatuajes de la Academia Estadounidense de Dermatología (AAD) y de Cleveland
                Clinic, y la del NHS sobre celulitis, que solo existen en inglés (las marcamos con EN). Todo lo leímos el{' '}
                {readOnLong()}
                {copies.length > 0 &&
                  `, salvo ${storedCopyPhrase()}: de esas fuentes leímos una copia guardada, no la página en vivo`}
                . Cada línea liga a las páginas en las que se basa.
              </p>
              <p>
                El NHS es el servicio de salud del Reino Unido, y su página dice que llames al 999, el número de
                emergencias de allá. Aquí lo cambiamos por el 911, el número único de emergencias en México, y lo ligamos
                a su propia fuente del Gobierno de México.
              </p>
              <p>
                Cuando las fuentes no coinciden, lo decimos en lugar de escoger una: dan tiempos distintos para el primer
                vendaje y cuentas distintas para humectar. Los días de cada etapa son nuestros, sacados de los tiempos que
                dan las fuentes (unas dos semanas, unas tres semanas, los dos meses). No son una promesa: una pieza grande
                en la espalda y un tatuaje chico en la muñeca sanan a ritmos distintos.
              </p>
              <p>
                Para leer con calma, ve nuestra guía de{' '}
                <Link href="/blog/cuidados-de-un-tatuaje-nuevo" className={ACCENT}>
                  cuidados de un tatuaje nuevo
                </Link>
                . In English:{' '}
                <Link href="/tattoo-healing-timeline" className={ACCENT} hrefLang="en">
                  tattoo healing timeline
                </Link>
                .
              </p>
            </div>
          </section>

          {/* Next piece */}
          <section aria-labelledby="siguiente" className="max-w-3xl">
            <h2 id="siguiente" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              ¿Va sanando bien? Planea el siguiente
            </h2>
            <div className="space-y-4 text-white/65 leading-relaxed">
              <p>
                En Tatulogue buscas tatuadores por estilo y ubicación y ves su trabajo. La
                app es gratis y está en español. La comunidad en México apenas empieza, así que si tu tatuador todavía
                no está, pásale{' '}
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
                (por ahora en inglés, con precios en pesos). ¿Todavía no decides dónde? Nuestro{' '}
                <Link href="/donde-duele-mas-tatuarse" className={ACCENT}>
                  mapa del dolor
                </Link>{' '}
                te dice dónde duele más tatuarse, zona por zona, y nuestro{' '}
                <Link href="/que-estilo-de-tatuaje-va-contigo" className={ACCENT}>
                  test de estilo de tatuaje
                </Link>{' '}
                te ayuda a elegir el estilo.
              </p>
              <p>
                <a href={APP_HREF} data-app-cta="es_cicatrizacion_buscar" className={`${ACCENT} font-semibold`}>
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
              Fuentes, leídas el {readOnLong()}
              {copies.length > 0 && ', salvo donde se indica'}
            </h2>
            <ul className="space-y-2 text-sm text-white/60">
              {citedSources().map(id => {
                const s = SOURCES[id];
                return (
                  <li key={id}>
                    <a href={s.href} hrefLang={s.lang} target="_blank" rel="noopener" className={ACCENT}>
                      {s.name}
                    </a>
                    , &ldquo;{s.title}&rdquo; · {s.kind} · {s.dated}
                    {s.lang === 'en' && ' · en inglés'}
                    {s.storedCopy && ` · leímos una copia guardada ${s.storedCopy.date}`}
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-white/40 leading-relaxed">
              Esta línea de tiempo es una guía hecha con fuentes de salud publicadas, no un consejo médico, y no
              diagnostica nada. No puede prometer cuándo va a sanar tu tatuaje. Si algo se ve o se siente mal, ve con un
              médico o un dermatólogo certificado. ¿Algo está mal o desactualizado? Avísanos en nuestra{' '}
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
              tag={{ medium: 'heal_tool_es', campaign: SRC }}
              src={SRC}
              placement={SRC}
              qrSrc={SRC}
              appStoreCountry="mx"
              labels={CTA_LABELS}
              webHref={web}
              webLabel="Únete gratis en la web"
              heading={<>¿Ya está sanando? Busca a tu próximo tatuador.</>}
              body="Busca tatuadores por estilo y ubicación y mira su trabajo en Tatulogue. Gratis en iPhone y Android, y la app está en español."
            />
          </div>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
