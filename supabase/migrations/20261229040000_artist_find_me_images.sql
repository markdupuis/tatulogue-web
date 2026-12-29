-- "Find me on Tatulogue" Instagram images, one per artist, made and tracked on
-- the admin Users page.
--
--   image_url          the finished 1080 x 1350 picture on media.tatulogue.com;
--                      empty while the artist only has a needs_photo mark
--   source             'template' = made by the page, 'uploaded' = made by hand
--   needs_photo        their profile picture is a logo, a drawing or a tattoo,
--                      so a photo of the artist has to be found first
--   instagram_sent_at  when an admin marked it as posted; empty = not sent
--
-- Who can do what: signed out, nothing. Signed in: select, insert and update,
-- but row security lets only app admins (is_admin()) and website admins
-- (is_web_admin()) see or touch a row. No delete right. A trigger refuses
-- accounts that aren't artists.
--
-- Additive: one new table and one trigger function. Nothing existing changes.
--
-- Undo (loses which images were sent; the pictures themselves stay):
--   drop table if exists public.artist_find_me_images;
--   drop function if exists public.artist_find_me_images_check();

begin;

create table if not exists public.artist_find_me_images (
  artist_id uuid primary key references public.users (id) on delete cascade,
  image_url text,
  source text not null default 'template',
  needs_photo boolean not null default false,
  instagram_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint artist_find_me_images_source_check check (source in ('template', 'uploaded')),
  constraint artist_find_me_images_url_check check (image_url ~ '^https://media\.tatulogue\.com/'),
  constraint artist_find_me_images_sent_check check (instagram_sent_at is null or image_url is not null)
);

create or replace function public.artist_find_me_images_check()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not exists (select 1 from public.users where id = new.artist_id and user_type = 'artist') then
    raise exception 'Find me images are for artists only';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.artist_find_me_images_check() from public, anon, authenticated;

drop trigger if exists artist_find_me_images_check on public.artist_find_me_images;
create trigger artist_find_me_images_check
  before insert or update on public.artist_find_me_images
  for each row execute function public.artist_find_me_images_check();

alter table public.artist_find_me_images enable row level security;

revoke all on public.artist_find_me_images from public, anon, authenticated;
grant select, insert, update on public.artist_find_me_images to authenticated;

drop policy if exists artist_find_me_images_select_admin on public.artist_find_me_images;
create policy artist_find_me_images_select_admin on public.artist_find_me_images
  for select to authenticated using (public.is_admin() or public.is_web_admin());

drop policy if exists artist_find_me_images_insert_admin on public.artist_find_me_images;
create policy artist_find_me_images_insert_admin on public.artist_find_me_images
  for insert to authenticated with check (public.is_admin() or public.is_web_admin());

drop policy if exists artist_find_me_images_update_admin on public.artist_find_me_images;
create policy artist_find_me_images_update_admin on public.artist_find_me_images
  for update to authenticated
  using (public.is_admin() or public.is_web_admin())
  with check (public.is_admin() or public.is_web_admin());

commit;
