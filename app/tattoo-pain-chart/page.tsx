import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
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
  scoreSpread,
} from '@/lib/painChart';
import PainChart from './PainChart';
import { paintStyle } from '@/lib/chartColours';

const SITE_URL = 'https://tatulogue.com';
const PAIN_PATH = '/tattoo-pain-chart';
const PAIN_URL = `${SITE_URL}${PAIN_PATH}`;
// The /app smart link's src for every app link on this page (src/worker.js
// logs it in app_link_visits).
const SRC = 'tool_pain';
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const TITLE = 'Tattoo Pain Chart: How Much Does a Tattoo Hurt by Body Part? | Tatulogue';
const DESCRIPTION =
  'Free interactive tattoo pain chart. Tap a spot on the body to see how much it tends to hurt and why: bone, nerves or thin skin, with what five published pain charts say. No AI.';

function readOnLong(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${READ_ON}T00:00:00Z`),
  );
}

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // The Spanish (Mexico) version is /donde-duele-mas-tatuarse.
  alternates: {
    canonical: PAIN_URL,
    languages: { 'en-US': PAIN_URL, 'es-MX': `${SITE_URL}/donde-duele-mas-tatuarse`, 'x-default': PAIN_URL },
  },
  openGraph: {
    title: 'Tattoo pain chart: tap a spot, see how much it hurts',
    description: DESCRIPTION,
    url: PAIN_URL,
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
      { '@type': 'ListItem', position: 2, name: 'Tattoo pain chart', item: PAIN_URL },
    ],
  };
}

function pageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Tattoo pain chart',
    description: DESCRIPTION,
    url: PAIN_URL,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    dateModified: READ_ON,
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', name: 'Tatulogue', url: SITE_URL },
  };
}

function printedScore(id: string): string {
  const spot = rankedSpots().find(s => s.id === id);
  const sp = spot ? scoreSpread(spot) : null;
  if (!sp) return '';
  return sp.low === sp.high ? `${sp.low}/10` : `${sp.low} to ${sp.high}/10`;
}

export default function TattooPainChartPage() {
  const faq = painFaq();
  const appHref = smartLinkUrl(SRC);
  const web = webAppUrl({ medium: 'pain_tool', campaign: SRC }, SRC);
  const ranked = rankedSpots();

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
            <span className="text-white/70">Tattoo pain chart</span>
          </nav>
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">FREE TOOL · NO AI</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Tattoo pain chart
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
            How much will your tattoo hurt? Tap a spot on the body to see how painful it tends to be, and why: bone
            under the skin, nerve endings, thin skin or padding. Each level draws on up to five published tattoo pain
            charts we read on <time dateTime={READ_ON}>{readOnLong()}</time>, and every one is linked below. Pain varies from
            person to person, so treat this as a guide.
          </p>
        </div>
      </section>

      <div data-app-bar-avoid className="max-w-5xl mx-auto px-6 py-12 space-y-16">
        <section aria-label="Pain chart">
          <PainChart appHref={appHref} />
        </section>

        {/* Full table */}
        <section aria-labelledby="by-spot">
          <h2 id="by-spot" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Tattoo pain by body part, most to least painful
          </h2>
          <p className="text-white/65 leading-relaxed max-w-3xl mb-6">
            Every spot on the chart in one table. The last column shows the numbers out of 10 that Removery and Zensa
            print, where they rate the spot; the other three sources only sort spots into groups.
          </p>
          <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
            <table className="w-full text-sm">
              <thead className="bg-white/[0.03] text-left text-white/55">
                <tr>
                  <th className="px-4 py-3 font-medium">Spot</th>
                  <th className="px-4 py-3 font-medium">Level</th>
                  <th className="px-4 py-3 font-medium">Sources rating it</th>
                  <th className="px-4 py-3 font-medium">Scores printed</th>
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
                        {s.ratings.length} of {RATING_SOURCES.length}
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
        <section aria-labelledby="why" className="max-w-3xl">
          <h2 id="why" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Why some spots hurt more
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              The sources agree on the reasons, if not always on the spots.{' '}
              <a href={SOURCES.healthline.href} target="_blank" rel="noopener" className={ACCENT}>
                Healthline
              </a>{' '}
              sums it up: the most painful places are those with the least fat, the most nerve endings and the thinnest
              skin, and bony areas usually hurt a lot. The spots that hurt less are padded with some fat, have few nerve
              endings and aren&apos;t close to bones.
            </p>
            <ul className="space-y-2 list-disc pl-5 marker:text-white">
              <li>
                <strong className="text-white">Bone close under the skin.</strong> Ribs, spine, elbows, shins, ankles,
                hands and feet: there is little between the needle and the bone.
              </li>
              <li>
                <strong className="text-white">Nerve endings.</strong> The armpit, groin, inner arm, inner wrist and the
                back of the knee have many of them, the sources say.
              </li>
              <li>
                <strong className="text-white">Thin skin.</strong> Inner arms, wrists, shins and feet have thin skin;
                the back has fairly thick skin, which is part of why it rates low.
              </li>
              <li>
                <strong className="text-white">Padding.</strong> Fat and muscle cushion the needle. The outer thigh,
                outer upper arm, shoulder and forearm come out low for that reason.
              </li>
            </ul>
          </div>
        </section>

        {/* What else changes it */}
        <section aria-labelledby="else" className="max-w-3xl">
          <h2 id="else" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            What else changes how much it hurts
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              The spot is only part of it. In a{' '}
              <a href={SOURCES.witkos.href} target="_blank" rel="noopener" className={ACCENT}>
                2020 study of 1,092 tattooed adults
              </a>
              , the factors that increased pain during tattooing were a higher level of education, time, the level of
              stress and pain medication taken before the session. The authors count bleeding too, though that result was borderline (p = 0.052). Women and men
              reported the same pain during tattooing; women reported more after it.
            </p>
            <p>
              Healthline adds your own pain tolerance, and that people who already have tattoos may have a higher
              pressure pain threshold. A heavy-handed artist can make it hurt more, shading with several needles at
              once tends to hurt more than a single line, and being distracted helps.
            </p>
            <p>
              For the day itself, Zensa says to arrive after a full night of sleep and eat a substantial meal, Removery
              to take breaks in a long session, and all three say to skip alcohol: Removery and Zensa because it can thin
              the blood, Kingpin because it can increase bleeding. Some shops offer numbing creams to put on the skin before tattooing, Kingpin notes. Our advice: ask your artist before you use any. Soreness and swelling can
              last up to a week, Medical News Today says; pain that lasts or gets worse is a reason to see a doctor. Our{' '}
              <Link href="/blog/tattoo-aftercare-guide" className={ACCENT}>
                aftercare guide
              </Link>{' '}
              covers the healing.
            </p>
          </div>
        </section>

        {/* Method */}
        <section aria-labelledby="method" className="max-w-3xl">
          <h2 id="method" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            How the levels are worked out
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              No AI and no survey of our own. We read five published tattoo pain charts on {readOnLong()} and wrote
              down how each one rates every spot, as printed. Two print a number out of 10; three only sort spots into
              groups. Then each rating becomes one vote:
            </p>
            <ol className="space-y-2 list-decimal pl-5 marker:text-white">
              <li>
                <strong className="text-white">Numbers.</strong> Under {VOTE_RULE.middleFrom} out of 10 is a lower vote,{' '}
                {VOTE_RULE.middleFrom} to 7 a middle vote, and {VOTE_RULE.higherFrom} or more a higher vote. A range like
                7-8 counts by its middle.
              </li>
              <li>
                <strong className="text-white">Groups.</strong> A page&apos;s least painful group is a lower vote, its most
                painful group a higher vote, and a group in between a middle vote.
              </li>
              <li>
                <strong className="text-white">Level.</strong> The spot&apos;s level is the middle (median) of its votes,
                so where several charts rate a spot, one odd rating can&apos;t drag it. With an even number of votes it can land between two steps, which gives
                the {LEVELS.length} levels from {LEVELS[0].label.toLowerCase()} to {LEVELS[LEVELS.length - 1].label.toLowerCase()}.
              </li>
            </ol>
            <p>
              Kingpin rates &ldquo;Thighs&rdquo; and &ldquo;Upper Arm&rdquo; as a whole; we count those for the outer
              thigh and outer upper arm, because the other sources rate the inner side on its own, and higher. The tap
              panel shows each source&apos;s own rating, and says when the sources disagree or only one rates
              the spot. For the long read, with tips for the chair, see our{' '}
              <Link href="/blog/tattoo-pain-chart" className={ACCENT}>
                tattoo pain guide
              </Link>{' '}
              and the{' '}
              <Link href="/blog/tattoo-placement-guide" className={ACCENT}>
                placement guide
              </Link>
              . En español:{' '}
              <Link href="/donde-duele-mas-tatuarse" className={ACCENT} hrefLang="es">
                ¿dónde duele más tatuarse?
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Find an artist */}
        <section aria-labelledby="find" className="max-w-3xl">
          <h2 id="find" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Picked your spot? Find the artist
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              A good artist makes a hard spot easier: they know how long to work before a break and how the design will
              sit there. Ask them about the placement before you book.
            </p>
            <p>
              In Tatulogue, open Search, then Advanced Filters, and pick a Tattoo Style. Type your city under Location
              and pick it from the list, or tap &ldquo;Artists Near Me&rdquo;. Go through each artist&apos;s Portfolio
              for work on the spot you want, then use the Message button on their profile to ask. To budget the piece,
              our{' '}
              <Link href="/tattoo-cost-calculator" className={ACCENT}>
                tattoo cost calculator
              </Link>{' '}
              gives a range by size and placement.
            </p>
            <p>
              <a href={appHref} data-app-cta="tool_pain_find" className={`${ACCENT} font-semibold`}>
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
            {Object.entries(SOURCES).map(([id, s]) => (
              <li key={id}>
                <a href={s.href} target="_blank" rel="noopener" className={ACCENT}>
                  {s.name}
                </a>
                , &ldquo;{s.title}&rdquo; · {s.kind} · {s.dated} · {s.scale}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-white/40 leading-relaxed">
            Where a page contradicts itself we say so: Removery lists the sternum (8 out of 10) under its least painful
            spots and the knees (also 8) under its most painful. Zensa sells numbing cream. This chart is a guide from
            published sources, not medical advice. Something off or out of date? Tell us on our{' '}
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
            tag={{ medium: 'pain_tool', campaign: SRC }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            heading={<>Know the spot? Find your artist.</>}
            body="Search artists by style and city, go through their portfolios and message them about your placement. Free on iPhone and Android."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
