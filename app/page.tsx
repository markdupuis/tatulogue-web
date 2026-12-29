import type { Metadata } from 'next';
import HomeClient from './HomeClient';
import { SITE_URL } from '@/lib/authors';
import { APP_STORE_URL, GOOGLE_PLAY_URL, smartLinkUrl } from '@/lib/appLinks';
import { BRAND_DESCRIPTION, BRAND_LINE } from '@/lib/brand';
import { qrSvg } from '@/lib/qrSvg';

export const metadata: Metadata = {
  alternates: { canonical: `${SITE_URL}/` },
};

const HOME_QR = qrSvg(smartLinkUrl('home'), 'QR code: scan with your phone to get the TATULOGUE app');

// Only profiles that are confirmed to belong to TATULOGUE belong here. The two
// store listings are verified; add official social profile URLs when confirmed.
const SAME_AS = [APP_STORE_URL, GOOGLE_PLAY_URL];

// Google takes the site name it shows above a result from this.
const webSiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'TATULOGUE',
  alternateName: 'tatulogue.com',
  description: BRAND_DESCRIPTION,
  url: `${SITE_URL}/`,
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'TATULOGUE',
  url: SITE_URL,
  slogan: BRAND_LINE,
  description: BRAND_DESCRIPTION,
  logo: `${SITE_URL}/images/qr-logo.png`,
  sameAs: SAME_AS,
};

const mobileAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'MobileApplication',
  name: 'TATULOGUE',
  description: BRAND_DESCRIPTION,
  operatingSystem: 'iOS, Android',
  applicationCategory: 'SocialNetworkingApplication',
  url: SITE_URL,
  installUrl: [APP_STORE_URL, GOOGLE_PLAY_URL],
  sameAs: SAME_AS,
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(mobileAppSchema) }} />
      <HomeClient qrSvg={HOME_QR} />
    </>
  );
}
