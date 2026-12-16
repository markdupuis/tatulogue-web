-- Instagram post plan: the team's dated Instagram posts (captions, hashtags,
-- Story links, what to record) with their pictures and reel clips, shown on
-- the admin page /admin/instagram-posts, where admins tick each post Posted
-- and ask the team for new posts.
--
-- Four parts, all for admins (or the team's service role) only:
--
-- 1. public.instagram_post_plan, one row per post: n ('01', '02', ...),
--    post_date, format, audience, language, title, why, link (the Story
--    sticker's tracked link, https only), caption, tags, media_folder (the
--    folder in the storage bucket below that holds its pictures and clips),
--    details (jsonb: the pictures in order, the reel plan, what to record,
--    notes, and an alternative version where there is one), posted_at and
--    posted_by (the Posted tick, shared by every admin), created_at and
--    updated_at. A trigger stamps the tick: a tick sets posted_at to now and
--    posted_by to the admin who ticked (auth.uid(), never a value sent in),
--    an untick clears both; it keeps created_at and sets updated_at.
--
-- 2. A private storage bucket, instagram_post_plan, for the pictures (JPEG)
--    and clips (MP4), 10 MB a file at most. Admins read a file only
--    through a signed address that their own session asks for; there is no
--    public address.
--
-- 3. public.instagram_post_requests, one row per post an admin asks for:
--    id, direction (what the post should do, required), audience ('fans',
--    'artists' or 'both'), topic, format ('any', 'photo', 'carousel', 'reel'
--    or 'story'), wanted_date, language ('English', 'Spanish' or 'Both'),
--    must_include, links, notes, then the team's columns: status ('new',
--    'in_progress', 'done' or 'declined'), post_n (the post it became, in
--    instagram_post_plan), team_note; and requested_by (always the admin who
--    asked: auth.uid(), never a value sent in), requested_at, updated_at.
--    The team reads new requests with the service role on a schedule, makes
--    the post, adds it to instagram_post_plan with its files in the bucket,
--    and sets status, post_n and team_note.
--
-- 4. public.instagram_post_plan_upload_keys: short-lived upload keys for the
--    team's upload function (supabase/functions/instagram-post-plan-upload).
--    Only the SHA-256 of each key is kept, with its expiry. No grant to anon
--    or authenticated and no policy: only the service role reads it.
--
-- Who can do what:
--   - anon (signed out): nothing. No grant on the table; no storage policy.
--   - authenticated (signed in): select on the table, and update of posted_at
--     alone, but row security lets only app admins (public.admins,
--     is_admin()) and website admins (public.web_admins, is_web_admin()) see
--     or tick a row, as on crm_contacts and instagram_artists. An ordinary
--     signed-in user reads no row and ticks nothing. In storage, the one new
--     policy lets the same admins read (and so sign) the bucket's files;
--     nobody but service_role uploads, changes or deletes them.
--     Requests: admins read every request and add new ones (the request's
--     own fields only); status, post_n, team_note and requested_by are the
--     team's or the database's. Nobody but service_role changes or deletes one.
--   - Posts and files are loaded by the team with the service role, outside
--     this repository: the captions and pictures are unpublished plans, and
--     this repository is public.
-- Supabase's default privileges in public give anon and authenticated every
-- right on each new table, so the grants below start with a revoke from both.
--
-- Additive: three new tables, two trigger functions, one bucket and one
-- storage policy. No existing table, view, bucket, row, policy or grant changes.
-- The storage policies already live (read 15 Dec 2026) are each limited to
-- their own bucket (posts, bug_report_attachments, verification_docs), so
-- none of them reaches this one.
--
-- Check after applying (read-only):
--   select relname, relacl, relrowsecurity from pg_class
--   where oid = 'public.instagram_post_plan'::regclass;
--     (authenticated=r and no anon; update is granted on posted_at alone)
--   select id, public, file_size_limit, allowed_mime_types from storage.buckets
--   where id = 'instagram_post_plan';   (public false)
--   select relname, relacl, relrowsecurity from pg_class where oid in
--   ('public.instagram_post_requests'::regclass, 'public.instagram_post_plan_upload_keys'::regclass);
--     (requests: authenticated=r, insert per column; keys: no anon or authenticated)
--
-- Undo (drops the posts and their ticks; the bucket must be emptied first,
-- in the dashboard or with the service role):
--   drop policy if exists instagram_post_plan_admin_read on storage.objects;
--   delete from storage.buckets where id = 'instagram_post_plan';
--   drop table if exists public.instagram_post_plan_upload_keys;
--   drop table if exists public.instagram_post_requests;
--   drop function if exists public.instagram_post_requests_stamp();
--   drop table if exists public.instagram_post_plan;
--   drop function if exists public.instagram_post_plan_stamp();

begin;

create table if not exists public.instagram_post_plan (
  n text primary key,
  post_date date not null,
  format text,
  audience text,
  language text,
  title text not null,
  why text,
  link text,
  caption text not null default '',
  tags text,
  media_folder text not null,
  details jsonb not null default '{}'::jsonb,
  posted_at timestamptz,
  posted_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint instagram_post_plan_n_check check (n ~ '^[0-9]{2,3}$'),
  constraint instagram_post_plan_link_check check (link is null or link ~ '^https://'),
  constraint instagram_post_plan_folder_check check (media_folder ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
  constraint instagram_post_plan_details_check check (jsonb_typeof(details) = 'object')
);

comment on table public.instagram_post_plan is
  'Planned Instagram posts with their Posted ticks. Admin portal only (/admin/instagram-posts).';

create or replace function public.instagram_post_plan_stamp()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
    if new.posted_at is null then
      new.posted_by := null;
    elsif old.posted_at is null then
      new.posted_at := now();
      new.posted_by := auth.uid();
    else
      -- Already ticked: keep the first tick's time and admin.
      new.posted_at := old.posted_at;
      new.posted_by := old.posted_by;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.instagram_post_plan_stamp() from public, anon, authenticated;

drop trigger if exists instagram_post_plan_stamp on public.instagram_post_plan;
create trigger instagram_post_plan_stamp
  before insert or update on public.instagram_post_plan
  for each row execute function public.instagram_post_plan_stamp();

alter table public.instagram_post_plan enable row level security;

revoke all on public.instagram_post_plan from anon, authenticated;
grant select on public.instagram_post_plan to authenticated;
grant update (posted_at) on public.instagram_post_plan to authenticated;

drop policy if exists instagram_post_plan_select_admin on public.instagram_post_plan;
create policy instagram_post_plan_select_admin on public.instagram_post_plan
  for select to authenticated
  using (public.is_admin() or public.is_web_admin());

drop policy if exists instagram_post_plan_update_admin on public.instagram_post_plan;
create policy instagram_post_plan_update_admin on public.instagram_post_plan
  for update to authenticated
  using (public.is_admin() or public.is_web_admin())
  with check (public.is_admin() or public.is_web_admin());

-- The bucket: private, pictures and clips only, 10 MB a file. If it already
-- exists it is made private again, never opened.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('instagram_post_plan', 'instagram_post_plan', false, 10485760,
        array['image/jpeg', 'video/mp4'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists instagram_post_plan_admin_read on storage.objects;
create policy instagram_post_plan_admin_read on storage.objects
  for select to authenticated
  using (bucket_id = 'instagram_post_plan' and (public.is_admin() or public.is_web_admin()));

-- Requests for new posts.
create table if not exists public.instagram_post_requests (
  id uuid primary key default gen_random_uuid(),
  direction text not null,
  audience text not null default 'both',
  topic text,
  format text not null default 'any',
  wanted_date date,
  language text not null default 'English',
  must_include text,
  links text,
  notes text,
  status text not null default 'new',
  post_n text references public.instagram_post_plan (n) on update cascade on delete set null,
  team_note text,
  requested_by uuid default auth.uid(),
  requested_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint instagram_post_requests_direction_check check (char_length(btrim(direction)) between 3 and 2000),
  constraint instagram_post_requests_audience_check check (audience in ('fans', 'artists', 'both')),
  constraint instagram_post_requests_format_check check (format in ('any', 'photo', 'carousel', 'reel', 'story')),
  constraint instagram_post_requests_language_check check (language in ('English', 'Spanish', 'Both')),
  constraint instagram_post_requests_status_check check (status in ('new', 'in_progress', 'done', 'declined')),
  constraint instagram_post_requests_lengths_check check (
    coalesce(char_length(topic), 0) <= 200 and coalesce(char_length(must_include), 0) <= 2000
    and coalesce(char_length(links), 0) <= 2000 and coalesce(char_length(notes), 0) <= 2000)
);

comment on table public.instagram_post_requests is
  'Admins'' requests for new Instagram posts; the team reads new ones on a schedule. Admin portal only (/admin/instagram-posts).';

create or replace function public.instagram_post_requests_stamp()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    -- Whoever is signed in is the one who asked; with the service role
    -- (no signed-in user) the value sent is kept.
    new.requested_by := coalesce(auth.uid(), new.requested_by);
    new.requested_at := now();
  else
    new.requested_by := old.requested_by;
    new.requested_at := old.requested_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.instagram_post_requests_stamp() from public, anon, authenticated;

drop trigger if exists instagram_post_requests_stamp on public.instagram_post_requests;
create trigger instagram_post_requests_stamp
  before insert or update on public.instagram_post_requests
  for each row execute function public.instagram_post_requests_stamp();

alter table public.instagram_post_requests enable row level security;

revoke all on public.instagram_post_requests from anon, authenticated;
grant select on public.instagram_post_requests to authenticated;
grant insert (
  direction, audience, topic, format, wanted_date, language, must_include, links, notes
) on public.instagram_post_requests to authenticated;

drop policy if exists instagram_post_requests_select_admin on public.instagram_post_requests;
create policy instagram_post_requests_select_admin on public.instagram_post_requests
  for select to authenticated
  using (public.is_admin() or public.is_web_admin());

drop policy if exists instagram_post_requests_insert_admin on public.instagram_post_requests;
create policy instagram_post_requests_insert_admin on public.instagram_post_requests
  for insert to authenticated
  with check (public.is_admin() or public.is_web_admin());

-- Upload keys for the team's upload function (service role only).
create table if not exists public.instagram_post_plan_upload_keys (
  key_sha256 text primary key,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint instagram_post_plan_upload_keys_hash_check check (key_sha256 ~ '^[0-9a-f]{64}$'),
  constraint instagram_post_plan_upload_keys_expiry_check check (expires_at <= created_at + interval '2 hours')
);

comment on table public.instagram_post_plan_upload_keys is
  'SHA-256 of short-lived keys for the instagram-post-plan-upload function. Service role only.';

alter table public.instagram_post_plan_upload_keys enable row level security;
revoke all on public.instagram_post_plan_upload_keys from anon, authenticated;

commit;
