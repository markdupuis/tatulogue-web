// The brand line and the all-caps name, wherever a search engine reads them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const sources = (dir) =>
  readdirSync(new URL(`../${dir}`, import.meta.url), { recursive: true })
    .map((f) => `${dir}/${f}`)
    .filter((f) => /\.(tsx?|js|md)$/.test(f) && !/(^|\/)admin\//.test(f));

test('titles and descriptions carry the home page headline', () => {
  const brand = read('lib/brand.ts');
  assert.match(brand, /'TATULOGUE \| Alternative social media for People Over Profit'/);
  assert.match(brand, /'Alternative social media for People Over Profit\.'/);
  assert.match(read('app/HomeClient.tsx'), /Alternative social media for <span[^>]*>People Over Profit<\/span>\./);
  assert.match(read('app/layout.tsx'), /title: BRAND_TITLE,\n  description: BRAND_DESCRIPTION/);
});

test('the old line is gone and page titles write TATULOGUE in capitals', () => {
  for (const f of ['app', 'components', 'lib', 'content'].flatMap(sources)) {
    const text = read(f);
    assert.doesNotMatch(text, /tattoo journey/i, f);
    for (const line of text.split('\n')) {
      if (/^\s*(title|seoTitle|description|siteName|name|const TITLE)\b/.test(line)) assert.doesNotMatch(line, /Tatulogue/, `${f}: ${line}`);
    }
  }
});
