import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { faqSchema, jsonLd } from '@/lib/cities';
import { READ_ON, SOURCES, STAGES, WARNINGS, citedSources, healingFaq } from '@/lib/healingTimeline';
import HealingTimeline from './HealingTimeline';
import SourcedList, { STAGE_COLOURS, SourceLinks } from './SourcedList';
import { MARKERS, WARM_TINT_STRONG, paintStyle } from '@/lib/chartColours';

const SITE_URL = 'https://tatulogue.com';
const HEAL_PATH = '/tattoo-healing-timeline';
const HEAL_URL = `${SITE_URL}${HEAL_PATH}`;
// The /app smart link's src for every app link on this page (src/worker.js
// logs it in app_link_visits).
const SRC = 'tool_heal';
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const TITLE = 'Tattoo Healing Timeline: What’s Normal Day by Day | Tatulogue';
const DESCRIPTION =
  'Free tattoo healing timeline. Pick the day you got tattooed and see what’s normal now, what to do, what to avoid and when to see a doctor. Sourced from the AAD, Cleveland Clinic, Mayo Clinic, FDA and NHS.';

function readOnLong(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${READ_ON}T00:00:00Z`),
  );
}

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // The Spanish (Mexico) version is /proceso-de-cicatrizacion-de-un-tatuaje.
  alternates: {
    canonical: HEAL_URL,
    languages: { 'en-US': HEAL_URL, 'es-MX': `${SITE_URL}/proceso-de-cicatrizacion-de-un-tatuaje`, 'x-default': HEAL_URL },
  },
  openGraph: {
    title: 'Tattoo healing timeline: what’s normal on your day',
    description: DESCRIPTION,
    url: HEAL_URL,
    siteName: 'Tatulogue',
    type: 'website',
  },
};

function breadcrumbSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Tattoo healing timeline', item: HEAL_URL },
    ],
  };
}

function pageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Tattoo healing timeline',
    description: DESCRIPTION,
    url: HEAL_URL,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    dateModified: READ_ON,
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
    citation: citedSources().map(id => ({
      '@type': 'WebPage',
      name: SOURCES[id].title,
      url: SOURCES[id].href,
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

export default function TattooHealingTimelinePage() {
  const faq = healingFaq();
  const appHref = smartLinkUrl(SRC);
  const web = webAppUrl({ medium: 'heal_tool', campaign: SRC }, SRC);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(pageSchema()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faq)) }} />

      <SiteHeader source={SRC} webHref={web} />

      {/* Hero. data-app-bar-avoid here and on the body: the desktop app card (AppBar) keeps clear of their columns. */}
      <section data-app-bar-avoid className="relative overflow-hidden pt-28 sm:pt-32 pb-10 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-white/45">
            <Link href="/" className="hover:text-white">Tatulogue</Link>
            <span className="mx-2">/</span>
            <span className="text-white/70">Tattoo healing timeline</span>
          </nav>
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">FREE TOOL · NO AI</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Tattoo healing timeline
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
            Is this normal? Pick the day you got tattooed and see where you are in healing: what&apos;s normal right
            now, what to do, what to avoid, and the signs that mean see a doctor. Every line in the timeline and the
            warning lists links the health source it comes from, read on <time dateTime={READ_ON}>{readOnLong()}</time>.
            The day ranges are a rough guide. Your artist&apos;s instructions come first, and this is not medical
            advice.
          </p>
        </div>
      </section>

      <div data-app-bar-avoid className="max-w-5xl mx-auto px-6 py-12 space-y-16">
        <section aria-label="Healing timeline tool">
          <HealingTimeline appHref={appHref} />
        </section>

        {/* Warning signs */}
        <section id="warnings" aria-labelledby="warnings-h" className="scroll-mt-24">
          <h2 id="warnings-h" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            When to see a doctor, at any stage
          </h2>
          <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
            The AAD calls some redness and swelling after a tattoo normal. The signs below are not. We can&apos;t tell
            you what is wrong, and no website can: if you have any of these, get it looked at.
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
                  <SourcedList lines={w.items} marker={st.dot} className="text-sm text-white/80" />
                  {w.more?.map(g => (
                    <div key={g.lead} className="mt-5">
                      <p className="text-white/70 text-sm leading-relaxed mb-4">
                        {g.lead}
                        {g.leadSrc.length > 0 && <SourceLinks src={g.leadSrc} />}
                      </p>
                      <SourcedList lines={g.items} marker={st.dot} className="text-sm text-white/80" />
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
        <section aria-labelledby="stages">
          <h2 id="stages" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Tattoo healing stages, day by day
          </h2>
          <p className="text-white/65 leading-relaxed max-w-3xl mb-8">
            The whole timeline in one place. The day ranges are our rough guide, not a stopwatch: Cleveland Clinic says
            healing time varies, that larger tattoos can take a few months to fully heal, and that small ones on the
            hands, wrists or arms are likely to heal faster than ones on the chest or back.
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
                    <SourcedList lines={s.normal} marker={STAGE_COLOURS[i]} />
                  </div>
                  <div>
                    <h4 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Do</h4>
                    <SourcedList lines={s.todo} marker={MARKERS.todo} />
                  </div>
                  <div>
                    <h4 className="text-xs uppercase tracking-[0.2em] text-white/45 mb-3">Avoid</h4>
                    <SourcedList lines={s.avoid} marker={MARKERS.avoid} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Method */}
        <section aria-labelledby="method" className="max-w-3xl">
          <h2 id="method" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            How we made this
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              Nothing on this page is generated on the fly: every answer the tool gives is a fixed line, written from
              published health pages. We read the tattoo care and infection pages of the American Academy of
              Dermatology, Cleveland Clinic, Mayo Clinic, the FDA and Nemours KidsHealth, and the NHS page on
              cellulitis, on {readOnLong()}, and wrote down what each says. Every line in the timeline and the warning
              lists links the pages it rests on.
            </p>
            <p>
              Where the sources differ, we say so instead of picking one: they give different times for the first
              bandage and different counts for moisturizing. The stage days are ours, drawn from the times the sources
              give (about two weeks, about three weeks, the two-month mark). They are not a promise: a big back piece
              and a small wrist tattoo heal on different clocks.
            </p>
            <p>
              For the long read, see our{' '}
              <Link href="/blog/tattoo-aftercare-guide" className={ACCENT}>
                tattoo aftercare guide
              </Link>
              , the{' '}
              <Link href="/blog/tattoo-healing-stages" className={ACCENT}>
                healing stages explainer
              </Link>{' '}
              and{' '}
              <Link href="/blog/swimming-with-new-tattoo" className={ACCENT}>
                how long to wait to swim
              </Link>
              . En español:{' '}
              <Link href="/blog/cuidados-de-un-tatuaje-nuevo" className={ACCENT} hrefLang="es">
                cuidados de un tatuaje nuevo
              </Link>
              , y la{' '}
              <Link href="/proceso-de-cicatrizacion-de-un-tatuaje" className={ACCENT} hrefLang="es">
                línea de tiempo de cicatrización en español
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Next piece */}
        <section aria-labelledby="next" className="max-w-3xl">
          <h2 id="next" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Healing well? Plan the next one
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              In Tatulogue, open Search, then Advanced Filters, and pick a Tattoo Style. Type your city under Location
              and pick it from the list, or tap &ldquo;Artists Near Me&rdquo;. Go through each artist&apos;s Portfolio,
              then use the Message button on their profile to ask about your idea. To budget it, our{' '}
              <Link href="/tattoo-cost-calculator" className={ACCENT}>
                tattoo cost calculator
              </Link>{' '}
              gives a range by size and placement, and the{' '}
              <Link href="/tattoo-pain-chart" className={ACCENT}>
                tattoo pain chart
              </Link>{' '}
              shows how much each spot tends to hurt.
            </p>
            <p>
              <a href={appHref} data-app-cta="tool_heal_find" className={`${ACCENT} font-semibold`}>
                Find an artist in the Tatulogue app &rarr;
              </a>
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq" className="max-w-3xl">
          <h2 id="faq" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-6">
            Questions people ask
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
        <section aria-labelledby="sources" className="max-w-4xl">
          <h2 id="sources" className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">
            Sources, all read on {readOnLong()}
          </h2>
          <ul className="space-y-2 text-sm text-white/60">
            {citedSources().map(id => {
              const s = SOURCES[id];
              return (
                <li key={id}>
                  <a href={s.href} target="_blank" rel="noopener" className={ACCENT}>
                    {s.name}
                  </a>
                  , &ldquo;{s.title}&rdquo; · {s.kind} · {s.dated}
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-white/40 leading-relaxed">
            This timeline is a guide from published health sources, not medical advice, and it doesn&apos;t diagnose
            anything. It can&apos;t promise when your tattoo will heal. If something looks or feels wrong, see a doctor or
            a board-certified dermatologist. Something off or out of date? Tell us on our{' '}
            <Link href="/contact" className="underline hover:text-white">
              contact page
            </Link>
            .
          </p>
        </section>
      </div>

      {/* App call-out */}
      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'heal_tool', campaign: SRC }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            heading={<>Healing up? Find your next artist.</>}
            body="Search artists by style and city, go through their portfolios and message them about your next piece. Free on iPhone and Android."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
