// Uploads a post deck's pictures and clips into the private instagram_post_plan
// bucket through the instagram-post-plan-upload function (team only).
//
//   UPLOAD_KEY=<key> SUPABASE_ANON=<anon key> \
//     node scripts/instagram-post-plan-upload.mjs <deck folder with img/ and vid/> <media folder>
//
// Before: make a random key (32+ letters, digits, - or _) and, with the service
// role, store its SHA-256 for at most two hours:
//   insert into public.instagram_post_plan_upload_keys (key_sha256, expires_at)
//   values ('<sha256 hex of the key>', now() + interval '30 minutes');
// After: delete that row. The key never goes in a file, a note or this repository.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const URL_BASE = 'https://wvndcypeecniuzrnwnmx.supabase.co/functions/v1/instagram-post-plan-upload';
const TYPES = { jpg: 'image/jpeg', mp4: 'video/mp4' };

const [dir, folder] = process.argv.slice(2);
const key = process.env.UPLOAD_KEY;
const anon = process.env.SUPABASE_ANON;
if (!dir || !folder || !key || !anon) {
  console.error('Usage: UPLOAD_KEY=... SUPABASE_ANON=... node scripts/instagram-post-plan-upload.mjs <deck dir> <media folder>');
  process.exit(2);
}

let ok = 0;
let failed = 0;
for (const sub of ['img', 'vid']) {
  const from = join(dir, sub);
  if (!existsSync(from)) continue;
  for (const name of readdirSync(from).sort()) {
    const ext = name.slice(name.lastIndexOf('.') + 1).toLowerCase();
    if (!TYPES[ext] || !/^[a-z0-9][a-z0-9-]{0,63}\.[a-z0-9]+$/.test(name)) continue;
    const path = `${folder}/${sub}/${name}`;
    const res = await fetch(`${URL_BASE}?path=${encodeURIComponent(path)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${anon}`, 'x-upload-key': key, 'Content-Type': TYPES[ext] },
      body: readFileSync(join(from, name)),
    });
    if (res.ok) ok++;
    else {
      failed++;
      console.error(`${path}: ${res.status} ${await res.text()}`);
    }
  }
}
console.error(`${ok} uploaded, ${failed} failed.`);
process.exit(failed ? 1 : 0);
