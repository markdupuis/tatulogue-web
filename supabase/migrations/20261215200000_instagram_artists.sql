-- Instagram artists to invite: the outreach list, kept in the admin portal
-- (/admin/instagram-artists) instead of a spreadsheet.
--
-- One row per artist, with the outreach list's columns: priority (A, B or C),
-- instagram_handle, instagram_link, name_shown, city, state_region, country,
-- area, main_styles, follower_range, shop, why_they_fit, dm_draft, source,
-- what_was_confirmed, on_tatulogue_or_admin_portal, picked, dm_sent_on and
-- answer; plus notes, archived_at (archive, never delete), created_at and
-- updated_at.
--
-- The handle is unique and stored the way Instagram treats it: lower case,
-- without the leading @ (the page shows it with one). A trigger tidies what
-- an admin types or pastes (" @Some.Artist ", or the profile's web address,
-- also m.instagram.com or instagr.am) into that form, fills instagram_link
-- from the handle when it is left empty (and moves it along when the handle
-- changes and the link was the handle's own), keeps created_at and sets
-- updated_at on every change. instagram_link must start with https:// so
-- the page never links to anything that could run a script.
--
-- Who can do what:
--   - anon (signed out): nothing. No grant at all.
--   - authenticated (signed in): select, insert and update rights (update on
--     every column but id, created_at and updated_at), but row
--     security lets only app admins (public.admins, is_admin()) and website
--     admins (public.web_admins, is_web_admin()) see or touch a row, as on
--     crm_contacts. An ordinary signed-in user reads no row, and any insert or
--     update is refused. No delete right for anyone but service_role:
--     archived_at takes a row off the list.
--   - postgres and service_role keep every right; this touches neither.
-- Supabase's default privileges in public give anon and authenticated every
-- right on each new table, so the grants below start with a revoke from both.
--
-- Additive: one new table and one new trigger function. No existing table,
-- view, row, policy or grant changes.
--
-- Check after applying (read-only); relacl should show authenticated=ar and
-- no anon (update is granted per column), and rowsecurity true:
--   select relname, relacl, relrowsecurity from pg_class
--   where oid = 'public.instagram_artists'::regclass;
--
-- Undo (drops the table and every row in it; export the list first):
--   drop table if exists public.instagram_artists;
--   drop function if exists public.instagram_artists_tidy();

begin;

create table if not exists public.instagram_artists (
  id uuid primary key default gen_random_uuid(),
  priority text not null default 'B',
  instagram_handle text not null,
  instagram_link text,
  name_shown text,
  city text,
  state_region text,
  country text,
  area text,
  main_styles text,
  follower_range text,
  shop text,
  why_they_fit text,
  dm_draft text,
  source text,
  what_was_confirmed text,
  on_tatulogue_or_admin_portal text,
  picked boolean not null default false,
  dm_sent_on date,
  answer text,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint instagram_artists_priority_check check (priority in ('A', 'B', 'C')),
  constraint instagram_artists_handle_check check (instagram_handle ~ '^[a-z0-9._]{1,30}$'),
  constraint instagram_artists_link_check check (instagram_link ~ '^https://'),
  constraint instagram_artists_handle_key unique (instagram_handle)
);

comment on table public.instagram_artists is
  'Instagram tattoo artists to invite to Tatulogue. Admin portal only (/admin/instagram-artists).';

create or replace function public.instagram_artists_tidy()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.instagram_handle := lower(btrim(coalesce(new.instagram_handle, '')));
  new.instagram_handle := regexp_replace(new.instagram_handle, '^(https?://)?((www|m)\.)?(instagram\.com|instagr\.am)/', '');
  new.instagram_handle := regexp_replace(new.instagram_handle, '[/?#].*$', '');
  new.instagram_handle := regexp_replace(new.instagram_handle, '^@', '');
  if tg_op = 'UPDATE' and new.instagram_handle <> old.instagram_handle
     and new.instagram_link is not distinct from old.instagram_link
     and old.instagram_link = 'https://www.instagram.com/' || old.instagram_handle || '/' then
    new.instagram_link := null;
  end if;
  new.instagram_link := btrim(new.instagram_link);
  if new.instagram_link is null or new.instagram_link = '' then
    new.instagram_link := 'https://www.instagram.com/' || new.instagram_handle || '/';
  end if;
  if tg_op = 'UPDATE' then
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.instagram_artists_tidy() from public, anon, authenticated;

drop trigger if exists instagram_artists_tidy on public.instagram_artists;
create trigger instagram_artists_tidy
  before insert or update on public.instagram_artists
  for each row execute function public.instagram_artists_tidy();

alter table public.instagram_artists enable row level security;

revoke all on public.instagram_artists from anon, authenticated;
grant select, insert on public.instagram_artists to authenticated;
grant update (
  priority, instagram_handle, instagram_link, name_shown, city, state_region,
  country, area, main_styles, follower_range, shop, why_they_fit, dm_draft,
  source, what_was_confirmed, on_tatulogue_or_admin_portal, picked,
  dm_sent_on, answer, notes, archived_at
) on public.instagram_artists to authenticated;

drop policy if exists instagram_artists_select_admin on public.instagram_artists;
create policy instagram_artists_select_admin on public.instagram_artists
  for select to authenticated
  using (public.is_admin() or public.is_web_admin());

drop policy if exists instagram_artists_insert_admin on public.instagram_artists;
create policy instagram_artists_insert_admin on public.instagram_artists
  for insert to authenticated
  with check (public.is_admin() or public.is_web_admin());

drop policy if exists instagram_artists_update_admin on public.instagram_artists;
create policy instagram_artists_update_admin on public.instagram_artists
  for update to authenticated
  using (public.is_admin() or public.is_web_admin())
  with check (public.is_admin() or public.is_web_admin());

commit;
