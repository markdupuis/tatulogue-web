// Tests for the store's data (content/store/products.json and copy.json, read
// by app/store/page.tsx): every product can be bought (a real Printful variant
// per size, a price in cents), every product has its store text, every image
// it names is in public/, and the tees with a back print are priced as agreed.
// Run with `npm test` (Node 18+).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { mapProduct, mergeProducts, parseAddIds } from '../scripts/sync-printful.mjs';

const products = JSON.parse(readFileSync(new URL('../content/store/products.json', import.meta.url), 'utf8'));
const copy = JSON.parse(readFileSync(new URL('../content/store/copy.json', import.meta.url), 'utf8'));
const publicFile = (p) => new URL(`../public${p}`, import.meta.url);

// The four back-print tees, at the prices the owner agreed: $32 S–XL,
// $34 2XL, $36 3XL.
const BACK_PRINT_TEES = ['the-traditional-tee', 'the-rebel-tee', 'the-artist-tee', 'the-community-tee'];
const TEE_PRICES = { S: 3200, M: 3200, L: 3200, XL: 3200, '2XL': 3400, '3XL': 3600 };

test('products.json is a list of products with unique ids and slugs', () => {
  assert.ok(Array.isArray(products) && products.length > 0);
  const ids = products.map((p) => p.id);
  const slugs = products.map((p) => p.slug);
  assert.equal(new Set(ids).size, ids.length, 'duplicate product id');
  assert.equal(new Set(slugs).size, slugs.length, 'duplicate slug');
  for (const p of products) {
    assert.ok(Number.isInteger(p.id) && p.id > 0, `${p.slug}: id`);
    assert.match(p.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, `${p.slug}: slug`);
    assert.ok(p.name && typeof p.name === 'string', `${p.slug}: name`);
  }
});

test('the slug is the kebab-case Printful name, as the sync script makes it', () => {
  for (const p of products) {
    const kebab = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    assert.equal(p.slug, kebab, p.name);
  }
});

// store_checkout (Supabase) takes a numeric Printful sync variant id, or a
// Printful external id written as "@<hex>": the same rule as its
// printful_variant.ts, so nothing listed here is refused at checkout.
const EXTERNAL_REF = /^@[0-9a-f]{6,32}$/i;
const isVariantRef = (id) => (Number.isSafeInteger(id) && id > 0) || (typeof id === 'string' && EXTERNAL_REF.test(id));

test('every variant has a real Printful sync variant id and a price', () => {
  const all = products.flatMap((p) => p.variants.map((v) => ({ ...v, slug: p.slug })));
  const ids = all.map((v) => String(v.sync_variant_id).toLowerCase());
  assert.equal(new Set(ids).size, ids.length, 'a sync_variant_id is used twice');
  for (const v of all) {
    assert.ok(isVariantRef(v.sync_variant_id), `${v.slug} ${v.size}: sync_variant_id`);
    assert.ok(Number.isInteger(v.price_cents) && v.price_cents > 0, `${v.slug} ${v.size}: price_cents`);
    assert.ok(v.size, `${v.slug}: size`);
  }
  for (const p of products) {
    const sizes = p.variants.map((v) => `${v.color}/${v.size}`);
    assert.equal(new Set(sizes).size, sizes.length, `${p.slug}: a size is listed twice`);
    assert.ok(p.variants.length > 0, `${p.slug}: no variants`);
  }
});

test('every product has an image to show', () => {
  for (const p of products) {
    const image = p.variants[0]?.image || p.thumbnail;
    assert.ok(image, `${p.slug}: no image`);
    for (const src of [p.thumbnail, ...p.variants.map((v) => v.image)]) {
      if (!src) continue;
      assert.match(src, /^(https:\/\/|\/)/, `${p.slug}: image address ${src}`);
      if (src.startsWith('/')) assert.ok(existsSync(publicFile(src)), `${p.slug}: missing ${src}`);
    }
  }
});

test('every product on sale has its store text', () => {
  for (const p of products) {
    const entry = copy[p.slug];
    assert.ok(entry, `${p.slug}: no entry in copy.json`);
    assert.ok(typeof entry.description === 'string' && entry.description.length > 40, `${p.slug}: description`);
    assert.ok(typeof entry.tagline === 'string' && entry.tagline, `${p.slug}: tagline`);
    assert.ok(Array.isArray(entry.details) && entry.details.length > 0, `${p.slug}: details`);
  }
});

test('every detail image named in copy.json is in public/', () => {
  for (const [slug, entry] of Object.entries(copy)) {
    if (entry.detail_image === undefined) continue;
    assert.match(entry.detail_image, /^\/images\//, `${slug}: detail_image`);
    assert.ok(existsSync(publicFile(entry.detail_image)), `${slug}: missing ${entry.detail_image}`);
  }
});

// The four tees are listed with Printful's external ids ("@<hex>"), as the
// Printful dashboard shows them; checkout prices each size from Printful by
// that id. A later `npm run sync:store -- --add <ids>` with an API key may
// swap them for the numeric ids: both work.
test('the four back-print tees are on sale, priced $32 S–XL, $34 2XL, $36 3XL', () => {
  for (const slug of BACK_PRINT_TEES) {
    const p = products.find((x) => x.slug === slug);
    assert.ok(p, `${slug}: not in products.json`);
    assert.deepEqual(
      p.variants.map((v) => v.size),
      Object.keys(TEE_PRICES),
      `${slug}: sizes`
    );
    for (const v of p.variants) {
      assert.equal(v.price_cents, TEE_PRICES[v.size], `${slug} ${v.size}: price`);
      assert.ok(isVariantRef(v.sync_variant_id), `${slug} ${v.size}: sync_variant_id`);
      assert.equal(v.color, '', `${slug} ${v.size}: one colour, no picker`);
    }
  }
});

test('the store-checkout id rule refuses anything but a number or "@" and hex', () => {
  for (const ok of [5352280623, '@6b20298d45dbe3']) assert.ok(isVariantRef(ok), String(ok));
  for (const bad of [0, -1, 1.5, '5352280623', '6b20298d45dbe3', '@', '@xyz123', '@6b20298d45dbe3/x', '']) {
    assert.ok(!isVariantRef(bad), String(bad));
  }
});

test('the four back-print tees show their back print, labelled Back', () => {
  for (const slug of BACK_PRINT_TEES) {
    const entry = copy[slug];
    assert.equal(entry.detail_label, 'Back', `${slug}: detail_label`);
    assert.equal(entry.detail_image, `/images/store/${slug}-back.webp`, `${slug}: detail_image`);
  }
});

test('the four back-print tees also show their front, so Front and Back buttons appear', () => {
  for (const slug of BACK_PRINT_TEES) {
    const p = products.find((x) => x.slug === slug);
    const back = copy[slug].detail_image;
    for (const v of p.variants) {
      // A variant picture that differs from the back is what turns on the
      // product view's Front and Back buttons.
      assert.equal(v.image, '/images/store/tee-front.webp', `${slug} ${v.size}: front picture`);
      assert.notEqual(v.image, back, `${slug} ${v.size}: front is not the back`);
    }
    assert.ok(existsSync(publicFile('/images/store/tee-front.webp')), 'missing tee-front.webp');
  }
});

// A WebP's canvas size and whether it has transparency, from its header.
function webpInfo(file) {
  const b = readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const chunk = b.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3), alpha: Boolean(b[20] & 0x10) };
  }
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff), alpha: Boolean((bits >> 28) & 1) };
  }
  return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff, alpha: false };
}

test("the four back-print tees show Printful's picture of the shirt's back, distinct from the front and the print", () => {
  const backs = [];
  for (const slug of BACK_PRINT_TEES) {
    const p = products.find((x) => x.slug === slug);
    const back = copy[slug].back_image;
    assert.equal(back, `/images/store/${slug}-back-shirt.webp`, `${slug}: back_image`);
    assert.ok(existsSync(publicFile(back)), `${slug}: missing ${back}`);
    // The Back view is the shirt, not the front picture or the flat print.
    for (const v of p.variants) assert.notEqual(back, v.image, `${slug} ${v.size}: back is not the front`);
    assert.notEqual(back, copy[slug].detail_image, `${slug}: back is not the flat print`);
    const backBytes = readFileSync(publicFile(back));
    assert.ok(!backBytes.equals(readFileSync(publicFile(p.variants[0].image))), `${slug}: back file is not the front file`);
    // Printful's back pictures are 588px square: kept at that size (never
    // blown up), with the white background cut away for the store's backdrop.
    const info = webpInfo(publicFile(back));
    assert.ok(info.width <= 588 && info.height <= 588, `${slug}: ${info.width}x${info.height}, larger than the 588px source`);
    assert.ok(info.alpha, `${slug}: back picture has no transparent background`);
    backs.push(backBytes);
  }
  // Each tee has its own back picture.
  for (let i = 0; i < backs.length; i++) {
    for (let j = i + 1; j < backs.length; j++) {
      assert.ok(!backs[i].equals(backs[j]), `${BACK_PRINT_TEES[i]} and ${BACK_PRINT_TEES[j]} share a back picture`);
    }
  }
});

test('every back_image named in copy.json is in public/', () => {
  for (const [slug, entry] of Object.entries(copy)) {
    if (entry.back_image === undefined) continue;
    assert.match(entry.back_image, /^\/images\//, `${slug}: back_image`);
    assert.ok(existsSync(publicFile(entry.back_image)), `${slug}: missing ${entry.back_image}`);
  }
});

test('the four back-print tees have their store text', () => {
  for (const slug of BACK_PRINT_TEES) {
    const entry = copy[slug];
    assert.ok(entry && entry.description && entry.tagline && entry.details?.length, `${slug}: copy`);
  }
});

// A store product as Printful's GET /store/products/{id} returns it (the
// fields the sync reads), for the sync script's own tests.
const printfulDetail = {
  sync_product: { id: 508631788, name: 'The Traditional Tee', thumbnail_url: 'https://files.cdn.printful.com/x_preview.png' },
  sync_variants: ['S', 'M', 'L', 'XL', '2XL', '3XL'].map((size, i) => ({
    id: 6000000001 + i,
    name: `The Traditional Tee / ${size}`,
    size,
    options: [],
    retail_price: size === '3XL' ? '36.00' : size === '2XL' ? '34.00' : '32.00',
    files: [
      { type: 'back', preview_url: 'https://files.cdn.printful.com/back.png' },
      { type: 'preview', preview_url: `https://files.cdn.printful.com/front-${size}.png` },
    ],
  })),
};

test('sync: a Printful product maps to the site shape, with its copy', () => {
  const p = mapProduct(printfulDetail, copy);
  assert.equal(p.id, 508631788);
  assert.equal(p.slug, 'the-traditional-tee');
  assert.equal(p.description, copy['the-traditional-tee'].description);
  assert.deepEqual(
    p.variants.map((v) => [v.sync_variant_id, v.size, v.price_cents]),
    [
      [6000000001, 'S', 3200],
      [6000000002, 'M', 3200],
      [6000000003, 'L', 3200],
      [6000000004, 'XL', 3200],
      [6000000005, '2XL', 3400],
      [6000000006, '3XL', 3600],
    ]
  );
  assert.equal(p.variants[0].image, 'https://files.cdn.printful.com/front-S.png');
  // "The Traditional Tee / S" is one colour: no colour picker, just sizes.
  assert.deepEqual(p.variants.map((v) => v.color), ['', '', '', '', '', '']);
  assert.deepEqual(p.variants.map((v) => v.name), ['S', 'M', 'L', 'XL', '2XL', '3XL']);
});

test('sync --add keeps every existing product and adds or replaces only the named ones', () => {
  const added = mapProduct(printfulDetail, copy);
  const merged = mergeProducts(products, [added]);
  assert.deepEqual(merged.slice(0, products.length).map((p) => p.id), products.map((p) => p.id));
  for (const p of products) {
    if (p.id !== added.id) assert.deepEqual(merged.find((m) => m.id === p.id), p);
  }
  assert.equal(merged.filter((p) => p.id === added.id).length, 1);
  // Adding it again replaces it in place rather than listing it twice.
  const again = mergeProducts(merged, [{ ...added, name: 'renamed' }]);
  assert.equal(again.length, merged.length);
  assert.equal(again.find((p) => p.id === added.id).name, 'renamed');
});

test('sync --add reads a comma-separated list of product ids', () => {
  assert.equal(parseAddIds([]), null);
  assert.deepEqual(parseAddIds(['--add', '508631788,508631924']), [508631788, 508631924]);
  assert.throws(() => parseAddIds(['--add']));
  assert.throws(() => parseAddIds(['--add', 'abc']));
});
