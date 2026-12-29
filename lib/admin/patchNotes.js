// Releases and patch notes: one row per major release people can see, with its
// own lines, an Instagram image and where it has been posted. The table is
// public.release_posts (migration 20261229130000).

const TABLE = 'release_posts';
const COLUMNS =
  'id, version, released_on, notes, photo, image_url, instagram_sent_at, app_post_id, app_posted_at, created_at';
// The app's own upload endpoint: checks the signed-in user and stores the file.
const UPLOAD_URL = 'https://app.tatulogue.com/api/media/upload';

const photo = (id, slug, who, photographer) => ({
  id: `pexels-${id}`,
  src: `/patch-notes/pexels-${id}.jpg`,
  who,
  photographer,
  page: `https://www.pexels.com/photo/${slug}-${id}/`,
});

// Real people, never AI. In the order they are suggested: women and men take
// turns. Licence notes: public/patch-notes/LICENSES.md.
export const PHOTOS = [
  photo(7148602, 'a-grayscale-of-a-tattooed-bearded-man', 'Man with locs and tattooed arms', 'RDNE Stock project'),
  photo(32250565, 'tattooed-woman-posing-in-shadowed-studio', 'Woman with red curls and a neck tattoo', 'Montse Posada'),
  photo(15336572, 'portrait-of-a-man-with-tattoots', 'Man with a gold chain and tattooed hands', 'Wesley Davi'),
  photo(13870767, 'woman-with-tattoos', 'Woman with pink hair and tattooed arms', 'Matheus Bertelli'),
  photo(8859768, 'a-tattooed-man-in-white-shirt-looking-afar', 'Man with a topknot and a neck tattoo', 'Ron Lach'),
  photo(18271712, 'young-woman-with-tattoos-posing-in-a-dress-against-red-background', 'Woman with long hair and a sleeve', 'Eduardo López'),
  photo(31448630, 'tattooed-man-in-artistic-portrait', 'Man with face and neck tattoos', 'Maximilian Orlowsky'),
  photo(8563384, 'a-shaved-head-woman-raising-her-hands-full-of-tattoo', 'Woman with cropped hair and a tattooed arm', 'Chris F'),
  photo(31282568, 'black-and-white-portrait-of-tattooed-man', 'Man with a full tattoo suit', 'Mikhail Malinovsky'),
  photo(7898324, 'a-woman-full-of-body-tattoos', 'Woman with a mohawk and piercings', 'Antonio Friedemann'),
  photo(10612238, 'man-with-black-tattoo-on-his-left-arm', 'Bearded man with a full sleeve', 'Alexa Popovich'),
  photo(8865959, 'a-woman-in-white-crop-top-standing-on-the-street', 'Woman with green hair and tattooed arms', 'Bruno Castrioto'),
  photo(5236964, 'close-up-shot-of-a-man-with-a-tattoo-on-his-face', 'Man with a face tattoo in red light', 'cottonbro studio'),
  photo(13059119, 'woman-with-full-body-tattoo', 'Woman with a red mohawk and a chest piece', 'Joshua Roberts'),
  photo(34149042, 'portrait-of-a-thoughtful-tattooed-man-in-black-shirt', 'Man in a black shirt with a sleeve', 'Eric Moura'),
  photo(7868090, 'tattoos-on-woman-body-and-face', 'Woman with face and body art', 'Inna Mykytas'),
];

export function findPhoto(id) {
  return PHOTOS.find((p) => p.id === id) ?? null;
}

/** The first photo no release uses yet; once all are used, the least used one. */
export function suggestPhoto(releases) {
  const uses = (p) => releases.filter((r) => r.photo === p.id).length;
  return PHOTOS.reduce((best, p) => (uses(p) < uses(best) ? p : best)).id;
}

/** One line per change, without bullets or empty lines. */
export function noteLines(notes) {
  return notes
    .split('\n')
    .map((line) => line.trim().replace(/^[-•→*]\s*/, ''))
    .filter(Boolean);
}

/** The post text, in the format of the earlier patch notes posts. */
export function buildCaption({ version, notes }) {
  return [
    `NEW PATCH NOTES 🔧 TATULOGUE ${version}`,
    noteLines(notes).map((line) => `→ ${line}`).join('\n'),
    'Update TATULOGUE in the App Store or Google Play. Built for tattooers and tattoo culture. People over profit. Free. 18+.',
    '#tattoo #tattooartist #tattoos #tattooculture #tatulogue #appupdate',
  ].join('\n\n');
}

function versionParts(version) {
  return version.split('.').map(Number);
}

/** Newest version first. */
export function sortReleases(releases) {
  return [...releases].sort((a, b) => {
    const [x, y] = [versionParts(a.version), versionParts(b.version)];
    return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
  });
}

export async function fetchReleases(client) {
  const { data, error } = await client.from(TABLE).select(COLUMNS);
  if (error) return { releases: [], error: error.message };
  return { releases: sortReleases(data ?? []), error: null };
}

function explain(error) {
  return error.code === '23505' ? 'That version is already on the list.' : error.message;
}

export async function addRelease(client, { version, released_on, notes, photo: photoId }) {
  const { data, error } = await client
    .from(TABLE)
    .insert({ version: version.trim(), released_on: released_on || null, notes: noteLines(notes).join('\n'), photo: photoId })
    .select(COLUMNS)
    .single();
  return error ? { release: null, error: explain(error) } : { release: data, error: null };
}

export async function updateRelease(client, id, changes) {
  const { data, error } = await client.from(TABLE).update(changes).eq('id', id).select(COLUMNS).maybeSingle();
  if (error) return { release: null, error: explain(error) };
  if (!data) return { release: null, error: 'Nothing was saved. Reload the page and try again.' };
  return { release: data, error: null };
}

/** Stores the picture, then saves it on the release. */
export async function saveReleaseImage(client, release, blob, photoId, fetchImpl = fetch) {
  const { data } = await client.auth.getSession();
  const session = data?.session;
  if (!session) return { release: null, error: 'You are signed out. Sign in again.' };

  // A new name each time, so an old copy is never shown from a cache.
  const path = `uploads/${session.user.id}/patch-notes-${release.version}-${Date.now()}.jpg`;
  let url;
  try {
    const res = await fetchImpl(`${UPLOAD_URL}?path=${encodeURIComponent(path)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'image/jpeg' },
      body: blob,
    });
    if (!res.ok) return { release: null, error: `The upload failed (${res.status}).` };
    ({ url } = await res.json());
  } catch {
    return { release: null, error: 'The upload failed. Check your connection.' };
  }
  return updateRelease(client, release.id, { image_url: url, photo: photoId });
}

/** Publishes the release to everyone in the app, from the TATULOGUE account. */
export async function postReleaseToApp(client, id, caption) {
  const { data, error } = await client.rpc('post_release_to_app', { release_id: id, caption });
  return error ? { release: null, error: error.message } : { release: data, error: null };
}

export function patchNotesFileName(version) {
  return `tatulogue-patch-notes-${version}.jpg`;
}

export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
