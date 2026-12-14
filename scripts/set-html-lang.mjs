// Runs after `next build` (package.json "build"): sets <html lang> on every
// page in out/ whose og:locale names another language than English, so the
// Spanish pages are served as <html lang="es-MX">. See lib/htmlLang.mjs.
//
// Safe to run twice: a page that already declares its language is left alone.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setHtmlLang, htmlLangOf } from '../lib/htmlLang.mjs';

const OUT = fileURLToPath(new URL('../out', import.meta.url));

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith('.html')) yield path;
  }
}

if (!existsSync(OUT)) {
  console.error('set-html-lang: no out/ folder; run next build first.');
  process.exit(1);
}

const changed = [];
for (const file of htmlFiles(OUT)) {
  const html = readFileSync(file, 'utf8');
  const next = setHtmlLang(html);
  if (next !== html) {
    writeFileSync(file, next);
    changed.push(`${relative(OUT, file)} -> ${htmlLangOf(next)}`);
  }
}
console.log(`set-html-lang: ${changed.length} page(s) given their own language`);
for (const line of changed) console.log(`  ${line}`);
