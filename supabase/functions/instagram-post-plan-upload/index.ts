import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// The team's upload of an Instagram post's pictures and clips into the private
// instagram_post_plan bucket, for the admin page /admin/instagram-posts
// (supabase/migrations/20261216090000_instagram_post_plan.sql).
//
// One file per request:
//   POST /functions/v1/instagram-post-plan-upload?path=<folder>/img/<file>.jpg
//   Authorization: Bearer <the project's anon key>   (verify_jwt stays on)
//   x-upload-key: <a short-lived key>
//   Content-Type: image/jpeg | video/mp4
//   body: the file, 10 MB at most
//
// Keys: the team makes a random key, stores only its SHA-256 with an expiry of
// at most two hours in public.instagram_post_plan_upload_keys (service role
// only; no grant to anon or authenticated), uploads, then deletes the key's
// row. With no live key the function refuses everything. It writes only into
// this one bucket, only under <folder>/img/ or <folder>/vid/, and never reads,
// lists, signs or deletes a file.

import { createClient } from "jsr:@supabase/supabase-js@2";

const BUCKET = "instagram_post_plan";
const MAX_BYTES = 10 * 1024 * 1024;
const PATH = /^[a-z0-9][a-z0-9-]{0,62}\/(img\/[a-z0-9][a-z0-9-]{0,63}\.jpg|vid\/[a-z0-9][a-z0-9-]{0,63}\.mp4)$/;
const TYPES: Record<string, string> = { jpg: "image/jpeg", mp4: "video/mp4" };

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "POST only" });

  const key = req.headers.get("x-upload-key") ?? "";
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(key)) return json(401, { error: "no key" });
  const { data: live, error: keyError } = await admin
    .from("instagram_post_plan_upload_keys")
    .select("key_sha256")
    .eq("key_sha256", await sha256(key))
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (keyError || !live) return json(401, { error: "no live key" });

  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (!PATH.test(path)) return json(400, { error: "bad path" });
  const ext = path.slice(path.lastIndexOf(".") + 1);
  const type = (req.headers.get("content-type") ?? "").split(";")[0].trim();
  if (type !== TYPES[ext]) return json(415, { error: `content type must be ${TYPES[ext]}` });

  const body = new Uint8Array(await req.arrayBuffer());
  if (!body.length || body.length > MAX_BYTES) return json(413, { error: "empty or over 10 MB" });

  const { error } = await admin.storage.from(BUCKET).upload(path, body, { contentType: type, upsert: true });
  if (error) return json(500, { error: error.message });
  return json(200, { path, bytes: body.length });
});
