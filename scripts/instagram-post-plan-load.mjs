// Turns the team's Instagram post deck (its page, index.html, or the list of
// posts as JSON) into SQL that loads the posts into public.instagram_post_plan,
// for the admin page /admin/instagram-posts.
//
//   node scripts/instagram-post-plan-load.mjs path/to/deck/index.html deck-2026-12 > load.sql
//
// The second argument is the folder in the private instagram_post_plan bucket
// that holds the deck's pictures (img/<file>.jpg) and clips (vid/<file>.mp4);
// upload those with the service role. Safe to run twice: a post already in the
// table gets the new words and pictures, and keeps its Posted tick.
// The posts are unpublished plans, so keep the deck and the SQL out of this
// (public) repository.
import { readFileSync } from 'node:fs';
import { buildLoadSql } from '../lib/admin/instagramPostPlan.js';

export function deckFrom(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith('[')) return JSON.parse(trimmed);
  const at = text.search(/const DATA\s*=\s*\[/);
  if (at < 0) throw new Error('No post list (const DATA = [...]) found in the page.');
  const start = text.indexOf('[', at);
  // The list is plain JSON; read it with a JSON-aware scan to its closing bracket.
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return JSON.parse(text.slice(start, i + 1));
    }
  }
  throw new Error('The post list in the page is cut off.');
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const [file, folder] = process.argv.slice(2);
  if (!file || !folder) {
    console.error('Usage: node scripts/instagram-post-plan-load.mjs <deck index.html or posts.json> <media folder> > load.sql');
    process.exit(2);
  }
  try {
    const deck = deckFrom(readFileSync(file, 'utf8'));
    process.stdout.write(buildLoadSql(deck, folder));
    console.error(`${deck.length} posts written as SQL.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
