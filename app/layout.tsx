import type { Metadata } from 'next';
import './globals.css';
import AppBar from '@/components/site/AppBar';
import { APP_STORE_ID, IPHONE_WEB_FIRST, SMART_LINK_URL } from '@/lib/appLinks';
import { APP_CARD_TEXT, appCardQrLink } from '@/lib/blogBanner';
import { qrSvg } from '@/lib/qrSvg';

export const metadata: Metadata = {
  title: 'Tatulogue | Your tattoo journey starts here',
  description:
    'Tatulogue connects tattoo artists with enthusiasts. Discover artists by style, build your portfolio, and find the right canvas — all in one place.',
  openGraph: {
    title: 'Tatulogue | Your tattoo journey starts here',
    description:
      'Tatulogue connects tattoo artists with enthusiasts. Discover artists by style, build your portfolio, and find the right canvas — all in one place.',
    url: 'https://tatulogue.com',
    siteName: 'Tatulogue',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tatulogue | Your tattoo journey starts here',
    description: 'Discover tattoo artists. Share your vision. The right place. The right artist.',
  },
  // iPhone Safari: Apple's Smart App Banner ("Tatulogue - Get / Open") at the top of every page.
  // Left out while IPHONE_WEB_FIRST (lib/appStoreLink.js) sends iPhones to the web app first;
  // the site's own app bar takes its place.
  ...(IPHONE_WEB_FIRST ? {} : { itunes: { appId: APP_STORE_ID } }),
  // Android Chrome: the manifest names the Google Play app as the related app.
  manifest: '/manifest.webmanifest',
};

// The desktop app card's QR code, in English and, for Spanish posts, in Spanish
// (counted as src=app_bar_es; lib/blogBanner.js).
const APP_BAR_QR = qrSvg(appCardQrLink(SMART_LINK_URL, 'en'), APP_CARD_TEXT.en.qr);
const APP_BAR_QR_ES = qrSvg(appCardQrLink(SMART_LINK_URL, 'es'), APP_CARD_TEXT.es.qr);

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // English is every page's language here; the build (scripts/set-html-lang.mjs)
  // then gives the Spanish pages lang="es-MX" in their HTML, from their og:locale.
  return (
    <html lang="en">
      <head>
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-HL4LNZVQ6Y" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-HL4LNZVQ6Y');
            `,
          }}
        />
      </head>
      <body>
        {children}
        <AppBar qrSvg={APP_BAR_QR} qrSvgEs={APP_BAR_QR_ES} />
      </body>
    </html>
  );
}
