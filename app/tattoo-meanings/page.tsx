import Link from 'next/link';
import type { Metadata } from 'next';
import AppCta from '@/components/site/AppCta';
import InlineStyle from '@/components/site/InlineStyle';
import { FONT_LINK, SITE_STYLES, SiteHeader, SiteFooter } from '@/components/site/SiteChrome';
import { smartLinkUrl, webAppUrl } from '@/lib/appLinks';
import { getAllPostMeta } from '@/lib/blog';
import { jsonLd } from '@/lib/cities';
import { MEANINGS, MEANINGS_SRC, MEANINGS_URL, meaningPath } from '@/lib/tattooMeanings';
import { MEANINGS_ES_PATH, MEANINGS_ES_URL } from '@/lib/tattooMeaningsEs';

const ACCENT = 'text-white underline decoration-white/30 underline-offset-4 hover:decoration-white transition-colors';
const SRC = MEANINGS_SRC;
const SITE_URL = 'https://tatulogue.com';

const posts = new Map(getAllPostMeta('blog').map(p => [p.slug, p]));
// Only list guides whose post exists, so a half-added entry never links to a 404.
const guides = MEANINGS.filter(m => posts.has(m.slug));

const symbols = guides.map(g => g.symbol.toLowerCase());
const symbolList =
  symbols.length > 1 ? `${symbols.slice(0, -1).join(', ')} or ${symbols[symbols.length - 1]}` : symbols.join('');
const DESCRIPTION = `Tattoo meanings, symbol by symbol: what a ${symbolList} tattoo means across cultures and tattoo styles, with sources for every claim.`;

export const metadata: Metadata = {
  title: 'Tattoo Meanings: What Your Tattoo Symbol Says | Tatulogue',
  description: DESCRIPTION,
  alternates: {
    canonical: MEANINGS_URL,
    languages: { 'en-US': MEANINGS_URL, 'es-MX': MEANINGS_ES_URL, 'x-default': MEANINGS_URL },
  },
  openGraph: {
    title: 'Tattoo meanings, symbol by symbol',
    description: DESCRIPTION,
    url: MEANINGS_URL,
    siteName: 'Tatulogue',
    type: 'website',
  },
};

const breadcrumb = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Tatulogue', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Tattoo meanings', item: MEANINGS_URL },
  ],
};

const itemList = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Tattoo meanings',
  url: MEANINGS_URL,
  itemListElement: guides.map((g, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: `${g.symbol} tattoo meaning`,
    url: `${SITE_URL}${meaningPath(g)}`,
  })),
};

export default function TattooMeaningsPage() {
  const web = webAppUrl({ medium: 'meanings_page', campaign: SRC, content: 'index' }, SRC);

  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body overflow-x-hidden">
      <link href={FONT_LINK} rel="stylesheet" />
      <InlineStyle css={SITE_STYLES} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumb) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList) }} />

      <SiteHeader source={SRC} webHref={web} />

      {/* Hero. data-app-bar-avoid here and on the body: the desktop app card (AppBar) keeps clear of their columns. */}
      <section data-app-bar-avoid className="relative overflow-hidden pt-28 sm:pt-32 pb-12 border-b border-white/8">
        <div
          className="absolute -top-24 -right-24 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(244,141,23,0.22), transparent 70%)' }}
          aria-hidden
        />
        <div className="relative max-w-5xl mx-auto px-6">
          <p className="text-xs tracking-[0.3em] font-medium mb-5 tl-text-warm">TATTOO MEANINGS</p>
          <h1 className="font-display text-4xl md:text-6xl font-black tracking-tight leading-[1] mb-5 max-w-4xl">
            What does your tattoo mean?
          </h1>
          <p className="text-white/70 text-base sm:text-lg max-w-2xl leading-relaxed">
            Same symbol, different language. A trad rose and a fine line rose don&apos;t say the same thing, and a
            Japanese dragon isn&apos;t a European one. Each guide breaks a symbol down by culture and by tattoo style,
            with a source linked for every claim about history or myth.
          </p>
        </div>
      </section>

      <div data-app-bar-avoid className="max-w-5xl mx-auto px-6 py-14 space-y-14">
        <ul className="grid gap-5 md:grid-cols-2">
          {guides.map(g => {
            const post = posts.get(g.slug)!;
            return (
              <li key={g.slug}>
                <Link
                  href={meaningPath(g)}
                  className="group flex h-full flex-col rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 transition-colors hover:border-white/25"
                >
                  <p className="text-xs uppercase tracking-[0.2em] text-white/40 mb-2">{g.meanings.join(' · ')}</p>
                  <h2 className="font-display text-2xl font-black tracking-tight mb-3 tl-group-warm transition-colors">
                    {g.symbol} tattoo meaning
                  </h2>
                  <p className="text-white/60 text-sm leading-relaxed mb-4">{post.description}</p>
                  <p className="mt-auto text-xs text-white/40 leading-relaxed">
                    Covers {g.styles.join(', ')} · {post.readTime} min read
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>

        <section className="max-w-3xl">
          <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight mb-3">The meaning lives in the style</h2>
          <div className="space-y-4 text-white/65 leading-relaxed">
            <p>
              Most symbols carry more than one meaning, and the style picks which one reads. Bold outline and a tight
              palette say one thing; a full Japanese back piece with clouds and waves says another. So pick the meaning,
              then find an artist who draws that symbol in that style every week.
            </p>
            <p>
              Start with the{' '}
              <Link href="/tattoo-styles" className={ACCENT}>
                tattoo styles and the artists who do them
              </Link>
              , or go deeper on{' '}
              <Link href="/blog/american-traditional-tattoos" className={ACCENT}>
                American traditional
              </Link>{' '}
              and{' '}
              <Link href="/blog/japanese-tattoo-history-iconography" className={ACCENT}>
                Japanese tattoo iconography
              </Link>
              . Placement changes how a design reads too: see the{' '}
              <Link href="/blog/tattoo-placement-guide" className={ACCENT}>
                tattoo placement guide
              </Link>
              .
            </p>
            <p>
              <a href={smartLinkUrl(SRC)} data-app-cta={`${SRC}_text`} className="font-semibold tl-text-warm hover:opacity-75">
                Get the free app and find an artist by style &rarr;
              </a>
            </p>
          </div>
        </section>

        <p className="text-xs text-white/40 max-w-3xl leading-relaxed">
          How we write these: every claim about history, myth or religion links to the source it comes from,
          and we lean on museums, encyclopedias, government pages and published books wherever we can. Where we couldn&apos;t find a solid source for a popular
          &ldquo;meaning&rdquo;, we say so. More symbols are on the way.
        </p>

        <p className="text-sm text-white/55 max-w-3xl leading-relaxed" lang="es-MX">
          ¿En español?{' '}
          <Link href={MEANINGS_ES_PATH} hrefLang="es-MX" className={ACCENT}>
            Significado de los tatuajes: mariposa, rosa y dragón
          </Link>
        </p>
      </div>

      <section className="border-t border-b border-white/[0.08] py-14" style={{ backgroundColor: '#0c0c14' }}>
        <div className="max-w-3xl mx-auto px-6">
          <AppCta
            tag={{ medium: 'meanings_page', campaign: SRC, content: 'index' }}
            src={SRC}
            placement={SRC}
            qrSrc={SRC}
            heading="Found your symbol? Find your artist."
            body="Tatulogue lets you find tattoo artists by style and location, see their work, follow the ones you like and message them. Free on iPhone and Android."
          />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
