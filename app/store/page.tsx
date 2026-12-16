import fs from 'fs';
import path from 'path';
import type { Metadata } from 'next';
import StoreClient, { type Product } from './StoreClient';
import { SITE_URL } from '@/lib/authors';

const STORE_URL = `${SITE_URL}/store`;
const STORE_DESCRIPTION =
  'Official Tatulogue merch: heavyweight tees and shop-day hoodies with the blackletter T, for tattoo artists and collectors. Printed on demand, shipped anywhere in the US.';

export const metadata: Metadata = {
  alternates: { canonical: STORE_URL },
  title: 'Tattoo Streetwear & Merch: Tees and Hoodies | Tatulogue Store',
  description: STORE_DESCRIPTION,
  openGraph: {
    title: 'Tatulogue Store — Made for the chair and the street',
    description: STORE_DESCRIPTION,
    url: STORE_URL,
    images: [{ url: `${SITE_URL}/images/bg-enthusiasts.jpg`, width: 1200, height: 857 }],
  },
};

// Marketing copy keyed by product slug. The Printful sync also folds
// description and seo_title into products.json, but reading copy.json here
// means a copy edit goes live on the next build without a re-sync, and the
// display-only fields (tagline, details, detail_image, detail_label, back_image) need no
// sync at all.
interface StoreCopyEntry {
  description?: unknown;
  seo_title?: unknown;
  tagline?: unknown;
  details?: unknown;
  detail_image?: unknown;
  detail_label?: unknown;
  back_image?: unknown;
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', 'store', file), 'utf8'));
  } catch {
    return null;
  }
}

function getProducts(): Product[] {
  const parsed = readJson('products.json');
  const products = Array.isArray(parsed) ? (parsed as Product[]) : [];
  const copyRaw = readJson('copy.json');
  const copy = (copyRaw && typeof copyRaw === 'object' ? copyRaw : {}) as Record<string, StoreCopyEntry>;

  return products.map((product) => {
    const entry = copy[product.slug] ?? {};
    const merged: Product = { ...product };
    if (typeof entry.description === 'string') merged.description = entry.description;
    if (typeof entry.seo_title === 'string') merged.seo_title = entry.seo_title;
    if (typeof entry.tagline === 'string') merged.tagline = entry.tagline;
    if (Array.isArray(entry.details)) {
      merged.details = entry.details.filter((d): d is string => typeof d === 'string');
    }
    if (typeof entry.detail_image === 'string') merged.detail_image = entry.detail_image;
    if (typeof entry.detail_label === 'string' && entry.detail_label.trim()) {
      merged.detail_label = entry.detail_label.trim();
    }
    if (typeof entry.back_image === 'string') merged.back_image = entry.back_image;
    return merged;
  });
}

// One Product node per item so search engines can show price and stock.
function productSchema(product: Product) {
  const prices = product.variants.map((v) => v.price_cents);
  const raw = product.variants[0]?.image || product.thumbnail;
  // A back-print tee lists the shirt seen from behind first (what tells it
  // apart, on the real shirt), then its front, then the flat back print.
  // Search engines want a full address; a picture served from public/
  // starts with "/".
  const pictures = [product.back_image, raw, product.detail_label ? product.detail_image : undefined]
    .filter((src): src is string => Boolean(src))
    .filter((src, i, all) => all.indexOf(src) === i)
    .map((src) => (src.startsWith('/') ? `${SITE_URL}${src}` : src));
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    ...(pictures.length ? { image: pictures } : {}),
    brand: { '@type': 'Brand', name: 'Tatulogue' },
    url: `${STORE_URL}#${product.slug}`,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      lowPrice: (Math.min(...prices) / 100).toFixed(2),
      highPrice: (Math.max(...prices) / 100).toFixed(2),
      offerCount: product.variants.length,
      availability: 'https://schema.org/InStock',
      url: `${STORE_URL}#${product.slug}`,
    },
  };
}

export default function StorePage() {
  const products = getProducts();
  const schemas = products.filter((p) => p.variants.length > 0).map(productSchema);
  return (
    <>
      {schemas.map((schema) => (
        <script
          key={schema.name}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <StoreClient products={products} />
    </>
  );
}
