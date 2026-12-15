// The Instagram post plan on the admin page /admin/instagram-posts: the team's
// dated posts with their captions, hashtags, Story links and pictures, and a
// Posted tick shared by every admin.
//
// The posts live in public.instagram_post_plan and their pictures and clips in
// the private storage bucket instagram_post_plan
// (supabase/migrations/20261216090000_instagram_post_plan.sql). Row security
// and the bucket's policy let only app admins and website admins read them;
// files are read through short-lived signed addresses asked for by the admin's
// own session. Nothing here deletes, and the page writes only the tick.
//
// Plain JavaScript (with instagramPostPlan.d.ts beside it) so `node --test` can
// load it without a build step.

export const TABLE = 'instagram_post_plan';
export const BUCKET = 'instagram_post_plan';
/** Posts leave the page this many days after their date, as on the deck. */
export const KEEP_DAYS = 14;
/** Signed addresses last an hour; the page asks again when it reloads. */
export const SIGNED_SECONDS = 3600;

const DAY_MS = 864e5;
const pad = (n) => String(n).padStart(2, '0');

/** Today's date (YYYY-MM-DD) in the browser's own time zone. */
export function localDay(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isIsoDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Whole days from date to today (negative before the date). */
export function daysSince(date, today) {
  const toUtc = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(today) - toUtc(date)) / DAY_MS);
}

/** A date such as "Tue 15 Dec", read the same in every time zone. */
export function formatDay(date, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });
}

export function isHttpsLink(url) {
  return typeof url === 'string' && /^https:\/\/[^\s"'<>]+$/.test(url);
}

const asArray = (v) => (Array.isArray(v) ? v : []);
const asText = (v) => (typeof v === 'string' ? v : '');

/** One database row as the page uses it: details spread out, every list an array. */
export function rowToPost(row) {
  const d = row && typeof row.details === 'object' && row.details ? row.details : {};
  const alt = d.alt && typeof d.alt === 'object' ? d.alt : null;
  return {
    n: asText(row.n),
    date: asText(row.post_date),
    format: asText(row.format),
    aud: asText(row.audience),
    lang: asText(row.language),
    title: asText(row.title),
    why: asText(row.why),
    link: isHttpsLink(row.link) ? row.link : '',
    caption: asText(row.caption),
    tags: asText(row.tags),
    folder: asText(row.media_folder),
    items: asArray(d.items),
    record: asArray(d.record),
    notes: asArray(d.notes).filter((x) => typeof x === 'string'),
    reelPlan: asArray(d.reel && d.reel.plan),
    alt: alt
      ? {
          title: asText(alt.title),
          format: asText(alt.format),
          when: asText(alt.when),
          link: isHttpsLink(alt.link) ? alt.link : '',
          caption: asText(alt.caption),
          tags: asText(alt.tags),
        }
      : null,
    altItems: asArray(d.altItems),
    postedAt: row.posted_at ?? null,
    postedBy: row.posted_by ?? null,
  };
}

/** Item file names are made by the team's build: letters, digits and dashes only. */
export function isSafeFile(file) {
  return typeof file === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(file);
}

/** Where an item's picture (kind 'img') or clip (kind 'vid') sits in the bucket. */
export function mediaPath(post, item, kind = 'img') {
  if (!isSafeFile(item?.file) || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(post?.folder ?? '')) return null;
  return kind === 'vid' ? `${post.folder}/vid/${item.file}.mp4` : `${post.folder}/img/${item.file}.jpg`;
}

/** Reel cards have a short clip beside their picture. */
export const hasClip = (item) => item?.kind === 'card';

/** Every bucket path the given posts show, pictures and clips, once each. */
export function mediaPaths(posts) {
  const out = new Set();
  for (const p of posts) {
    for (const it of [...p.items, ...p.altItems]) {
      const img = mediaPath(p, it, 'img');
      if (img) out.add(img);
      if (hasClip(it)) {
        const vid = mediaPath(p, it, 'vid');
        if (vid) out.add(vid);
      }
    }
  }
  return [...out];
}

/** The name a saved file gets, e.g. tatulogue-2026-12-16-02-s3.jpg. */
export function fileName(post, item, ext = 'jpg') {
  const part = String(item.file).replace(/^p\d+(alt)?-/, '$1');
  return `tatulogue-${post.date}-${post.n}-${part}.${ext}`;
}

export function fullCaption(src) {
  return src.tags ? `${src.caption}\n\n${src.tags}` : src.caption;
}

/** Posts still on the page: those no more than KEEP_DAYS days past their date. */
export function livePosts(posts, today) {
  return posts.filter((p) => isIsoDate(p.date) && daysSince(p.date, today) <= KEEP_DAYS);
}

export const needsShots = (p) => p.record.some((r) => r && !r.optional);

/** The post's status badge: ['done', 'Posted'], ['need', ...] or ['ready', ...]. */
export function postState(p) {
  if (p.postedAt) return ['done', 'Posted'];
  if (needsShots(p)) return ['need', 'Needs your shots'];
  return ['ready', 'Ready to post'];
}

export function progress(posts) {
  const posted = posts.filter((p) => p.postedAt).length;
  return { posted, total: posts.length, percent: posts.length ? Math.round((posted / posts.length) * 100) : 0 };
}

/** The first unposted post from today on, else the first unposted one at all. */
export function nextUp(live, today) {
  return live.find((p) => !p.postedAt && p.date >= today) ?? live.find((p) => !p.postedAt) ?? null;
}

/** The "What you record" rows of the posts on the page, in date order. */
export function recordRows(live) {
  const rows = [];
  for (const p of live) for (const r of p.record) if (r) rows.push({ post: p, rec: r });
  return rows;
}

function logError(what, error) {
  // Shown to admins only in the browser console.
  // eslint-disable-next-line no-console
  console.error(`instagram post plan: ${what}`, error);
}

/** All posts, oldest date first. */
export async function fetchPostPlan(client) {
  const { data, error } = await client
    .from(TABLE)
    .select('*')
    .order('post_date', { ascending: true })
    .order('n', { ascending: true });
  if (error) {
    logError('fetch', error);
    return { posts: [], error: 'The post plan could not be loaded. Reload the page to try again.' };
  }
  return { posts: (data ?? []).map(rowToPost), error: null };
}

/** Signed addresses for the given bucket paths: { path: url }. */
export async function signMedia(client, paths, seconds = SIGNED_SECONDS) {
  const urls = {};
  if (!paths.length) return { urls, error: null };
  const { data, error } = await client.storage.from(BUCKET).createSignedUrls(paths, seconds);
  if (error) {
    logError('sign', error);
    return { urls, error: 'The pictures could not be loaded. Reload the page to try again.' };
  }
  let missing = 0;
  for (const s of data ?? []) {
    if (s && s.path && s.signedUrl && !s.error) urls[s.path] = s.signedUrl;
    else missing++;
  }
  return { urls, error: missing ? `${missing} picture${missing > 1 ? 's' : ''} could not be found in storage.` : null };
}

/** Ticks (posted true) or unticks a post. The database stamps the time and the admin. */
export async function setPosted(client, n, posted) {
  if (typeof n !== 'string' || !/^[0-9]{2,3}$/.test(n)) return { post: null, error: 'Unknown post.' };
  const { data, error } = await client
    .from(TABLE)
    .update({ posted_at: posted ? new Date().toISOString() : null })
    .eq('n', n)
    .select('*')
    .maybeSingle();
  if (error || !data) {
    if (error) logError('tick', error);
    return { post: null, error: 'The tick could not be saved. Try again.' };
  }
  return { post: rowToPost(data), error: null };
}

// --- Requests: admins ask the team for a post -----------------------------------

export const REQUEST_TABLE = 'instagram_post_requests';
export const AUDIENCES = [
  ['both', 'Fans and artists'],
  ['fans', 'Tattoo fans'],
  ['artists', 'Artists'],
];
export const FORMATS = [
  ['any', 'Any (the team picks)'],
  ['photo', 'Single picture'],
  ['carousel', 'Carousel'],
  ['reel', 'Reel'],
  ['story', 'Story only'],
];
export const LANGUAGES = ['English', 'Spanish', 'Both'];
export const REQUEST_STATUS = {
  new: 'New',
  in_progress: 'In progress',
  done: 'Done',
  declined: 'Declined',
};
/** The fields an admin fills in; the rest are the team's or the database's. */
export const REQUEST_FIELDS = ['direction', 'audience', 'topic', 'format', 'wanted_date', 'language', 'must_include', 'links', 'notes'];

const LIMITS = { direction: 2000, topic: 200, must_include: 2000, links: 2000, notes: 2000 };

/** Checks a request form and returns the row to insert, or an error in plain words. */
export function requestFromForm(form, today) {
  const text = (k) => {
    const v = typeof form[k] === 'string' ? form[k].trim() : '';
    return v === '' ? null : v;
  };
  const direction = text('direction');
  if (!direction || direction.length < 3) return { row: null, error: 'Say what the post should do.' };
  for (const [k, max] of Object.entries(LIMITS)) {
    const v = text(k);
    if (v && v.length > max) return { row: null, error: `Keep ${k.replace('_', ' ')} under ${max} characters.` };
  }
  const audience = form.audience || 'both';
  if (!AUDIENCES.some(([v]) => v === audience)) return { row: null, error: 'Pick who the post is for.' };
  const format = form.format || 'any';
  if (!FORMATS.some(([v]) => v === format)) return { row: null, error: 'Pick a format.' };
  const language = form.language || 'English';
  if (!LANGUAGES.includes(language)) return { row: null, error: 'Pick a language.' };
  const wanted = text('wanted_date');
  if (wanted && !isIsoDate(wanted)) return { row: null, error: 'The wanted date is not a date.' };
  if (wanted && today && wanted < today) return { row: null, error: 'The wanted date has passed.' };
  const links = text('links');
  if (links) {
    const bad = links.split(/\s+/).filter((l) => l && !isHttpsLink(l));
    if (bad.length) return { row: null, error: 'Links must each start with https://, one per line.' };
  }
  return {
    row: {
      direction,
      audience,
      topic: text('topic'),
      format,
      wanted_date: wanted,
      language,
      must_include: text('must_include'),
      links,
      notes: text('notes'),
    },
    error: null,
  };
}

/** Every request, newest first. */
export async function fetchRequests(client) {
  const { data, error } = await client
    .from(REQUEST_TABLE)
    .select('*')
    .order('requested_at', { ascending: false })
    .limit(200);
  if (error) {
    logError('requests', error);
    return { requests: [], error: 'The requests could not be loaded. Reload the page to try again.' };
  }
  return { requests: data ?? [], error: null };
}

export async function createRequest(client, form, today) {
  const { row, error } = requestFromForm(form, today);
  if (error) return { request: null, error };
  const { data, error: dbError } = await client.from(REQUEST_TABLE).insert(row).select('*').maybeSingle();
  if (dbError || !data) {
    if (dbError) logError('request', dbError);
    return { request: null, error: 'The request could not be saved. Try again.' };
  }
  return { request: data, error: null };
}

// --- Loading (team only, with the service role, outside the repository) -------

const sqlText = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const sqlJson = (v) => `${sqlText(JSON.stringify(v))}::jsonb`;

/**
 * SQL that loads the deck's posts (the DATA list of the post deck page) into
 * the table. A rerun updates each post's words and pictures but never its
 * Posted tick.
 */
export function buildLoadSql(deck, folder) {
  if (!Array.isArray(deck) || !deck.length) throw new Error('No posts to load.');
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(folder)) throw new Error('Bad media folder.');
  const seen = new Set();
  const values = deck.map((p) => {
    if (typeof p.n !== 'string' || !/^[0-9]{2,3}$/.test(p.n) || seen.has(p.n)) throw new Error(`Bad or repeated post number: ${p.n}`);
    seen.add(p.n);
    if (!isIsoDate(p.date)) throw new Error(`Post ${p.n}: bad date`);
    if (p.link && !isHttpsLink(p.link)) throw new Error(`Post ${p.n}: link must start with https://`);
    for (const it of [...asArray(p.items), ...asArray(p.altItems)]) {
      if (!isSafeFile(it.file)) throw new Error(`Post ${p.n}: bad file name ${it.file}`);
    }
    const details = {
      items: asArray(p.items),
      record: asArray(p.record),
      notes: asArray(p.notes),
      reel: p.reel ? { plan: asArray(p.reel.plan) } : null,
      alt: p.alt ?? null,
      altItems: asArray(p.altItems),
    };
    return `(${[
      sqlText(p.n),
      `${sqlText(p.date)}::date`,
      sqlText(p.format),
      sqlText(p.aud),
      sqlText(p.lang),
      sqlText(p.title),
      sqlText(p.why),
      sqlText(p.link || null),
      sqlText(p.caption ?? ''),
      sqlText(p.tags),
      sqlText(folder),
      sqlJson(details),
    ].join(', ')})`;
  });
  return `insert into public.instagram_post_plan
  (n, post_date, format, audience, language, title, why, link, caption, tags, media_folder, details)
values
  ${values.join(',\n  ')}
on conflict (n) do update set
  post_date = excluded.post_date, format = excluded.format, audience = excluded.audience,
  language = excluded.language, title = excluded.title, why = excluded.why, link = excluded.link,
  caption = excluded.caption, tags = excluded.tags, media_folder = excluded.media_folder,
  details = excluded.details;
`;
}
