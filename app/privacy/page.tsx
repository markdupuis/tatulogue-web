import type { Metadata } from 'next';
import Link from 'next/link';
import { HeaderJoinButton } from '@/components/site/SiteChrome';
import InlineStyle from '@/components/site/InlineStyle';

export const metadata: Metadata = {
  alternates: { canonical: 'https://tatulogue.com/privacy' },
  title: 'Privacy Policy | Tatulogue',
  description: 'Privacy Policy for Tatulogue — how we collect, use, and protect your information.',
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#07070d] text-white antialiased font-body">
      <link
        href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,300;0,600;0,800;0,900;1,800&family=Space+Grotesk:wght@300;400;500;700&display=swap"
        rel="stylesheet"
      />
      <InlineStyle css={`
        .font-display { font-family: 'Archivo', system-ui, sans-serif; }
        .font-body { font-family: 'Space Grotesk', system-ui, sans-serif; }
        .tl-btn-energy { background: linear-gradient(135deg, #F48D17, #F12711); color: #000; transition: filter .35s ease; }
        .tl-btn-energy:hover { filter: brightness(1.08) saturate(1.1); }
      `} />

      <header className="fixed top-0 inset-x-0 z-50">
        <div className="backdrop-blur-xl bg-[#07070d]/60 border-b border-white/[0.08]">
          <nav className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="font-display font-black tracking-[-0.04em] text-xl sm:text-2xl text-white">TATULOGUE</Link>
            <div className="hidden md:flex items-center gap-9 text-sm text-white/60">
              <Link href="/blog" className="hover:text-white transition-colors">Articles</Link>
              <Link href="/investors" className="hover:text-white transition-colors">Investors</Link>
              <Link href="/store" className="hover:text-white transition-colors">Store</Link>
              <Link href="/about" className="hover:text-white transition-colors">About</Link>
              <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
            </div>
            <HeaderJoinButton />
          </nav>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 pt-28 pb-16">
        <h1 className="text-4xl font-black mb-2">Privacy Policy</h1>
        <p className="text-white/40 text-sm mb-2">TATULOGUE, LLC | State of Utah</p>
        <p className="text-white/30 text-xs mb-12">Last updated: December 8, 2026</p>

        <div className="space-y-10 text-white/70 leading-relaxed text-sm">
          <p>
            This Privacy Policy describes how TATULOGUE, LLC (&ldquo;Tatulogue,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) collects,
            uses, stores, shares, and protects information about you when you access or use the Tatulogue
            mobile application, website, or any related services (collectively, the &ldquo;Platform&rdquo;). By using
            the Platform, you consent to the practices described in this Privacy Policy.
          </p>

          <Section title="1. Information We Collect">
            <SubSection title="1.1 Information You Provide">
              <ul className="list-disc pl-5 space-y-1">
                <li><strong className="text-white/80">Account Registration:</strong> Name, email address, username, password, and account type (Artist or Canvas/Enthusiast).</li>
                <li><strong className="text-white/80">Profile Information:</strong> Profile photo, bio, location, tattoo style preferences, social media handles, and portfolio images.</li>
                <li><strong className="text-white/80">User Content:</strong> Artwork, photographs, videos, design files, written descriptions, comments, messages, and other content you post.</li>
                <li><strong className="text-white/80">Communications:</strong> Name, email, and content of your messages when you contact us for support.</li>
                <li><strong className="text-white/80">Investor Interest:</strong> Name, email address, state, and city if you fill out the investor interest form on our home page.</li>
              </ul>
            </SubSection>
            <SubSection title="1.2 Information Collected Automatically">
              <ul className="list-disc pl-5 space-y-1">
                <li><strong className="text-white/80">Usage Data:</strong> Pages visited, features used, search queries, content viewed, and time spent on the Platform.</li>
                <li><strong className="text-white/80">Device Information:</strong> Device type, operating system, browser type, screen resolution, and unique device identifiers.</li>
                <li><strong className="text-white/80">Location:</strong> Approximate or precise location (with your permission) to show nearby artists.</li>
                <li><strong className="text-white/80">Log Data:</strong> IP address, access times, referring URLs, and crash reports.</li>
                <li><strong className="text-white/80">Cookies:</strong> Session cookies, local storage, and similar technologies to maintain sessions and analyze usage.</li>
              </ul>
            </SubSection>
            <SubSection title="1.3 Information from Third Parties">
              <p>If you connect a third-party account (e.g., Google, Apple) to sign in, we receive information consistent with your privacy settings on that service, which may include your name, email address, and profile photo.</p>
            </SubSection>
          </Section>

          <Section title="2. How We Use Your Information">
            <ul className="list-disc pl-5 space-y-1">
              <li>Create and manage your account and provide Platform features;</li>
              <li>Connect tattoo artists with clients and enthusiasts;</li>
              <li>Personalize your experience and show relevant content and artists;</li>
              <li>Process and respond to your communications and support requests;</li>
              <li>Send service-related notifications (account confirmations, security alerts);</li>
              <li>Send marketing communications where you have opted in (opt out any time);</li>
              <li>Analyze usage trends and improve the Platform;</li>
              <li>Detect, investigate, and prevent fraudulent or prohibited activity;</li>
              <li>Comply with legal obligations and enforce our Terms of Service.</li>
            </ul>
          </Section>

          <Section title="3. How We Share Your Information">
            <SubSection title="3.1 Public Profile">
              <p>Your username, profile photo, bio, portfolio, location (city/region), and tattoo styles are visible to other users. Only share what you are comfortable making public.</p>
            </SubSection>
            <SubSection title="3.2 Service Providers">
              <p>We share information with trusted third-party providers (cloud hosting via Supabase, analytics, email delivery) who are contractually obligated to use your information only as directed by us.</p>
            </SubSection>
            <SubSection title="3.3 Legal Requirements">
              <p>We may disclose information when required by law, court order, or to protect the rights and safety of Tatulogue or others.</p>
            </SubSection>
            <SubSection title="3.4 Business Transfers">
              <p>In a merger, acquisition, or sale of assets, your information may be transferred. We will notify you before your information becomes subject to a different privacy policy.</p>
            </SubSection>
            <SubSection title="3.5 No Sale of Personal Data">
              <p>We do not sell, rent, or trade your personal information to third parties for their independent marketing purposes.</p>
            </SubSection>
            <SubSection title="3.6 Advertising and Third-Party Cookies">
              <p>We use third-party advertising companies, including Google, to serve ads when you visit our website. These vendors may use cookies, web beacons, and similar technologies to collect information about your visits to this and other websites (not including your name, address, email, or telephone number) in order to provide advertisements about goods and services of interest to you.</p>
              <p className="mt-3">Third-party vendors, including Google, use cookies to serve ads based on your prior visits to our website or other websites. Google&rsquo;s use of advertising cookies enables it and its partners to serve ads to you based on your visit to our site and/or other sites on the Internet.</p>
              <p className="mt-3">You may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">Google Ads Settings</a>, or opt out of a third-party vendor&rsquo;s use of cookies for personalized advertising at <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">aboutads.info</a>. For more information about how Google uses data when you use our partners&rsquo; sites or apps, see <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">How Google uses information from sites or apps that use our services</a>.</p>
            </SubSection>
          </Section>

          <Section title="4. Data Retention">
            <p>We retain your information for as long as your account is active. If you delete your account, we will delete or anonymize your information within a reasonable period, except where required by law. You may request deletion of specific content by contacting <a href="mailto:charlie@tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">charlie@tatulogue.com</a>.</p>
          </Section>

          <Section title="5. Your Rights and Choices">
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-white/80">Access and Correction:</strong> Update your profile at any time in Platform settings.</li>
              <li><strong className="text-white/80">Account Deletion:</strong> Delete your account via settings or by contacting <a href="mailto:charlie@tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">charlie@tatulogue.com</a>.</li>
              <li><strong className="text-white/80">Marketing Opt-Out:</strong> Unsubscribe via any marketing email or contact us directly.</li>
              <li><strong className="text-white/80">Location:</strong> Disable location access in your device settings at any time.</li>
              <li><strong className="text-white/80">California Residents:</strong> You may have additional rights under CCPA. Contact <a href="mailto:legal@tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">legal@tatulogue.com</a> to exercise them.</li>
            </ul>
          </Section>

          <Section title="6. Children's Privacy">
            <p>The Platform is intended exclusively for users 18 years of age or older. We do not knowingly collect personal information from minors. If you believe a minor has provided us information, contact <a href="mailto:legal@tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">legal@tatulogue.com</a>.</p>
          </Section>

          <Section title="7. Security">
            <p>We implement reasonable technical and organizational measures to protect your information, including encrypted data transmission (TLS), access controls, and regular security reviews. No method of internet transmission is 100% secure.</p>
          </Section>

          <Section title="8. Changes to This Policy">
            <p>We may update this Privacy Policy from time to time. When we make material changes, we will notify you via the Platform or by email at least 14 days before the changes take effect.</p>
          </Section>

          <Section title="9. Contact Us">
            <address className="not-italic space-y-1">
              <p className="font-semibold text-white/80">TATULOGUE, LLC</p>
              <p>1233 Nayon Dr, Layton, Utah 84040</p>
              <p>Email: <a href="mailto:legal@tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">legal@tatulogue.com</a></p>
              <p>Website: <a href="https://tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">www.tatulogue.com</a></p>
            </address>
          </Section>

          <Section title="10. If you are in the EU, EEA or UK">
            <p>Tatulogue is offered in the United States, Canada and Mexico, and we do not market it to people in the European Union, the European Economic Area or the United Kingdom. If you use it from there anyway, this section applies to you. It explains how we handle your information under the General Data Protection Regulation (GDPR) and the UK GDPR, in addition to the rest of this Privacy Policy.</p>
            <SubSection title="10.1 Who Is Responsible for Your Data">
              <p>TATULOGUE, LLC, 1233 Nayon Dr, Layton, Utah 84040, USA, is the controller of your personal data. You can reach us about anything in this Privacy Policy at <a href="mailto:legal@tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">legal@tatulogue.com</a>.</p>
            </SubSection>
            <SubSection title="10.2 Why We Are Allowed to Use Your Data">
              <ul className="list-disc pl-5 space-y-1">
                <li><strong className="text-white/80">To perform our contract with you:</strong> running your account, showing your profile and posts, delivering your messages, and providing search, including the &ldquo;near me&rdquo; search.</li>
                <li><strong className="text-white/80">Your consent:</strong> personalized ads, and anything else we ask your permission for, such as location access on your device. You can withdraw your consent at any time, and withdrawing it does not affect anything we did before.</li>
                <li><strong className="text-white/80">Our legitimate interests:</strong> keeping the Platform secure, preventing fraud and abuse, and keeping the service working and improving it.</li>
                <li><strong className="text-white/80">Legal obligations:</strong> when the law requires us to keep or share information.</li>
              </ul>
            </SubSection>
            <SubSection title="10.3 Ads and Your Consent">
              <p>In the Tatulogue mobile app, users in the EU, EEA and UK are asked for consent with Google&rsquo;s consent form before any ads load. You can change your choice at any time in the app under Edit Profile &gt; Privacy &gt; Ad privacy choices.</p>
            </SubSection>
            <SubSection title="10.4 Location">
              <p>If you allow it, your device location is used only for the current &ldquo;near me&rdquo; search. It is not saved to your profile.</p>
            </SubSection>
            <SubSection title="10.5 Your Rights">
              <p>You have the right to:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>access the personal data we hold about you;</li>
                <li>have inaccurate data corrected;</li>
                <li>have your data deleted;</li>
                <li>receive a copy of your data in a portable format (data portability);</li>
                <li>ask us to restrict how we use your data;</li>
                <li>object to our use of your data, including use based on our legitimate interests;</li>
                <li>withdraw your consent at any time.</li>
              </ul>
              <p>You can delete your account yourself with the Delete Account option on your profile screen in the app. For any other request, email <a href="mailto:legal@tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">legal@tatulogue.com</a>. We will answer within one month. We may need to confirm your identity before we act on a request.</p>
            </SubSection>
            <SubSection title="10.6 International Transfers">
              <p>Tatulogue is based in the United States, and some of the service providers that help us run the Platform may process your data outside the EU, EEA or UK. These include Supabase (database, sign-in and storage), Cloudflare (website hosting and media storage), Google (ads and Google sign-in), Apple (Sign in with Apple), Brevo (account emails), and, if you buy from our store, Stripe (payments) and Printful (order fulfillment). When your data is transferred outside the EU, EEA or UK, we rely on the safeguards these providers offer, such as the European Commission&rsquo;s standard contractual clauses or equivalent protections.</p>
            </SubSection>
            <SubSection title="10.7 Complaints">
              <p>If you are unhappy with how we handle your data, please contact us first at <a href="mailto:legal@tatulogue.com" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">legal@tatulogue.com</a>. You also have the right to complain to the data protection authority where you live or work.</p>
            </SubSection>
          </Section>

        </div>
      </div>

      <footer className="border-t border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
            <Link href="/" className="font-display font-black tracking-[-0.04em] text-2xl text-white">TATULOGUE</Link>
            <nav className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-white/50">
              <Link href="/blog" className="hover:text-white transition-colors">Articles</Link>
              <Link href="/investors" className="hover:text-white transition-colors">Investors</Link>
              <Link href="/store" className="hover:text-white transition-colors">Store</Link>
              <Link href="/about" className="hover:text-white transition-colors">About</Link>
              <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
              <Link href="/privacy" className="hover:text-white transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
            </nav>
          </div>
          <p className="mt-10 text-xs text-white/30">
            &copy; 2026 Tatulogue. Tattoo culture, education, and the artists shaping it.
          </p>
        </div>
      </footer>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-lg font-bold text-white mb-3">{title}</h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="ml-4">
      <h3 className="font-semibold text-white/75 mb-1.5">{title}</h3>
      <div className="space-y-1">{children}</div>
    </div>
  );
}
