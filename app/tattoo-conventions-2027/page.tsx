import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import { webAppUrl } from '@/lib/appLinks';
import EventsCallout from '@/components/site/EventsCallout';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import {
  CONVENTION_YEAR,
  MONTH_NAMES,
  eventSchema,
  getConventions,
  groupByMonth,
  groupByRegion,
  lastCheckedIso,
  type Convention,
} from '@/lib/conventions';
import { eventsCalloutFor } from '@/lib/eventsCallout';

const PAGE_URL = 'https://tatulogue.com/tattoo-conventions-2027';
// The Events call-out (lib/eventsCallout.js), null while its switch is off.
const EVENTS_HREF = eventsCalloutFor('tattoo-conventions-2027');
const BLUE_GRADIENT = 'linear-gradient(135deg, #2B5876, #000000)';

const conventions = getConventions();
const usCount = conventions.filter(c => c.country === 'US').length;
const caCount = conventions.filter(c => c.country === 'CA').length;
const mxCount = conventions.filter(c => c.country === 'MX').length;
const villainArts = conventions.filter(c => c.isVillainArts);

const lastChecked = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(`${lastCheckedIso()}T00:00:00Z`));

const DESCRIPTION = `${conventions.length} tattoo conventions and expos for ${CONVENTION_YEAR} in the US, Canada and Mexico, by month: dates, cities and venues, each checked on the organizer's own site.`;

export const metadata: Metadata = {
  title: `Tattoo Conventions ${CONVENTION_YEAR}: Dates by Month, US & Canada | Tatulogue`,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: `Tattoo Conventions ${CONVENTION_YEAR}: every show by month`,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: 'Tatulogue',
    type: 'website',
  },
};

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: 'https://tatulogue.com' },
    { '@type': 'ListItem', position: 2, name: `Tattoo conventions ${CONVENTION_YEAR}`, item: PAGE_URL },
  ],
};

// JSON inside <script>: escape "<" so no string in the data can close the tag.
function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors">
      {children}
    </a>
  );
}

function ConventionCard({ c }: { c: Convention }) {
  const place = [c.city, c.regionName, c.country === 'US' ? '' : c.countryName].filter(Boolean).join(', ');
  return (
    <li id={c.id} className="scroll-mt-24 rounded-xl border border-white/[0.08] bg-white/[0.03] p-5 flex flex-col">
      <p className={`text-sm font-semibold mb-1.5 ${c.dates_confirmed ? 'tl-text-warm' : 'text-white/60'}`}>
        {c.dates_confirmed ? (
          <time dateTime={c.start_date}>{c.when}, {CONVENTION_YEAR}</time>
        ) : (
          <>
            <span className="mr-2 inline-block rounded-full border border-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/70">
              Date not confirmed
            </span>
            {c.when}
          </>
        )}
      </p>
      <h3 className="text-lg font-bold leading-snug mb-1">{c.name}</h3>
      <p className="text-white/70 text-sm">{place}</p>
      {(c.venue || c.address) && <p className="text-white/45 text-sm mt-0.5">{c.venue || c.address}</p>}
      {c.publicNote && <p className="text-white/45 text-sm mt-2 leading-relaxed">{c.publicNote}</p>}
      <p className="mt-auto pt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <ExternalLink href={c.official_url}>Official site ↗</ExternalLink>
        {c.source_url !== c.official_url && <ExternalLink href={c.source_url}>Date source ↗</ExternalLink>}
      </p>
    </li>
  );
}

export default function TattooConventionsPage() {
  const months = groupByMonth(conventions);
  const regions = groupByRegion(conventions);
  const events = eventSchema(conventions);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(events) }} />

      <SiteHeader webHref={webAppUrl({ medium: 'header', campaign: 'header_join' }, `conventions_${CONVENTION_YEAR}`)} />

      {/* Hero */}
      <section className="relative overflow-hidden pt-32 pb-12 border-b border-white/8">
        <div
          className="absolute -bottom-24 -left-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(43,88,118,0.4), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-6xl mx-auto px-6">
          <p className="text-xs tracking-[0.3em] font-medium mb-5 text-white/60">
            TATTOO CONVENTIONS {CONVENTION_YEAR}
          </p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Every tattoo convention in {CONVENTION_YEAR},{' '}
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: BLUE_GRADIENT }}>
              month by month.
            </span>
          </h1>
          <p className="text-white/65 text-base sm:text-lg max-w-2xl leading-relaxed">
            {conventions.length} tattoo conventions and expos across the United States ({usCount}), Canada ({caCount})
            and Mexico ({mxCount}), from {MONTH_NAMES[months[0].month - 1]} to {MONTH_NAMES[months[months.length - 1].month - 1]}{' '}
            {CONVENTION_YEAR}. Each one links to the organizer&apos;s
            own page, where we read the dates. Shows that haven&apos;t posted {CONVENTION_YEAR} dates yet are marked
            &ldquo;date not confirmed&rdquo;, with the month they usually run.
          </p>
          <p className="mt-4 text-sm text-white/45">
            Last checked: <time dateTime={lastCheckedIso()}>{lastChecked}</time>. Dates can change, so confirm with the
            organizer before you book travel.
          </p>

          <nav aria-label="Jump to a month" className="mt-8 flex flex-wrap gap-2">
            {months.map(({ month, items }) => (
              <a
                key={month}
                href={`#${MONTH_NAMES[month - 1].toLowerCase()}`}
                className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-sm text-white/75 hover:border-white/35 hover:text-white transition-colors"
              >
                {MONTH_NAMES[month - 1].slice(0, 3)} <span className="text-white/40">{items.length}</span>
              </a>
            ))}
          </nav>
          <nav aria-label="Jump to a country" className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {regions.map(group => (
              <a key={group.country} href={`#${group.country.toLowerCase()}`} className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                {group.countryName} by {group.country === 'US' ? 'state' : group.country === 'CA' ? 'province' : 'state'} →
              </a>
            ))}
            <a href="#villain-arts" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
              Villain Arts {CONVENTION_YEAR} tour →
            </a>
          </nav>

          {EVENTS_HREF && <EventsCallout href={EVENTS_HREF} className="mt-10 max-w-3xl" />}
        </div>
      </section>

      {/* By month */}
      <div className="max-w-6xl mx-auto px-6 py-12 space-y-14">
        {months.map(({ month, items }) => (
          <section key={month} id={MONTH_NAMES[month - 1].toLowerCase()} className="scroll-mt-24">
            <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight mb-1">
              Tattoo conventions in {MONTH_NAMES[month - 1]} {CONVENTION_YEAR}
            </h2>
            <p className="text-white/45 text-sm mb-6">
              {items.length} {items.length === 1 ? 'show' : 'shows'} in{' '}
              {Array.from(new Set(items.map(c => c.city))).join(', ')}
            </p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(c => (
                <ConventionCard key={c.id} c={c} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* The one app call-out: while the Events call-out is on, it sits under the hero instead. */}
      {!EVENTS_HREF && (
      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'conventions', campaign: `conventions_${CONVENTION_YEAR}`, content: `tattoo-conventions-${CONVENTION_YEAR}` }}
            src={`conventions_${CONVENTION_YEAR}`}
            placement={`conventions_${CONVENTION_YEAR}`}
            heading="Find the artists before the convention."
            body="Tatulogue lets you find tattoo artists by style and location, see their work, and follow the ones you like. Free on iPhone and Android."
          />
        </div>
      </section>
      )}

      {/* By state and province */}
      <div className="max-w-6xl mx-auto px-6 py-14 space-y-12">
        {regions.map(group => (
          <section key={group.country} id={group.country.toLowerCase()} className="scroll-mt-24">
            <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight mb-6">
              Tattoo conventions {CONVENTION_YEAR} in {group.country === 'US' ? 'the US' : group.countryName}, by{' '}
              {group.country === 'CA' ? 'province' : 'state'}
            </h2>
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {group.regions.map(region => (
                <div key={region.id} id={region.id} className="scroll-mt-24">
                  <h3 className="text-base font-bold mb-2">
                    {region.name} <span className="text-white/40 font-normal">({region.items.length})</span>
                  </h3>
                  <ul className="space-y-1.5 text-sm">
                    {region.items.map(c => (
                      <li key={c.id}>
                        <a href={`#${c.id}`} className="text-white/75 hover:text-white">
                          {c.name}
                        </a>
                        <span className="text-white/40">
                          {' '}
                          · {c.city} · {c.dates_confirmed ? c.when : 'date not confirmed'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}

        <section id="villain-arts" className="scroll-mt-24">
          <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Villain Arts tattoo festival {CONVENTION_YEAR} schedule
          </h2>
          <p className="text-white/60 leading-relaxed max-w-3xl mb-6">
            Villain Arts runs the biggest touring series on this list: {villainArts.length} US stops in{' '}
            {CONVENTION_YEAR}, each its own weekend in its own city. Here they are in order. The dates come from each
            show&apos;s own page on the{' '}
            <ExternalLink href="https://www.villainarts.com/">Villain Arts site</ExternalLink>, not its combined events
            list.
          </p>
          <ol className="grid gap-x-10 gap-y-1.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {villainArts.map(c => (
              <li key={c.id}>
                <a href={`#${c.id}`} className="text-white/75 hover:text-white">
                  {c.city}, {c.region}
                </a>
                <span className="text-white/40"> · {c.dates_confirmed ? c.when : 'date not confirmed'}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="max-w-3xl">
          <h2 className="font-display text-2xl font-black tracking-tight mb-3">Before you go</h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              Tickets, hours and artist lists live on each organizer&apos;s site, so start there. If you want to get
              tattooed at a show, look up the artists who are booked for it and check whether they take appointments
              ahead of time, rather than counting on a walk-in slot.
            </p>
            <p>
              Getting tattooed on the road means healing on the road. Our{' '}
              <Link href="/blog/tattoo-aftercare-guide" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                aftercare guide
              </Link>{' '}
              covers the first few weeks, and{' '}
              <Link href="/blog/how-to-vet-a-tattoo-artist" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                how to vet a tattoo artist
              </Link>{' '}
              helps you pick who to sit with.
            </p>
            <p>
              Going sooner? Our{' '}
              <Link href="/blog/tattoo-conventions-winter-2026" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                winter 2026–27 tattoo conventions guide
              </Link>{' '}
              covers shows from November 2026 through February 2027, and the{' '}
              <Link href="/blog/tattoo-conventions-fall-2026" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                fall 2026 guide
              </Link>{' '}
              has the season just past, with tips on what to expect at a show.
            </p>
            <p className="text-sm text-white/45">
              Spotted a wrong date, or a show we missed? Tell us through our{' '}
              <Link href="/contact" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                contact page
              </Link>
              , with a link to the organizer&apos;s page.
            </p>
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
