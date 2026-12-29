// "Find me on TATULOGUE" images on the admin Users page: which artists have
// one, which were posted to Instagram, and saving new ones. The table is
// public.artist_find_me_images (migration 20261229040000).

import { BRAND_LINE, HASHTAGS } from './postText.js';

const TABLE = 'artist_find_me_images';
const COLUMNS = 'artist_id, image_url, source, needs_photo, instagram_sent_at';
// The app's own upload endpoint: checks the signed-in user and stores the file.
const UPLOAD_URL = 'https://app.tatulogue.com/api/media/upload';
const TATTOO_CHOICES = 24;

export const FIND_ME_STATUS = {
  sent: 'Sent to Instagram',
  notSent: 'Not sent',
  needsPhoto: 'Needs a photo of them',
  needsTattoo: 'Needs a tattoo picture',
  none: 'No image yet',
};

/** Where an artist stands. Null for anyone who isn't an artist, or when the list couldn't be read. */
export function findMeStatus(user) {
  if (user.user_type !== 'artist' || user.find_me === null) return null;
  const row = user.find_me;
  if (row.image_url) return row.instagram_sent_at ? FIND_ME_STATUS.sent : FIND_ME_STATUS.notSent;
  if (!user.avatar || row.needs_photo) return FIND_ME_STATUS.needsPhoto;
  if (user.post_count === 0) return FIND_ME_STATUS.needsTattoo;
  return FIND_ME_STATUS.none;
}

export const EMPTY_FIND_ME = {
  image_url: null,
  source: 'template',
  needs_photo: false,
  instagram_sent_at: null,
};

/** Every saved row by artist id. Throws if the list can't be read. */
export async function fetchFindMeImages(client) {
  const { data, error } = await client.from(TABLE).select(COLUMNS);
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map(({ artist_id, ...row }) => [artist_id, row]));
}

/** The artist's tattoo pictures to choose from, most liked first. */
export async function fetchTattooChoices(client, artistId) {
  const { data, error } = await client
    .from('posts')
    .select('media_urls, like_user_ids, content_type, is_nsfw, ai_detection_status, created_at')
    .eq('author_id', artistId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return pickTattoos(data ?? []);
}

/** Leaves out videos, articles, sensitive posts and anything not cleared as real art. */
export function pickTattoos(posts) {
  return posts
    .filter(
      (p) =>
        !['video', 'article'].includes(p.content_type) &&
        !p.is_nsfw &&
        p.ai_detection_status === 'clear'
    )
    .sort((a, b) => (b.like_user_ids?.length ?? 0) - (a.like_user_ids?.length ?? 0))
    .flatMap((p) => p.media_urls ?? [])
    .filter((url) => /^https:\/\/.+\.(jpe?g|png|webp)$/i.test(url))
    .slice(0, TATTOO_CHOICES);
}

/** The Instagram name on their artist profile, or null if it isn't a valid one. */
export async function fetchInstagramHandle(client, artistId) {
  const { data } = await client
    .from('artist_profiles')
    .select('instagram_handle')
    .eq('id', artistId)
    .maybeSingle();
  return cleanInstagramHandle(data?.instagram_handle);
}

export function cleanInstagramHandle(value) {
  const handle = (value ?? '').trim().replace(/^@/, '').toLowerCase();
  return /^[a-z0-9._]{1,30}$/.test(handle) ? handle : null;
}

export function buildCaption(username, instagramHandle) {
  const who = instagramHandle ? `@${instagramHandle}` : username;
  return [
    `Find ${who} on TATULOGUE.`,
    BRAND_LINE,
    'No AI. Download now in app stores. www.tatulogue.com',
    HASHTAGS,
  ].join('\n\n');
}

/** Stores the picture, then saves it for the artist as not sent. */
export async function saveFindMeImage(client, artistId, blob, fetchImpl = fetch) {
  const { data } = await client.auth.getSession();
  const session = data?.session;
  if (!session) return { ok: false, error: 'You are signed out. Sign in again.' };

  // A new name each time, so an old copy is never shown from a cache.
  const path = `uploads/${session.user.id}/find-me-${artistId}-${Date.now()}.jpg`;
  let url;
  try {
    const res = await fetchImpl(`${UPLOAD_URL}?path=${encodeURIComponent(path)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'image/jpeg' },
      body: blob,
    });
    if (!res.ok) return { ok: false, error: `The upload failed (${res.status}).` };
    ({ url } = await res.json());
  } catch {
    return { ok: false, error: 'The upload failed. Check your connection.' };
  }

  const row = { image_url: url, source: 'template', needs_photo: false, instagram_sent_at: null };
  const { error } = await client.from(TABLE).upsert({ artist_id: artistId, ...row }, { onConflict: 'artist_id' });
  return error ? { ok: false, error: error.message } : { ok: true, row };
}

export async function setInstagramSent(client, artistId, sent) {
  const instagram_sent_at = sent ? new Date().toISOString() : null;
  const { data, error } = await client
    .from(TABLE)
    .update({ instagram_sent_at })
    .eq('artist_id', artistId)
    .select('artist_id');
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: 'Nothing was saved. Reload the page and try again.' };
  return { ok: true, instagram_sent_at };
}

/** Saves a picture to this device under the artist's name. */
export function downloadFindMeBlob(blob, username) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `find-me-${username}.jpg`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Fetched first: browsers open a picture from another domain instead of saving it. */
export async function downloadFindMeImage(imageUrl, username) {
  const res = await fetch(imageUrl);
  if (!res.ok) throw new Error('The image could not be downloaded.');
  downloadFindMeBlob(await res.blob(), username);
}
