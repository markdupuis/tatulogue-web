import Link from 'next/link';
import {
  getAllPostMeta,
  lastModifiedIso,
  wasUpdated,
  isSpanish,
  CATEGORY_LABELS,
  type Post,
} from '@/lib/blog';
import { getAuthorByName, authorPersonSchema, SITE_URL } from '@/lib/authors';
import { getPublicImageSize } from '@/lib/image-size';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from './SiteChrome';
import { absoluteImage, postUrl, sectionPath } from './postMetadata';
import AppCta from './AppCta';
import { webAppUrl } from '@/lib/appLinks';
import EventsCallout from './EventsCallout';
import { eventsCalloutFor, splitForCallout } from '@/lib/eventsCallout';
import { srcTag, tagAppStoreLinks, tagPlayStoreLinks, tagWebAppLinks } from '@/lib/appStoreLink';
import InlineStyle from './InlineStyle';

// Colours, by the owner's rules (15 Dec 2026): logo and name white only;
// colour comes as gradients, orange to red (fans) and blue to black (artists);
// everything else black and white, no violet, amber or light blue. Values from
// the app's lib/theme.dart: blue = artistGradientStart, black = pureBlack,
// red = enthusiastGradientStart; the orange is the orange part of the app's own
// fan gradient (see the project's brand/colors.md). Small accent text is white.

const CAT_COLORS: Record<string, string> = {
  education: 'bg-[#2B5876]/30 text-white border-white/15',
  spotlight: 'bg-orange-950/40 text-amber-400 border-orange-800/40',
  trends: 'bg-[#2B5876]/30 text-white border-white/15',
  updates: 'bg-zinc-800/50 text-zinc-300 border-zinc-700/50',
  about: 'bg-orange-950/40 text-amber-400 border-orange-800/40',
};

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const shortDateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// The page's own words around a post written in Spanish (front matter
// `lang: es-MX`), so a Spanish reader doesn't meet English labels and an
// English end block. The site's header and footer stay in English.
const ES = {
  dateFormat: new Intl.DateTimeFormat('es-MX', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
  shortDateFormat: new Intl.DateTimeFormat('es-MX', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
  categories: {
    education: 'Guías',
    spotlight: 'Artistas',
    trends: 'Tendencias',
    updates: 'Novedades',
    about: 'Sobre Tatulogue',
  } as Record<string, string>,
  articles: 'ARTÍCULOS',
  readTime: (n: number) => `${n} min de lectura`,
  updated: 'Actualizado',
  aboutAuthor: 'Sobre el autor',
  writtenBy: 'Escrito por',
  portrait: (name: string) => `Retrato de ${name}`,
  moreFrom: (first: string) => `Más de ${first}`,
  related: 'Más artículos',
  ctaHeading: '¿Buscas a tu próximo tatuador?',
  ctaBody:
    'Busca tatuadores por estilo y ubicación, mira su trabajo y guarda tus ideas en Tatulogue. Gratis en iPhone y Android, y la app está en español.',
  cta: {
    downloadOn: 'Descárgala en el',
    getItOn: 'Disponible en',
    orWeb: 'O únete en la web',
    scan: 'Escanea con tu celular',
  },
  webLabel: 'Únete gratis en la web',
};

const PROSE = `prose prose-invert prose-lg max-w-none
              prose-headings:font-bold prose-headings:tracking-tight
              prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4
              prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3
              prose-p:text-zinc-300 prose-p:leading-relaxed
              prose-a:text-white prose-a:underline prose-a:decoration-white/30 prose-a:underline-offset-4 hover:prose-a:decoration-white
              prose-strong:text-white prose-strong:font-semibold
              prose-blockquote:border-l-white/40 prose-blockquote:bg-[#2B5876]/15 prose-blockquote:rounded-r-lg prose-blockquote:py-1
              prose-code:text-amber-400 prose-code:bg-zinc-900 prose-code:rounded prose-code:px-1.5 prose-code:text-sm
              prose-hr:border-white/10
              prose-li:text-zinc-300
              prose-table:text-sm [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto prose-th:text-zinc-300 prose-td:text-zinc-400 prose-thead:border-white/20 prose-tbody:border-white/10
              prose-img:mx-auto prose-img:h-auto prose-img:rounded-xl prose-img:border prose-img:border-white/8`;

const MAX_BODY_IMAGE_HEIGHT = 560;

// Body images from markdown get lazy loading plus intrinsic dimensions so they reserve
// space before loading, and tall photos are width-capped to stay under a readable height.
// The cover image is handled separately.
function lazyBodyImages(contentHtml: string): string {
  return contentHtml.replace(/<img src="([^"]+)"/g, (_match, src: string) => {
    const size = getPublicImageSize(src);
    if (!size) return `<img loading="lazy" decoding="async" src="${src}"`;
    const maxWidth = Math.min(size.width, Math.round((MAX_BODY_IMAGE_HEIGHT * size.width) / size.height));
    return `<img loading="lazy" decoding="async" width="${size.width}" height="${size.height}" style="max-width:min(100%,${maxWidth}px)" src="${src}"`;
  });
}

export default function PostPage({ post }: { post: Post }) {
  const basePath = sectionPath(post.section);
  const isChangelog = post.section === 'changelog';
  const catLabel = CATEGORY_LABELS[post.category] ?? post.category;
  const catColor = CAT_COLORS[post.category] ?? CAT_COLORS.updates;
  const author = getAuthorByName(post.author);
  const updated = wasUpdated(post);
  const es = isSpanish(post);
  const fmt = es ? ES.dateFormat : dateFormat;
  const shortFmt = es ? ES.shortDateFormat : shortDateFormat;
  const catText = es ? (ES.categories[post.category] ?? catLabel) : catLabel;

  const others = getAllPostMeta(post.section).filter(p => p.slug !== post.slug);
  // A Spanish post lists the other Spanish posts first.
  const related = (
    es
      ? [...others.filter(isSpanish), ...others.filter(p => !isSpanish(p) && p.category === post.category)]
      : others.filter(p => isChangelog || p.category === post.category)
  ).slice(0, 3);

  const url = postUrl(post);
  // The Events call-out (lib/eventsCallout.js): only on the posts listed there,
  // and only while the switch is on. It sits before the body's second <h2>.
  const eventsHref = isChangelog ? null : eventsCalloutFor(post.slug);
  // The page's /app src: "blog_<slug>" or "changelog_<slug>". The end badge and
  // every App Store link written in the post's body carry it, so iPhone visits
  // are counted by post, and so does every link into the web app, so a web
  // sign-up is credited to the post (lib/appStoreLink.js).
  const pageSrc = srcTag(isChangelog ? 'changelog' : 'blog', post.slug);
  const bodyHtml = tagWebAppLinks(tagPlayStoreLinks(tagAppStoreLinks(lazyBodyImages(post.contentHtml), pageSrc), pageSrc), pageSrc);
  const [bodyStart, bodyRest] = eventsHref ? splitForCallout(bodyHtml) : [bodyHtml, ''];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    author: author
      ? authorPersonSchema(author)
      : { '@type': 'Organization', name: post.author, url: SITE_URL },
    publisher: {
      '@type': 'Organization',
      name: 'Tatulogue',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.svg` },
    },
    datePublished: post.date,
    dateModified: lastModifiedIso(post),
    image: [absoluteImage(post.coverImage)],
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    url,
    ...(post.lang ? { inLanguage: post.lang } : {}),
  };

  return (
    <main className="min-h-screen antialiased font-body" style={{ backgroundColor: '#07070d' }}>
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {post.faqSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(post.faqSchema) }} />
      )}

      <SiteHeader webHref={webAppUrl({ medium: 'header', campaign: 'header_join' }, pageSrc)} lang={post.lang} />

      {/* data-app-bar-avoid: the desktop app card (AppBar) keeps clear of this article's columns. */}
      <article lang={post.lang} data-app-bar-avoid>
        <header className="pt-28 pb-10 border-b border-white/[0.08]">
          <div className="max-w-3xl mx-auto px-6">
            <p
              className="text-xs tracking-[0.3em] font-medium mb-5 text-white/60"
            >
              {isChangelog ? 'CHANGELOG' : es ? ES.articles : 'ARTICLES'}
            </p>
            <div className="flex items-center gap-3 mb-6">
              {isChangelog ? (
                <Link
                  href="/changelog"
                  className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-widest border ${catColor}`}
                >
                  {catLabel}
                </Link>
              ) : (
                <Link
                  href={`/blog?category=${post.category}`}
                  className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-widest border ${catColor}`}
                >
                  {catText}
                </Link>
              )}
              <span className="text-zinc-500 text-sm">{es ? ES.readTime(post.readTime) : `${post.readTime} min read`}</span>
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-black tracking-tight leading-[1.1] mb-5">{post.title}</h1>
            <p className="text-zinc-400 text-xl leading-relaxed mb-6">{post.description}</p>
            <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-500">
              {author ? (
                <Link href={`/authors/${author.slug}`} className="text-zinc-300 font-medium hover:text-white transition-colors">
                  {post.author}
                </Link>
              ) : (
                <span className="text-zinc-300 font-medium">{post.author}</span>
              )}
              <span>·</span>
              <time dateTime={post.date}>{fmt.format(new Date(post.date))}</time>
              {updated && (
                <>
                  <span>·</span>
                  <span>
                    {es ? ES.updated : 'Updated'}{' '}
                    <time dateTime={lastModifiedIso(post)}>{fmt.format(new Date(lastModifiedIso(post)))}</time>
                  </span>
                </>
              )}
            </div>
          </div>
        </header>

        {post.coverImage && (
          <div className="max-w-4xl mx-auto px-6 my-8">
            <img
              src={post.coverImage}
              alt={post.coverAlt ?? post.title}
              width={1200}
              height={750}
              fetchPriority="high"
              decoding="async"
              className="w-full rounded-2xl object-cover max-h-[480px]"
            />
          </div>
        )}

        <div className="max-w-3xl mx-auto px-6 py-10">
          <div className={PROSE} dangerouslySetInnerHTML={{ __html: bodyStart }} />
          {eventsHref && (
            <>
              <EventsCallout href={eventsHref} className="my-10" />
              {bodyRest && <div className={PROSE} dangerouslySetInnerHTML={{ __html: bodyRest }} />}
            </>
          )}
        </div>

        {post.tags.length > 0 && (
          <div className="max-w-3xl mx-auto px-6 pb-8 flex flex-wrap gap-2">
            {post.tags.map(tag => (
              <span key={tag} className="px-3 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] text-zinc-400 text-xs">
                #{tag}
              </span>
            ))}
          </div>
        )}

        {author && (
          <aside className="max-w-3xl mx-auto px-6 pb-10" aria-label={es ? ES.aboutAuthor : 'About the author'}>
            <div className="flex gap-5 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
              <img
                src={author.image}
                alt={es ? ES.portrait(author.name) : `Portrait of ${author.name}`}
                width={72}
                height={72}
                loading="lazy"
                decoding="async"
                className="h-[72px] w-[72px] rounded-full object-cover flex-shrink-0"
              />
              <div>
                <p className="text-xs uppercase tracking-widest text-zinc-500 mb-1">{es ? ES.writtenBy : 'Written by'}</p>
                <p className="font-semibold text-white">
                  <Link href={`/authors/${author.slug}`} className="hover:text-white/70 transition-colors">
                    {author.name}
                  </Link>
                  <span className="text-zinc-500 font-normal">, {author.jobTitle}</span>
                </p>
                <p className="text-sm text-zinc-400 leading-relaxed mt-2">{author.bio}</p>
                <Link
                  href={`/authors/${author.slug}`}
                  className="inline-block mt-3 text-sm text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors"
                >
                  {es ? ES.moreFrom(author.name.split(' ')[0]) : `More from ${author.name.split(' ')[0]}`} →
                </Link>
              </div>
            </div>
          </aside>
        )}
      </article>

      {/* data-app-bar-yield: the app bar (or the blog banner) steps aside while this block's own app buttons are on screen. */}
      <section data-app-bar-yield lang={post.lang}
        className="border-t border-b border-white/[0.08] py-14 my-8"
        style={{ backgroundColor: '#0c0c14' }}
      >
        <div className="max-w-3xl mx-auto px-6 relative">
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
            <div
              className="absolute -right-10 top-0 w-48 h-48 rounded-full blur-3xl"
              style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.18), rgba(244,141,23,0.08) 55%, transparent 75%)' }}
            />
          </div>
          <AppCta
            tag={{ medium: isChangelog ? 'changelog' : 'blog', campaign: 'post_end_cta', content: post.slug }}
            src={pageSrc}
            placement={isChangelog ? 'changelog_end' : 'post_end'}
            heading={isChangelog ? 'Get the latest Tatulogue' : es ? ES.ctaHeading : 'Ready to find your next tattoo artist?'}
            body={
              isChangelog
                ? 'Update or install the free app on iPhone and Android, or join on the web.'
                : es
                  ? ES.ctaBody
                  : 'Discover artists by style and location, browse portfolios, and follow your tattoo journey on Tatulogue. Free on iPhone and Android.'
            }
            {...(es ? { labels: ES.cta, webLabel: ES.webLabel, appStoreCountry: 'mx' } : {})}
          />
        </div>
      </section>

      {related.length > 0 && (
        <section lang={post.lang} className="max-w-6xl mx-auto px-6 pb-16">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-6">
            {isChangelog ? 'More updates' : es ? ES.related : `More from ${catLabel}`}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {related.map(p => (
              <Link
                key={p.slug}
                href={`${basePath}/${p.slug}`}
                className="group block rounded-xl border border-white/[0.08] bg-white/[0.03] p-5 hover:border-white/30 transition-all hover:-translate-y-0.5"
              >
                <p className="text-zinc-500 text-xs mb-2">{shortFmt.format(new Date(p.date))}</p>
                <h3 className="font-semibold leading-snug mb-2 transition-colors line-clamp-2 group-hover:text-white/70">{p.title}</h3>
                <p className="text-zinc-400 text-sm line-clamp-2 leading-relaxed">{p.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <SiteFooter />
    </main>
  );
}
