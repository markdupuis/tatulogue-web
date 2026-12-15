import Link from 'next/link';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { cityPath, jsonLd } from '@/lib/cities';
import { stylePath } from '@/lib/styles';
import {
  DIRECTORY_PATH,
  SHOW_WORK_ON_WEB,
  artistBreadcrumbSchema,
  artistCity,
  artistDescription,
  artistPath,
  artistSchema,
  artistSrc,
  artistStylePages,
  artistsNear,
  directoryCountedOn,
  displayName,
  listName,
  placeLine,
  type DirectoryArtist,
} from '@/lib/artistPages';

// The page for one verified artist, built from the public profile fields in
// content/artists/directory.json (lib/artistDirectory.js says which). Fans
// land here from search; the buttons send them into the app under the
// artist's own src (artist_<handle>), so app_link_visits counts the page.

// Colours. The owner's rule comes first: logo and name white only; colours are
// gradients, orange to red for fans and blue with black (and white) for
// artists; no violet, no amber (the owner, 15 Dec 2026, written up with hex
// values in the project's brand/colors.md). Where each value comes from:
// - ARTIST_BLUE #2B5876: the app's artistGradientStart (Tat-logue
//   lib/theme.dart line 19), the blue the owner's "blue with black" starts on.
// - ARTIST_BLACK #000000: the app's pureBlack (lib/theme.dart line 7), where
//   the artist gradient now ends (it ended in violet #4E4376 before; the
//   owner's rule overrules that).
// - HERO_GLOW: ARTIST_BLUE at 35% opacity, so the glow is the same blue.
// - Links and small accent text: white (rule 5 of brand/colors.md: small
//   accent text in artist pieces is white; no light blue, no violet).
// - Page ground #07070d and panel #0c0c14: the site's own near-black (app/
//   HomeClient.tsx and the city, style and tool pages), unchanged.
// - The orange app button (tl-btn-energy) comes from SiteChrome, shared by the
//   whole site; recolouring it is a site-wide change, not this page's.
const ARTIST_BLUE = '#2B5876';
const ARTIST_BLACK = '#000000';
const ARTIST_GRADIENT = `linear-gradient(135deg, ${ARTIST_BLUE}, ${ARTIST_BLACK})`;
const HERO_GLOW = 'rgba(43,88,118,0.35)';
const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';

const PAGE_STYLES = `
  .tl-avatar-ring { background: ${ARTIST_GRADIENT}; }
  .tl-chip { border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.04); }
  .tl-chip-link:hover { border-color: rgba(255,255,255,0.6); }
`;

function initials(name: string): string {
  const letters = name.replace(/^@/, '').match(/\p{L}|\p{N}/gu) || [];
  return letters.slice(0, 2).join('').toUpperCase();
}

function longDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

export default function DirectoryArtistPage({ artist: a }: { artist: DirectoryArtist }) {
  const name = displayName(a);
  const src = artistSrc(a);
  const appHref = smartLinkUrl(src);
  const web = webAppUrl({ medium: 'artist_page', campaign: src, content: a.slug }, src);
  const city = artistCity(a);
  const stylePages = artistStylePages(a);
  const styleHref = new Map(stylePages.map(s => [s.name, stylePath(s)]));
  const near = artistsNear(a, 6);
  const description = artistDescription(a);
  const showWork = SHOW_WORK_ON_WEB && a.work.length > 0;
  const countedOn = directoryCountedOn();
  const postsLine =
    a.posts === 0
      ? `${name} hasn’t posted work yet. Follow them in the app to see it when they do.`
      : `${name} has ${a.posts === 1 ? '1 post' : `${a.posts} posts`} in the app.`;

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES + PAGE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(artistSchema(a, description)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(artistBreadcrumbSchema(a, city)) }} />

      <SiteHeader source={src} webHref={web} />

      {/* Hero */}
      <section className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: `radial-gradient(circle, ${HERO_GLOW}, transparent 70%)` }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs text-white/45">
            <Link href="/" className="hover:text-white">Tatulogue</Link>
            <span className="mx-2">/</span>
            <Link href={DIRECTORY_PATH} className="hover:text-white">Verified artists</Link>
            {city && (
              <>
                <span className="mx-2">/</span>
                <Link href={cityPath(city)} className="hover:text-white">{city.city}</Link>
              </>
            )}
            <span className="mx-2">/</span>
            <span className="text-white/70" aria-current="page">{name}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8">
            <div className="tl-avatar-ring shrink-0 rounded-full p-[3px] w-28 h-28 sm:w-36 sm:h-36">
              {a.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={a.avatar}
                  alt={`${name}, tattoo artist in ${placeLine(a)}`}
                  width={144}
                  height={144}
                  className="w-full h-full rounded-full object-cover bg-[#07070d]"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-[#0c0c14] flex items-center justify-center font-display font-black text-3xl text-white/80" aria-hidden>
                  {initials(name)}
                </div>
              )}
            </div>
            <div>
              <p className="text-xs tracking-[0.3em] font-medium mb-3 text-white/70">
                VERIFIED TATTOO ARTIST · {a.city.toUpperCase()}, {a.state}
              </p>
              <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-3">{name}</h1>
              <p className="text-white/60">
                {name.startsWith('@') ? null : <span className="text-white/80">@{a.username}</span>}
                {name.startsWith('@') ? null : <span className="mx-2 text-white/30">·</span>}
                {a.shop ? <>{a.shop}, </> : null}
                {a.city}, {a.stateName}
              </p>
            </div>
          </div>

          {(a.styles.length > 0 || a.walkIns) && (
            <ul className="mt-8 flex flex-wrap gap-2.5" aria-label="Styles">
              {a.styles.map(s => {
                const href = styleHref.get(s);
                return (
                  <li key={s}>
                    {href ? (
                      <Link href={href} className="tl-chip tl-chip-link inline-block rounded-full px-3.5 py-1.5 text-sm text-white/85">
                        {s}
                      </Link>
                    ) : (
                      <span className="tl-chip inline-block rounded-full px-3.5 py-1.5 text-sm text-white/75">{s}</span>
                    )}
                  </li>
                );
              })}
              {a.walkIns && (
                <li>
                  <span className="inline-block rounded-full px-3.5 py-1.5 text-sm text-white" style={{ background: ARTIST_GRADIENT }}>
                    Takes walk-ins
                  </span>
                </li>
              )}
            </ul>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={appHref}
              data-app-cta={`${src}_hero`}
              className="tl-btn-energy inline-flex rounded-full px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_40px_-8px_rgba(241,39,17,0.8)]"
            >
              See {name.startsWith('@') ? 'their' : `${name}’s`} work in the app &rarr;
            </a>
            <a href={web} data-app-cta={`${src}_hero`} className={`${ACCENT} text-sm font-medium`}>
              Or join free on the web
            </a>
          </div>
          <p className="mt-3 text-sm text-white/45 max-w-md">Free on iPhone and Android. A free account (18+) is needed to browse.</p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-14 space-y-16">
        {/* About */}
        {a.bio && (
          <section aria-labelledby="about" className="max-w-3xl">
            <h2 id="about" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-4">
              About {name}
            </h2>
            <div className="space-y-2 text-white/70 leading-relaxed">
              {a.bio.split('\n').map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            <p className="mt-3 text-xs text-white/40">In their own words, from their Tatulogue profile.</p>
          </section>
        )}

        {/* Work */}
        <section aria-labelledby="work">
          <h2 id="work" className="font-display text-2xl md:text-3xl font-black tracking-tight mb-4">
            {name.startsWith('@') ? 'Their work' : `${name}’s work`}
          </h2>
          {showWork ? (
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {a.work.map((url, i) => (
                <li key={url} className="aspect-square overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.03]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Tattoo by ${name}, ${placeLine(a)} (${i + 1} of ${a.work.length})`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-8 max-w-3xl">
              <p className="text-white/75 leading-relaxed">
                {postsLine} On Tatulogue, an artist&apos;s portfolio is for signed-in members: get the free app to go
                through it, follow {name.startsWith('@') ? 'them' : name} and send a message to ask about a piece.
              </p>
              <a
                href={appHref}
                data-app-cta={`${src}_work`}
                className="tl-btn-energy mt-5 inline-flex rounded-full px-5 py-3 text-sm font-semibold text-white"
              >
                {a.posts > 0 ? 'Open the portfolio in the app' : 'Follow them in the app'} &rarr;
              </a>
            </div>
          )}
        </section>

        {/* Find more */}
        <section aria-labelledby="more" className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 id="more" className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">
              More tattoo artists like {name.startsWith('@') ? 'this' : name}
            </h2>
            <ul className="space-y-2.5 text-sm">
              {city && (
                <li>
                  <Link href={cityPath(city)} className={ACCENT}>
                    Tattoo artists in {city.city}, {city.state}
                  </Link>
                  <span className="text-white/45"> · {city.artists} verified</span>
                </li>
              )}
              {stylePages.map(s => (
                <li key={s.slug}>
                  <Link href={stylePath(s)} className={ACCENT}>
                    {s.name} tattoo artists
                  </Link>
                  <span className="text-white/45"> · {s.artists} verified</span>
                </li>
              ))}
              <li>
                <Link href={DIRECTORY_PATH} className={ACCENT}>
                  All verified artists by state →
                </Link>
              </li>
            </ul>
          </div>
          {near.length > 0 && (
            <div>
              <h2 className="font-display text-xl md:text-2xl font-black tracking-tight mb-4">
                {city ? `Also near ${city.city}` : `Also in ${a.stateName}`}
              </h2>
              <ul className="space-y-2.5 text-sm">
                {near.map(o => (
                  <li key={o.slug}>
                    <Link href={artistPath(o)} className={ACCENT}>
                      {listName(o)}
                    </Link>
                    <span className="text-white/45">
                      {' '}
                      · {o.city}
                      {o.styles.length > 0 ? ` · ${o.styles.slice(0, 2).join(', ')}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* App call-out */}
      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'artist_page', campaign: src, content: a.slug }}
            src={src}
            placement={src}
            qrSrc={src}
            webHref={web}
            heading={<>Follow {name} on Tatulogue.</>}
            body={`Go through ${name.startsWith('@') ? 'their' : `${name}’s`} portfolio, follow them, and message them to book. Find more artists in ${a.city} by style. Free on iPhone and Android.`}
          />
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-10">
        <p className="text-xs text-white/40 max-w-3xl leading-relaxed">
          This page shows what {name} shares on their public Tatulogue profile, as of{' '}
          <time dateTime={countedOn}>{longDate(countedOn)}</time>. The &ldquo;Verified Artist&rdquo; badge means
          Tatulogue checked their documents; it doesn&apos;t grade the art. Is this you? Change your profile in the app
          and this page follows at its next update, or ask us to take it down on our{' '}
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
