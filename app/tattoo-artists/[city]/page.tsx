import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { CONVENTION_YEAR } from '@/lib/conventions';
import { artistPath, cityDirectoryArtists, initials, listName } from '@/lib/artistPages';
import {
  INDEX_PATH,
  artistsInCityItself,
  breadcrumbSchema,
  cityArtistPages,
  cityConventions,
  cityCopy,
  cityFaq,
  cityPageSchema,
  cityPath,
  citySrc,
  cityUrl,
  countedMonth,
  countedOnIso,
  countedOnLong,
  faqSchema,
  getCities,
  getCity,
  jsonLd,
  neighbourList,
  styleGuide,
  styleWords,
  topStyles,
  townList,
  type CityRecord,
} from '@/lib/cities';

const ACCENT = 'text-[#9db8d4] hover:text-white transition-colors';
const ENERGY_GRADIENT = 'linear-gradient(135deg, #F12711, #F5AF19)';

export function generateStaticParams() {
  return getCities().map(c => ({ city: c.slug }));
}

// Search results cut descriptions at about 160 characters.
const MAX_DESCRIPTION = 159;

function describe(c: CityRecord): string {
  const top = topStyles(c, 3)
    .map(s => styleWords(s.name))
    .join(', ');
  // A city counted on its own (no towns next door) is "in", not "in and around".
  const where = c.towns.length > 1 ? `in and around ${c.city}` : `in ${c.city}`;
  // Longest wording first; use the first one that fits. Long town lists or
  // style names (Chicago's "black and grey") push the full form past the limit.
  const candidates = [
    `${c.artists} verified tattoo artists in ${townList(c)} on TATULOGUE (${countedMonth()}): ${top} and more. How to pick one, book, and what to know in ${c.stateName}.`,
    `${c.artists} verified tattoo artists ${where} on TATULOGUE: ${top} and more. How to pick one, book, and ${c.stateName}’s rules.`,
    `${c.artists} verified tattoo artists ${where}: ${top} and more. How to pick one, book, and ${c.stateName}’s rules.`,
    `${c.artists} verified tattoo artists ${where}, ${c.state}, on TATULOGUE. How to pick one, book, and ${c.stateName}’s rules.`,
  ];
  return candidates.find(d => d.length <= MAX_DESCRIPTION) ?? candidates[candidates.length - 1];
}

export function generateMetadata({ params }: { params: { city: string } }): Metadata {
  const c = getCity(params.city);
  if (!c) return {};
  const title = `Tattoo Artists in ${c.city}, ${c.state}: Styles & Booking | TATULOGUE`;
  const description = describe(c);
  return {
    title,
    description,
    alternates: { canonical: cityUrl(c) },
    openGraph: {
      title: `Tattoo artists in ${c.city}, ${c.stateName}`,
      description,
      url: cityUrl(c),
      siteName: 'TATULOGUE',
      type: 'website',
    },
  };
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
      <p className="font-display text-2xl sm:text-3xl font-black tracking-tight">{value}</p>
      <p className="text-xs sm:text-sm text-white/55 leading-snug">{label}</p>
    </div>
  );
}

/**
 * One artist: their profile picture (the same one their TATULOGUE page shows),
 * name, shop, town and styles. No tattoo photos: those stay in the app.
 */
function ArtistCard({
  href,
  name,
  avatar,
  where,
  styles,
}: {
  href: string;
  name: string;
  avatar?: string | null;
  where: string;
  styles: string[];
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex h-full items-center gap-4 rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 hover:border-white/25 transition-colors"
      >
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt=""
            width={56}
            height={56}
            loading="lazy"
            className="h-14 w-14 shrink-0 rounded-full object-cover bg-[#0c0c14]"
          />
        ) : (
          <span
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#0c0c14] border border-white/10 font-display font-black text-white/80"
            aria-hidden
          >
            {initials(name)}
          </span>
        )}
        <span className="min-w-0">
          <span className="block font-semibold text-white break-words">{name}</span>
          <span className="block text-sm text-white/55">{where}</span>
          {styles.length > 0 && <span className="block text-sm text-white/45">{styles.slice(0, 3).join(', ')}</span>}
        </span>
      </Link>
    </li>
  );
}

function StyleBars({ c }: { c: CityRecord }) {
  return (
    <ul className="space-y-2.5">
      {c.styles.map(s => {
        const guide = styleGuide(s.name);
        const pct = Math.round((s.artists / c.artists) * 100);
        return (
          <li key={s.name} className="grid grid-cols-[minmax(0,9.5rem)_1fr_auto] sm:grid-cols-[12rem_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate text-white/80">
              {guide ? (
                <Link href={guide.href} className={ACCENT} title={guide.label}>
                  {s.name}
                </Link>
              ) : (
                s.name
              )}
            </span>
            <span className="h-2 rounded-full bg-white/[0.06] overflow-hidden" aria-hidden>
              <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: ENERGY_GRADIENT }} />
            </span>
            <span className="tabular-nums whitespace-nowrap text-white/55 text-right">
              {s.artists} of {c.artists}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default function CityPage({ params }: { params: { city: string } }) {
  const c = getCity(params.city);
  if (!c) notFound();

  const copy = cityCopy(c);
  const src = citySrc(c);
  const appHref = smartLinkUrl(src);
  const web = webAppUrl({ medium: 'city_page', campaign: src, content: c.slug }, src);
  const faq = cityFaq(c);
  const conventions = cityConventions(c);
  const listed = cityDirectoryArtists(c);
  // Hand-made pages for artists the directory doesn't list (an industry page,
  // or an artist outside the snapshot) still get their link.
  const artistPages = cityArtistPages(c).filter(p => !listed.some(a => a.curatedSlug === p.slug));
  const others = getCities().filter(o => o.slug !== c.slug);
  const inCity = artistsInCityItself(c);
  const neighbours = neighbourList(c);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema(c)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(cityPageSchema(c, describe(c))) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(faq)) }} />

      <SiteHeader source={src} webHref={web} />

      {/* Hero */}
      <section className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(241,39,17,0.22), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-white/45">
            <Link href="/" className="hover:text-white">TATULOGUE</Link>
            <span className="mx-2">/</span>
            <Link href={INDEX_PATH} className="hover:text-white">Tattoo artists by city</Link>
            <span className="mx-2">/</span>
            <span className="text-white/70">{c.city}</span>
          </nav>
          <p className="text-xs tracking-[0.3em] font-medium mb-5 text-[#F5AF19]">
            TATTOO ARTISTS · {c.city.toUpperCase()}, {c.stateName.toUpperCase()}
          </p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            Tattoo artists in {c.city}, {c.stateName}
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">{copy.lead}</p>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl">
            <Stat value={c.artists} label={neighbours ? `verified artists in ${c.city} and next door` : `verified artists in ${c.city}`} />
            <Stat value={c.artistsWithWork} label="with work posted in the app" />
            <Stat value={c.posts} label="posts in the app" />
            <Stat value={c.styles.length} label="styles tagged" />
          </div>
          <p className="mt-3 text-sm text-white/45">
            Counted on <time dateTime={countedOnIso()}>{countedOnLong()}</time> from verified artist profiles in the
            TATULOGUE app.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={appHref}
              data-app-cta={`${src}_hero`}
              className="tl-btn-energy inline-flex rounded-full px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_40px_-8px_rgba(241,39,17,0.8)]"
            >
              See their work in the app &rarr;
            </a>
            <p className="text-sm text-white/50 max-w-xs">Free on iPhone and Android. A free account (18+) is needed to browse.</p>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14 space-y-16">
        {/* Every verified artist in the area with a page on this site */}
        {(listed.length > 0 || artistPages.length > 0) && (
          <section aria-labelledby="featured">
            <h2 id="featured" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Meet the tattoo artists in {c.city}
              {neighbours ? ' and next door' : ''}
            </h2>
            <p className="text-white/60 leading-relaxed max-w-3xl mb-6">
              Each one has a page with their styles, shop and town, and a way to see their work in the app. Busiest
              first, by posts in the app.
            </p>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {listed.map(a => (
                <ArtistCard
                  key={a.slug}
                  href={artistPath(a)}
                  name={listName(a)}
                  avatar={a.avatar}
                  where={`${a.shop ? `${a.shop}, ` : ''}${a.city}`}
                  styles={a.styles}
                />
              ))}
              {artistPages.map(a => (
                <ArtistCard
                  key={a.slug}
                  href={`/artists/${a.slug}`}
                  name={a.name}
                  where={`${a.shopName}, ${a.address.city}`}
                  styles={a.specialties}
                />
              ))}
            </ul>
          </section>
        )}

        {/* Where */}
        <section aria-labelledby="where">
          <h2 id="where" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            Where they work
          </h2>
          <p className="text-white/60 leading-relaxed max-w-3xl mb-6">
            {copy.area}{' '}
            {neighbours ? (
              <>
                {inCity} of the {c.artists} work in {c.city} itself; the rest are in {neighbours}.
              </>
            ) : (
              <>All {c.artists} work in {c.city} itself.</>
            )}
          </p>
          <ul className="flex flex-wrap gap-2.5">
            {c.towns.map(t => (
              <li key={t.name} className="rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-sm text-white/80">
                {t.name} <span className="text-white/45">{t.artists}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Styles */}
        <section aria-labelledby="styles">
          <h2 id="styles" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            What {c.city} tattoo artists do
          </h2>
          <div className="grid gap-10 md:grid-cols-[1fr_1.1fr]">
            <div className="space-y-4 text-white/65 leading-relaxed">
              {copy.styleTake.map(p => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
              <p className="text-sm text-white/45">
                Artists pick their own style tags, and most pick several. Not sure what a style is? Start with our{' '}
                <Link href="/blog/tattoo-styles-guide-2026" className={ACCENT}>
                  tattoo styles guide
                </Link>
                , or see{' '}
                <Link href="/tattoo-styles" className={ACCENT}>
                  artists by style
                </Link>
                .
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-white/40 mb-4">
                Artists tagging each style · {countedMonth()}
              </p>
              <StyleBars c={c} />
            </div>
          </div>
        </section>

        {/* How to pick and book */}
        <section aria-labelledby="pick">
          <h2 id="pick" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-6">
            How to find and book the right artist in {c.city}
          </h2>
          <ol className="grid gap-5 md:grid-cols-2">
            <li className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
              <p className="text-[#F5AF19] text-sm font-semibold mb-1.5">1. Pick the style first</p>
              <p className="text-white/65 text-sm leading-relaxed">
                The closest shop is rarely the right one. Decide what you want (black and grey, traditional, fine
                line) and look for someone who does it every week. Our guide on{' '}
                <Link href="/blog/how-to-find-a-tattoo-artist-near-me" className={ACCENT}>
                  finding a tattoo artist near you
                </Link>{' '}
                goes step by step.
              </p>
            </li>
            <li className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
              <p className="text-[#F5AF19] text-sm font-semibold mb-1.5">2. Search {c.city} in the app</p>
              <p className="text-white/65 text-sm leading-relaxed">
                In TATULOGUE, open Search and type &ldquo;{c.city}&rdquo;. To narrow it, open Advanced Filters, type{' '}
                {c.city} under Location, pick it from the list, then choose a Tattoo Style.
                {neighbours ? <> Search {neighbours} the same way.</> : null} Already in town? &ldquo;Artists Near
                Me&rdquo; uses your phone&apos;s location for that search only, with a radius you set.
              </p>
            </li>
            <li className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
              <p className="text-[#F5AF19] text-sm font-semibold mb-1.5">3. Judge the work, not the follower count</p>
              <p className="text-white/65 text-sm leading-relaxed">
                Go through each artist&apos;s Portfolio. Look for your style done more than once, clean lines, and healed
                shots, not just fresh photos under ring lights. The &ldquo;Verified Artist&rdquo; badge means TATULOGUE
                checked their documents; it doesn&apos;t grade the art. Then run through{' '}
                <Link href="/blog/how-to-vet-a-tattoo-artist" className={ACCENT}>
                  how to vet a tattoo artist
                </Link>
                .
              </p>
            </li>
            <li className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
              <p className="text-[#F5AF19] text-sm font-semibold mb-1.5">4. Book the way they ask</p>
              <p className="text-white/65 text-sm leading-relaxed">
                Every profile has a Message button, so you can ask about a piece right in the app. Some artists also set
                how they book: &ldquo;DM to Book&rdquo; opens that chat, &ldquo;Email to Book&rdquo; opens your email,
                &ldquo;Books Closed&rdquo; means wait. Follow the ones you like so you can find them again.{' '}
                {c.walkIns > 0
                  ? `${c.walkIns} of the ${c.artists} ${c.walkIns === 1 ? 'says' : 'say'} they take walk-ins: turn on “Accepts Walk-ins” under Shop Availability in Advanced Filters.`
                  : `None here say they take walk-ins yet, so plan to book ahead.`}
              </p>
            </li>
          </ol>
          <p className="mt-5 text-sm text-white/45 max-w-3xl">
            Price talk belongs in that first message: most artists quote by the piece or by the hour, and many take a
            deposit. Our breakdowns of{' '}
            <Link href="/blog/how-much-do-tattoos-cost" className={ACCENT}>
              what tattoos cost
            </Link>{' '}
            and{' '}
            <Link href="/blog/how-much-to-tip-a-tattoo-artist" className={ACCENT}>
              tipping
            </Link>{' '}
            help you go in knowing the numbers, and our{' '}
            <Link href="/tattoo-cost-calculator" className={ACCENT}>
              tattoo cost calculator
            </Link>{' '}
            gives a range for your own idea.
          </p>
        </section>

        {/* Local rules */}
        {copy.rules.length > 0 && (
          <section aria-labelledby="rules">
            <h2 id="rules" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Getting tattooed in {c.stateName}: what the rules say
            </h2>
            <ul className="space-y-4 max-w-3xl">
              {copy.rules.map(r => (
                <li key={r.source.href + r.text.slice(0, 16)} className="text-white/65 leading-relaxed">
                  {r.text}{' '}
                  <a href={r.source.href} target="_blank" rel="noopener" className={`${ACCENT} text-sm`}>
                    {r.source.label} ↗
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-white/45 max-w-3xl">
              We read these on the official pages linked above in {countedMonth()}. Rules change, so check with the shop
              or the health department if something matters to your booking.
            </p>
          </section>
        )}

        {/* Healing */}
        <section aria-labelledby="healing" className="max-w-3xl">
          <h2 id="healing" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
            After the session
          </h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            {copy.healing && <p>{copy.healing}</p>}
            <p>
              Your artist&apos;s aftercare instructions come first. For the long version, read our{' '}
              <Link href="/blog/tattoo-aftercare-guide" className={ACCENT}>
                tattoo aftercare guide
              </Link>{' '}
              and{' '}
              <Link href="/blog/tattoo-healing-stages" className={ACCENT}>
                what each healing stage looks like
              </Link>
              .
            </p>
          </div>
        </section>

        {/* Conventions */}
        {conventions.length > 0 && (
          <section aria-labelledby="conventions" className="max-w-3xl">
            <h2 id="conventions" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">
              Tattoo conventions near {c.city} in {CONVENTION_YEAR}
            </h2>
            <ul className="space-y-2.5">
              {conventions.map(conv => (
                <li key={conv.id} className="text-white/70">
                  <Link href={`/tattoo-conventions-${CONVENTION_YEAR}#${conv.id}`} className={ACCENT}>
                    {conv.name}
                  </Link>
                  <span className="text-white/45">
                    {' '}
                    · {conv.city}, {conv.region} · {conv.dates_confirmed ? `${conv.when}, ${CONVENTION_YEAR}` : conv.when}
                    {conv.venue ? ` · ${conv.venue}` : ''}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-white/45">
              A convention is a good way to meet artists in person and see healed work up close. Every show for{' '}
              {CONVENTION_YEAR} is on our{' '}
              <Link href={`/tattoo-conventions-${CONVENTION_YEAR}`} className={ACCENT}>
                conventions calendar
              </Link>
              .
            </p>
          </section>
        )}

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
      </div>

      {/* App call-out */}
      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'city_page', campaign: src, content: c.slug }}
            src={src}
            placement={src}
            qrSrc={src}
            heading={<>Find your {c.city} artist.</>}
            body={`Search ${c.city} by style, go through the work, follow the artists you like and message them to book. Free on iPhone and Android.`}
          />
        </div>
      </section>

      {/* Other cities */}
      <section className="max-w-5xl mx-auto px-6 py-14">
        <h2 className="font-display text-xl font-black tracking-tight mb-4">Other cities</h2>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {others.map(o => (
            <li key={o.slug}>
              <Link href={cityPath(o)} className={ACCENT}>
                Tattoo artists in {o.city}, {o.state}
              </Link>
              <span className="text-white/40"> · {o.artists}</span>
            </li>
          ))}
          <li>
            <Link href={INDEX_PATH} className={ACCENT}>
              All cities →
            </Link>
          </li>
        </ul>
        <p className="mt-6 text-xs text-white/40 max-w-3xl leading-relaxed">
          How we count: verified artist profiles in the TATULOGUE app whose shop is in {townList(c)}, as of{' '}
          {countedOnLong()}. Artists still waiting on verification aren&apos;t counted, though some may already show up
          in the app&apos;s search. Style tags are the artists&apos; own. Something off? Tell us on our{' '}
          <Link href="/contact" className="underline hover:text-white">
            contact page
          </Link>
          .
        </p>
      </section>

      <SiteFooter />
    </main>
  );
}
