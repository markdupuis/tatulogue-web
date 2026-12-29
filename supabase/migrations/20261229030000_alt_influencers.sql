-- Alternative influencers to invite: goth, punk, metal, alt fashion and tattooed
-- creators with a high following who could move to an alternative social app.
-- Kept in the admin portal at /admin/alt-influencers, apart from the tattoo
-- artists list (public.instagram_artists).
--
-- Same shape and rules as public.instagram_artists
-- (20261215200000_instagram_artists.sql): one row per handle, priority A, B or
-- C, picked, dm_sent_on, answer and notes, archived and never deleted. What
-- differs: scenes (goth, punk...) in place of tattoo styles, followers as a
-- number so the list sorts by size, followers_checked_on (the date on the page
-- the count came from, empty when that page shows none), other_platforms, and
-- why_they_could_pivot.
--
-- The trigger function public.instagram_artists_tidy() is reused as it is: it
-- only touches instagram_handle, instagram_link, created_at and updated_at.
--
-- Who can do what: as on instagram_artists. Signed out: nothing. Signed in:
-- select, insert and update, but row security lets only app admins
-- (is_admin()) and website admins (is_web_admin()) see or touch a row. No
-- delete right.
--
-- Additive: one new table. Nothing existing changes.
--
-- Undo (drops the table and every row in it; export the list first):
--   drop table if exists public.alt_influencers;

begin;

create table if not exists public.alt_influencers (
  id uuid primary key default gen_random_uuid(),
  priority text not null default 'B',
  instagram_handle text not null,
  instagram_link text,
  name_shown text,
  city text,
  state_region text,
  country text,
  area text,
  scenes text,
  followers integer,
  followers_checked_on date,
  other_platforms text,
  why_they_could_pivot text,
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
  constraint alt_influencers_priority_check check (priority in ('A', 'B', 'C')),
  constraint alt_influencers_handle_check check (instagram_handle ~ '^[a-z0-9._]{1,30}$'),
  constraint alt_influencers_link_check check (instagram_link ~ '^https://'),
  constraint alt_influencers_followers_check check (followers >= 0),
  constraint alt_influencers_handle_key unique (instagram_handle)
);

comment on table public.alt_influencers is
  'Alternative influencers to invite to Tatulogue. Admin portal only (/admin/alt-influencers).';

drop trigger if exists alt_influencers_tidy on public.alt_influencers;
create trigger alt_influencers_tidy
  before insert or update on public.alt_influencers
  for each row execute function public.instagram_artists_tidy();

alter table public.alt_influencers enable row level security;

revoke all on public.alt_influencers from anon, authenticated;
grant select, insert on public.alt_influencers to authenticated;
grant update (
  priority, instagram_handle, instagram_link, name_shown, city, state_region,
  country, area, scenes, followers, followers_checked_on, other_platforms,
  why_they_could_pivot, dm_draft, source, what_was_confirmed,
  on_tatulogue_or_admin_portal, picked, dm_sent_on, answer, notes, archived_at
) on public.alt_influencers to authenticated;

drop policy if exists alt_influencers_select_admin on public.alt_influencers;
create policy alt_influencers_select_admin on public.alt_influencers
  for select to authenticated
  using (public.is_admin() or public.is_web_admin());

drop policy if exists alt_influencers_insert_admin on public.alt_influencers;
create policy alt_influencers_insert_admin on public.alt_influencers
  for insert to authenticated
  with check (public.is_admin() or public.is_web_admin());

drop policy if exists alt_influencers_update_admin on public.alt_influencers;
create policy alt_influencers_update_admin on public.alt_influencers
  for update to authenticated
  using (public.is_admin() or public.is_web_admin())
  with check (public.is_admin() or public.is_web_admin());

commit;
