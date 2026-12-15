// Turns the Instagram artist outreach list (a CSV with the list's columns:
// priority, instagram_handle, ..., picked, dm_sent_on, answer) into SQL that
// adds its rows to public.instagram_artists, for the Supabase SQL editor.
//
//   node scripts/instagram-artists-load.mjs path/to/artist-targets.csv > load.sql
//
// Safe to run twice, and on a longer list later: a handle already in the
// table is skipped, so admins' edits stay and only new artists are added.
// The list itself holds people's names and handles, so keep it and the SQL
// out of this (public) repository.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { buildLoadSql, recordsFromCsv } from '../lib/admin/instagramArtists.js';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/instagram-artists-load.mjs <list.csv> > load.sql');
  process.exit(2);
}

try {
  const records = recordsFromCsv(readFileSync(file, 'utf8'));
  process.stdout.write(buildLoadSql(records, { from: basename(file) }));
  console.error(`${records.length} artists written as SQL.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
