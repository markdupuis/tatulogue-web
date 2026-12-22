import type { Metadata } from 'next';
import { ARTISTS } from '../../lib/artists';
import { HeaderJoinButton } from '@/components/site/SiteChrome';
import InlineStyle from '@/components/site/InlineStyle';

export const metadata: Metadata = {
  alternates: { canonical: 'https://tatulogue.com/investors' },
  title: 'Investors — Tatulogue',
  description: 'Meet the investors behind Tatulogue — tattoo artists and industry partners shaping the future of tattoo culture.',
  openGraph: {
    title: 'Investors — Tatulogue',
    description: 'Meet the investors behind Tatulogue — tattoo artists and industry partners shaping the future of tattoo culture.',
    url: 'https://tatulogue.com/investors',
    siteName: 'Tatulogue',
  },
};

export default function InvestorsPage() {
  const allInvestors = Object.values(ARTISTS).filter(
    (a) => a.enabled !== false && a.showOnInvestors !== false,
  );
  const artists = allInvestors.filter((a) => a.type === 'artist');
  const industry = allInvestors.filter((a) => a.type === 'industry');

  return (
    <main className="min-h-screen bg-[#07070d] text-white overflow-x-hidden antialiased font-body">
      <link
        href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,300;0,600;0,800;0,900;1,800&family=Space+Grotesk:wght@300;400;500;700&display=swap"
        rel="stylesheet"
      />
      <InlineStyle css={`
        .font-display { font-family: 'Archivo', system-ui, sans-serif; }
        .font-body { font-family: 'Space Grotesk', system-ui, sans-serif; }
        .tl-surface { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); }
        .tl-text-grad-blue {
          background: linear-gradient(135deg, #4E4376, #2B5876);
          -webkit-background-clip: text; background-clip: text; color: transparent;
        }
        .tl-grain::after {
          content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .5;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.32'/%3E%3C/svg%3E");
          mix-blend-mode: overlay;
        }
        .tl-card { transition: transform .4s cubic-bezier(.2,.8,.2,1), border-color .4s; }
        .tl-card:hover { transform: translateY(-8px); border-color: rgba(78,67,118,0.55); }
        .tl-btn-energy { background: linear-gradient(135deg, #F12711, #F5AF19); transition: filter .35s ease; }
        .tl-btn-energy:hover { filter: brightness(1.08) saturate(1.1); }
        .tl-btn-blue { background: linear-gradient(135deg, #2B5876, #4E4376); transition: filter .35s ease; }
        .tl-btn-blue:hover { filter: brightness(1.12); }
        ::selection { background: #4E4376; color: #fff; }
        a:focus-visible, button:focus-visible { outline: 2px solid #F5AF19; outline-offset: 2px; }
      `} />

      {/* ── NAV ── */}
      <header className="fixed top-0 inset-x-0 z-50">
        <div className="backdrop-blur-xl bg-[#07070d]/60 border-b border-white/[0.08]">
          <nav className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
            <a href="/" className="font-display font-black tracking-[-0.04em] text-xl sm:text-2xl">TATULOGUE</a>
            <div className="hidden md:flex items-center gap-9 text-sm text-white/60">
              <a href="/blog" className="hover:text-white transition-colors">Articles</a>
              <a href="/investors" className="text-white transition-colors">Investors</a>
              <a href="/store" className="hover:text-white transition-colors">Store</a>
              <a href="/about" className="hover:text-white transition-colors">About</a>
              <a href="/contact" className="hover:text-white transition-colors">Contact</a>
            </div>
            <HeaderJoinButton />
          </nav>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className="relative overflow-hidden tl-grain">
        <div
          className="absolute -bottom-20 -left-20 w-[34rem] h-[34rem] rounded-full blur-[140px] pointer-events-none"
          style={{ background: 'rgba(43,88,118,0.35)' }}
        />
        <div
          className="absolute top-10 right-0 w-[26rem] h-[26rem] rounded-full blur-[150px] pointer-events-none"
          style={{ background: 'rgba(78,67,118,0.3)' }}
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-36 pb-16 sm:pt-44 sm:pb-24">
          <p className="tl-text-grad-blue text-xs sm:text-sm tracking-[0.35em] font-medium mb-6">
            TATULOGUE INVESTORS
          </p>
          <h1 className="font-display font-black leading-[0.92] tracking-[-0.035em] text-5xl sm:text-7xl max-w-4xl">
            For the <span className="tl-text-grad-blue">Artists</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base sm:text-lg text-white/65 leading-relaxed">
            Below are some of our investors in TATULOGUE. If you&apos;re interested in investment
            options <strong className="text-white/90">and</strong> are in the tattoo industry — tattoo
            artist or industry — reach out via the{' '}
            <a href="#investor-contact" className="underline text-white/80 hover:text-white transition-colors">
              form below
            </a>!
          </p>
        </div>
      </section>

      {/* ── ARTISTS SECTION ── */}
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 pb-20 sm:pb-24">
        <p className="tl-text-grad-blue text-xs tracking-[0.3em] mb-4">ARTISTS</p>
        <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-[-0.03em] mb-12">
          Tattoo artists
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {artists.map((artist) => (
            <a
              key={artist.slug}
              href={`/artists/${artist.slug}`}
              className="tl-card tl-surface rounded-2xl overflow-hidden group"
            >
              <div className="aspect-square overflow-hidden">
                <img
                  src={artist.heroImage}
                  alt={artist.heroImageAlt}
                  className="h-full w-full object-cover opacity-70 group-hover:opacity-90 transition-opacity duration-500"
                />
              </div>
              <div className="p-6">
                <h3 className="font-display font-bold text-xl tracking-[-0.02em]">{artist.name}</h3>
                <p className="text-white/50 text-sm mt-1">{artist.shopName}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {artist.specialties.slice(0, 3).map((s) => (
                    <span
                      key={s}
                      className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/60"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <span className="inline-block mt-5 text-sm font-medium tl-text-grad-blue group-hover:opacity-80 transition-opacity">
                  View profile &rarr;
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* ── INDUSTRY SECTION ── */}
      {industry.length > 0 && (
      <section className="relative max-w-7xl mx-auto px-5 sm:px-8 pb-24 sm:pb-32">
        <p className="tl-text-grad-blue text-xs tracking-[0.3em] mb-4">INDUSTRY</p>
        <h2 className="font-display font-extrabold text-4xl sm:text-5xl tracking-[-0.03em] mb-12">
          Industry partners
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {industry.map((inv) => (
            <a
              key={inv.slug}
              href={`/artists/${inv.slug}`}
              className="tl-card tl-surface rounded-2xl overflow-hidden group"
            >
              <div className="aspect-square overflow-hidden">
                <img
                  src={inv.heroImage}
                  alt={inv.heroImageAlt}
                  className="h-full w-full object-cover opacity-70 group-hover:opacity-90 transition-opacity duration-500"
                />
              </div>
              <div className="p-6">
                <h3 className="font-display font-bold text-xl tracking-[-0.02em]">{inv.name}</h3>
                <p className="text-white/50 text-sm mt-1">{inv.shopName}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {inv.specialties.slice(0, 3).map((s) => (
                    <span
                      key={s}
                      className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/60"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <span className="inline-block mt-5 text-sm font-medium tl-text-grad-blue group-hover:opacity-80 transition-opacity">
                  View profile &rarr;
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>
      )}

      {/* ── INVESTOR CONTACT ── */}
      <section id="investor-contact" className="relative max-w-7xl mx-auto px-5 sm:px-8 pb-24 sm:pb-32">
        <div className="tl-surface rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden tl-grain">
          <h3 className="font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.03em]">
            Interested in <span className="tl-text-grad-blue">investing</span>?
          </h3>
          <p className="mt-4 text-white/60 max-w-lg mx-auto">
            If you&apos;re a tattoo artist or in the tattoo industry and want to learn about
            investment opportunities with TATULOGUE, we&apos;d love to hear from you.
          </p>
          <a
            href="mailto:charlie@tatulogue.com?subject=Investor%20Inquiry%20%E2%80%94%20Tatulogue"
            className="tl-btn-energy inline-block mt-8 rounded-full px-8 py-4 font-bold text-white shadow-[0_0_30px_-6px_rgba(241,39,17,0.7)]"
          >
            Contact us
          </a>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <a href="/" className="font-display font-black tracking-[-0.04em] text-2xl">TATULOGUE</a>
            <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/50">
              <a href="/blog" className="hover:text-white transition-colors">Articles</a>
              <a href="/investors" className="hover:text-white transition-colors">Investors</a>
              <a href="/store" className="hover:text-white transition-colors">Store</a>
              <a href="/shop-kit" className="hover:text-white transition-colors">Free shop kit</a>
              <a href="/about" className="hover:text-white transition-colors">About</a>
              <a href="/contact" className="hover:text-white transition-colors">Contact</a>
              <a href="/privacy" className="hover:text-white transition-colors">Privacy</a>
              <a href="/terms" className="hover:text-white transition-colors">Terms</a>
            </nav>
          </div>
          <p className="mt-10 text-xs text-white/30">
            © 2026 Tatulogue. Tattoo culture, education, and the artists shaping it.
          </p>
        </div>
      </footer>
    </main>
  );
}
