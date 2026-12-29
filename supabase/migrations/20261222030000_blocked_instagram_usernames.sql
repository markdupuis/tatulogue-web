-- Blocked Instagram usernames: the admin portal's list (/admin/blocked-instagram)
-- of Instagram usernames that may not sign up to Tatulogue.
--
-- A sign-up is refused when a listed username is
--   * the Instagram handle on the artist sign-up form (or, later, on a "become
--     an artist" application or a profile edit), or
--   * the Tatulogue username being asked for (enthusiasts give no Instagram
--     handle, so this is the only name to go by for them).
-- Accounts that already exist are left alone, and keep saving their profile,
-- until they change to a blocked name.
--
-- This list is its own table, not a new kind in public.platform_blocklist: the
-- phone app's Blocklist tab shows a kind it does not know as a blocked person.
--
-- check_signup_allowed was last defined in the Flutter repository (Tat-logue),
-- supabase/migrations/20261208120000_platform_blocklist.sql. Anyone redefining
-- it must keep the instagram_username_blocked check below.

-- The bare username: lower case, no @, no web address around it, and none of
-- the invisible characters that come along with a copy and paste.
create or replace function public.instagram_username_normalise(p_value text)
returns text
language sql
immutable
set search_path to ''
as $$
  select regexp_replace(
    regexp_replace(
      regexp_replace(
        regexp_replace(lower(coalesce(p_value, '')), '[^a-z0-9._/:?#@-]', '', 'g'),
        '^@?(https?://)?((www|m)\.)?(instagram\.com|instagr\.am)/', ''),
      '[/?#].*$', ''),
    '[^a-z0-9._]', '', 'g');
$$;

-- The table's trigger runs it as the signed-in admin.
grant execute on function public.instagram_username_normalise(text) to authenticated;

create table if not exists public.blocked_instagram_usernames (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9._]{1,30}$'),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create or replace function public.fn_blocked_instagram_usernames_tidy()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
  new.username := public.instagram_username_normalise(new.username);
  return new;
end;
$$;

drop trigger if exists trg_blocked_instagram_usernames_tidy on public.blocked_instagram_usernames;
create trigger trg_blocked_instagram_usernames_tidy
  before insert or update on public.blocked_instagram_usernames
  for each row execute function public.fn_blocked_instagram_usernames_tidy();

-- Admins and web admins only.
alter table public.blocked_instagram_usernames enable row level security;
revoke all on public.blocked_instagram_usernames from anon, authenticated;
grant select, insert (username), delete on public.blocked_instagram_usernames to authenticated;

drop policy if exists blocked_instagram_usernames_select on public.blocked_instagram_usernames;
create policy blocked_instagram_usernames_select on public.blocked_instagram_usernames
  for select to authenticated using (public.is_admin() or public.is_web_admin());
drop policy if exists blocked_instagram_usernames_insert on public.blocked_instagram_usernames;
create policy blocked_instagram_usernames_insert on public.blocked_instagram_usernames
  for insert to authenticated with check (public.is_admin() or public.is_web_admin());
drop policy if exists blocked_instagram_usernames_delete on public.blocked_instagram_usernames;
create policy blocked_instagram_usernames_delete on public.blocked_instagram_usernames
  for delete to authenticated using (public.is_admin() or public.is_web_admin());

create or replace function public.instagram_username_blocked(p_username text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (
    select 1 from public.blocked_instagram_usernames b
    where b.username = public.instagram_username_normalise(p_username)
  );
$$;
revoke all on function public.instagram_username_blocked(text) from public, anon, authenticated;

-- The sign-up screen asks this first, so it can say the username is not
-- available before an account is made.
create or replace function public.check_signup_allowed(p_email text, p_username text default null)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select not public.platform_block_matches(p_email, p_username)
     and not public.instagram_username_blocked(p_username);
$$;

-- New accounts: the sign-up form's answers ride along in the auth user's
-- metadata, so a blocked name is refused before any account exists.
create or replace function public.fn_auth_users_block_instagram()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if public.instagram_username_blocked(new.raw_user_meta_data #>> '{signup_profile,artist,instagramHandle}')
     or public.instagram_username_blocked(new.raw_user_meta_data ->> 'username') then
    raise exception 'This Instagram username is blocked from Tatulogue'
      using errcode = 'P0001', hint = 'platform_blocked';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_auth_users_block_instagram on auth.users;
create trigger trg_auth_users_block_instagram
  before insert on auth.users
  for each row execute function public.fn_auth_users_block_instagram();

-- Google and Apple sign-ups pick their username and give their Instagram
-- handle after the account exists, so the profile tables check too.
create or replace function public.fn_users_block_instagram()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if (tg_op = 'INSERT' or new.username is distinct from old.username)
     and public.instagram_username_blocked(new.username)
     -- The app saves profiles with an upsert, which runs this insert trigger
     -- for people who already have a row: their unchanged name is fine.
     and not exists (select 1 from public.users u where u.id = new.id and u.username = new.username) then
    raise exception 'This username is not available'
      using errcode = 'P0001', hint = 'platform_blocked';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_users_block_instagram on public.users;
create trigger trg_users_block_instagram
  before insert or update of username on public.users
  for each row execute function public.fn_users_block_instagram();

create or replace function public.fn_artist_profiles_block_instagram()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if (tg_op = 'INSERT' or new.instagram_handle is distinct from old.instagram_handle)
     and public.instagram_username_blocked(new.instagram_handle)
     and not exists (
       select 1 from public.artist_profiles a
       where a.id = new.id and a.instagram_handle = new.instagram_handle
     ) then
    raise exception 'This Instagram username is blocked from Tatulogue'
      using errcode = 'P0001', hint = 'platform_blocked';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_artist_profiles_block_instagram on public.artist_profiles;
create trigger trg_artist_profiles_block_instagram
  before insert or update of instagram_handle on public.artist_profiles
  for each row execute function public.fn_artist_profiles_block_instagram();

revoke all on function public.fn_auth_users_block_instagram() from public, anon, authenticated;
revoke all on function public.fn_users_block_instagram() from public, anon, authenticated;
revoke all on function public.fn_artist_profiles_block_instagram() from public, anon, authenticated;
