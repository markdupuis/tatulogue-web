import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { faqSchema, jsonLd } from '@/lib/cities';
import {
  COLOUR,
  MINIMUMS,
  MX_READ_ON,
  READ_ON,
  SHOP_RATES,
  SIZES,
  SOURCES,
  costFaq,
  estimate,
  fullSpread,
  money,
  rangeText,
  typicalRange,
} from '@/lib/costEstimator';
import CostCalculator from './CostCalculator';

const SITE_URL = 'https://tatulogue.com';
const COST_PATH = '/tattoo-cost-calculator';
const COST_URL = `${SITE_URL}${COST_PATH}`;
const COST_ES_PATH = '/calculadora-de-precio-de-tatuajes';
const COST_ES_URL = `${SITE_URL}${COST_ES_PATH}`;
// The /app smart link's src for every app link on this page (src/worker.js
// logs it in app_link_visits).
const SRC = 'tool_cost';
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

const TITLE = 'Tattoo Cost Calculator: Estimate Your Tattoo Price (2026) | Tatulogue';
const DESCRIPTION =
  'Free tattoo cost calculator. Pick size, placement, style, colour and detail to see a typical price range, built only from shop price pages and guides we read and link. No AI.';

function readOnLong(date: string = READ_ON): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: COST_URL,
    languages: { 'en-US': COST_URL, 'es-MX': COST_ES_URL, 'x-default': COST_URL },
  },
  openGraph: {
    title: 'Tattoo cost calculator',
    description: DESCRIPTION,
    url: COST_URL,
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
      { '@type': 'ListItem', position: 2, name: 'Tattoo cost calculator', item: COST_URL },
    ],
  };
}

function pageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Tattoo cost calculator',
    description: DESCRIPTION,
    url: COST_URL,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    // The later of the two read dates: the Mexican sources were re-read after the US ones.
    dateModified: MX_READ_ON > READ_ON ? MX_READ_ON : READ_ON,
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
  };
}

export default function TattooCostCalculatorPage() {
  const faq = costFaq();
  const appHref = smartLinkUrl(SRC);
  const web = webAppUrl({ medium: 'cost_tool', campaign: SRC }, SRC);
  const usedSources = Array.from(new Set(SIZES.flatMap(s => s.quotes.map(q => q.source))));
  const shopSources = Array.from(
    new Set([...SHOP_RATES.map(r => r.source), ...MINIMUMS.quotes.map(q => q.source)]),
  ).filter(id => !usedSources.includes(id));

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
            <span className="text-white/70">Tattoo cost calculator</span>
          </nav>
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">FREE TOOL · NO AI</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Tattoo cost calculator
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
            How much will your tattoo cost? Pick the size, spot, style, ink and detail. You get a typical price range,
            worked out in plain steps from {WORDS[usedSources.length]} published price guides and{' '}
            {WORDS[shopSources.length]} US shop price pages we read on <time dateTime={READ_ON}>{readOnLong()}</time>.
            Every source is linked below.
          </p>
        </div>
      </section>

      <div data-app-bar-avoid className="max-w-5xl mx-auto px-6 py-12 space-y-16">
        <section aria-label="Calculator">
          <CostCalculator appHref={appHref} />
        </section>

        {/* Quick table */}
        <section aria-labelledby="by-size">
          <h2 id="by-size" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            How much tattoos cost by size
          </h2>
          <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
            Black and grey, typical detail, on an arm or leg, in the US. The middle column is what the calculator
            starts from; the last shows how far apart the guides are.
          </p>
          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.03] text-left text-white/55">
                <tr>
                  <th className="px-4 py-3 font-medium">Size</th>
                  <th className="px-4 py-3 font-medium">Typical range</th>
                  <th className="px-4 py-3 font-medium">Lowest to highest printed</th>
                </tr>
              </thead>
              <tbody>
                {SIZES.map(s => {
                  const e = estimate({ size: s.id, placement: 'arm' });
                  const sp = fullSpread(s);
                  return (
                    <tr key={s.id} className="border-t border-white/[0.06]">
                      <td className="px-4 py-3">
                        <span className="font-semibold">{s.label}</span>
                        <span className="block text-xs text-white/45">{s.inches}</span>
                      </td>
                      <td className="px-4 py-3 tabular-nums whitespace-nowrap">{rangeText(e.low, e.high)}</td>
                      <td className="px-4 py-3 tabular-nums whitespace-nowrap text-white/60">
                        {rangeText(sp.low, sp.high)}
                        {sp.openEnded ? '+' : ''}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Method */}
        <section aria-labelledby="method" className="max-w-3xl">
          <h2 id="method" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            How the range is worked out
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              No AI, no survey of our own and no invented averages. We read the US pages below on {readOnLong()} and
              the Mexican ones on {readOnLong(MX_READ_ON)}, and wrote down the ranges as printed. Then the calculator does five plain steps:
            </p>
            <ol className="space-y-2 list-decimal pl-5 marker:text-white">
              <li>
                <strong className="text-white">Size.</strong> For your size, take the middle of what the guides print:
                the median of their low ends to the median of their high ends. One guide&apos;s odd number can&apos;t
                drag the result.
              </li>
              <li>
                <strong className="text-white">Detail.</strong> Simple work keeps the lower half of that range, detailed
                work the upper half, typical the whole range. The guides show why detail matters: ThePricer says the same
                forearm tattoo can cost $300 as simple linework or $1,500+ as a detailed shaded piece, and Tommy&apos;s
                Supplies says style and complexity at the same size can double or triple the cost.
              </li>
              <li>
                <strong className="text-white">Colour.</strong> Tommy&apos;s Supplies puts colour at {COLOUR.quotes[0].low}{' '}
                to {COLOUR.quotes[0].high} percent over black and grey, and Fash at {COLOUR.quotes[1].low} to{' '}
                {COLOUR.quotes[1].high} percent. So colour adds {COLOUR.lowPct}% to the low end and {COLOUR.highPct}% to
                the high end.
              </li>
              <li>
                <strong className="text-white">Minimum.</strong> Nothing goes under the shop minimum: ${MINIMUMS.standard}{' '}
                at five of the seven shops whose minimum we read, and ${MINIMUMS.hard} for hands, fingers, feet, neck, face,
                elbows and knees, as Fatty&apos;s Tattoos &amp; Piercings lists it.
              </li>
              <li>
                <strong className="text-white">Rounding.</strong> To the nearest $10.
              </li>
            </ol>
            <p>
              Style and the ribs have no step of their own: no source we read prints a number for them, so we say what
              they do in words and leave the range alone. Tips aren&apos;t included. Prices are for the US unless you
              pick México, which takes the middle of two Mexican guides&apos; peso ranges, Cronoshare&apos;s and
              Finan.mx&apos;s, uses Cronoshare&apos;s colour ranges, its back prices for the back, and its hand, foot and
              face figures as the floor for those spots. En español, for Mexico:{' '}
              <Link href={COST_ES_PATH} className={ACCENT} hrefLang="es">
                calculadora de precio de tatuajes
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Regional spread */}
        <section aria-labelledby="where" className="max-w-4xl">
          <h2 id="where" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Hourly and day rates at real shops
          </h2>
          <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
            Bigger work is usually charged by the hour or by the day. Here is what shops print on their own pages, Utah
            first, as read on {readOnLong()}. It&apos;s a handful of shops, not a survey, and rates change: check the
            shop&apos;s page before you budget.
          </p>
          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.03] text-left text-white/55">
                <tr>
                  <th className="px-4 py-3 font-medium">Shop</th>
                  <th className="px-4 py-3 font-medium">Hourly, as printed</th>
                  <th className="px-4 py-3 font-medium">Day rate, as printed</th>
                </tr>
              </thead>
              <tbody>
                {SHOP_RATES.map(r => {
                  const s = SOURCES[r.source];
                  return (
                    <tr key={r.source} className="border-t border-white/[0.06] align-top">
                      <td className="px-4 py-3">
                        <a href={s.href} target="_blank" rel="noopener" className={ACCENT}>
                          {s.name}
                        </a>
                        <span className="block text-xs text-white/45">{s.where}</span>
                      </td>
                      <td className="px-4 py-3 text-white/75">{r.hourly}</td>
                      <td className="px-4 py-3 text-white/75">{r.day}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-white/50 leading-relaxed max-w-3xl">
            Airtasker&apos;s US guide also prints hourly ranges by city, which it bases on research into industry and
            third-party rates, for small to medium tattoos: Houston $50 to $300+, Los Angeles $100 to $250+, New York City $150 to $600+ and San
            Francisco $250 to $500+.
          </p>
        </section>

        {/* Find an artist */}
        <section aria-labelledby="find" className="max-w-3xl">
          <h2 id="find" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            From a range to a real quote
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              Only an artist can price your piece. Send them your idea, the size in inches, the spot and a few
              reference images, and ask whether they charge by the piece, by the hour or by the day, and what their
              minimum is.
            </p>
            <p>
              In Tatulogue, open Search, then Advanced Filters, and pick a Tattoo Style. Type your city under Location
              and pick it from the list, or tap &ldquo;Artists Near Me&rdquo;. Go through each artist&apos;s Portfolio,
              then use the Message button on their profile to ask for a quote. Before you pay a deposit, our checklist
              on{' '}
              <Link href="/blog/how-to-vet-a-tattoo-artist" className={ACCENT}>
                how to vet a tattoo artist
              </Link>{' '}
              helps, and{' '}
              <Link href="/blog/how-much-to-tip-a-tattoo-artist" className={ACCENT}>
                how much to tip
              </Link>{' '}
              covers the last part of the bill.
            </p>
            <p>
              <a href={appHref} data-app-cta="tool_cost_find" className={`${ACCENT} font-semibold`}>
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
            Sources, read on {readOnLong()} unless marked
          </h2>
          <ul className="space-y-2 text-sm text-white/60">
            {Object.entries(SOURCES).map(([id, s]) => (
              <li key={id}>
                <a href={s.href} target="_blank" rel="noopener" className={ACCENT}>
                  {s.name}
                </a>{' '}
                · {s.where} · {s.kind} · {s.dated}
                {s.readOn && s.readOn !== READ_ON ? ` · read on ${readOnLong(s.readOn)}` : ''}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-white/40 leading-relaxed">
            Where a page contradicts itself we say so: Aloha Tattoos lists a $100 minimum for most tattoos and also a
            &ldquo;$200 Minimum&rdquo; heading. Guides from marketplaces and suppliers don&apos;t all say where their
            numbers come from; Airtasker and Fash describe their method only in general terms. Something off or out of
            date? Tell us on our{' '}
            <Link href="/contact" className="underline hover:text-white">
              contact page
            </Link>
            . Wondering how the spot will feel? Our{' '}
            <Link href="/tattoo-pain-chart" className="underline hover:text-white">
              tattoo pain chart
            </Link>{' '}
            shows it by body part. More on how pricing works:{' '}
            <Link href="/blog/how-much-do-tattoos-cost" className="underline hover:text-white">
              how much tattoos cost
            </Link>{' '}
            and{' '}
            <Link href="/blog/how-tattoo-artists-price-tattoos" className="underline hover:text-white">
              how tattoo artists price tattoos
            </Link>
            .
          </p>
        </section>
      </div>

      {/* App call-out */}
      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'cost_tool', campaign: SRC }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            heading={<>Got your range? Find your artist.</>}
            body="Search artists by style and city, go through their portfolios and message them for a quote. Free on iPhone and Android."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
