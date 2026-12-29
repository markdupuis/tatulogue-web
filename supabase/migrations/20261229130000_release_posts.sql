-- Releases and patch notes: one row per major release people can see, kept on
-- the admin Patch Notes page.
--
--   released_on        the day it went live on the App Store; empty while a
--                      store still has it in review
--   notes              what changed, one line per change
--   photo              which stock photo the image uses (lib/admin/patchNotes.js)
--   image_url          the finished picture on media.tatulogue.com
--   instagram_sent_at  when an admin marked it as posted; empty = not sent
--   app_post_id/_at    the post in the app, set only by post_release_to_app()
--
-- Who can do what: signed out, nothing. Signed in: only admins (is_admin()) and
-- website admins (is_web_admin()) see or change a row. No delete right.
-- post_release_to_app() publishes to everyone as the official account and is
-- for app admins only, through the existing create_post_as_official().
--
-- The first rows come from the App Store version history, RELEASE_STATE.md and
-- the patch notes already published in the app and in content/changelog, read
-- 2026-12-29. 1.0.14 includes what was added to it over the air until November
-- 9. Small fix-only versions (1.0.7, 1.0.9, 1.0.10) are left out, and 1.0.17 is
-- part of 1.0.18.
--
-- Additive. Undo (posts already in the app stay):
--   drop function if exists public.post_release_to_app(uuid, text);
--   drop table if exists public.release_posts;

begin;

create table if not exists public.release_posts (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  released_on date,
  notes text not null,
  photo text,
  image_url text,
  instagram_sent_at timestamptz,
  app_post_id text,
  app_posted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint release_posts_version_check check (version ~ '^\d+\.\d+\.\d+$'),
  constraint release_posts_notes_check check (btrim(notes) <> ''),
  constraint release_posts_url_check check (image_url ~ '^https://media\.tatulogue\.com/')
);

alter table public.release_posts enable row level security;

revoke all on public.release_posts from public, anon, authenticated;
grant select on public.release_posts to authenticated;
grant insert (version, released_on, notes, photo) on public.release_posts to authenticated;
grant update (released_on, notes, photo, image_url, instagram_sent_at) on public.release_posts to authenticated;

drop policy if exists release_posts_select_admin on public.release_posts;
create policy release_posts_select_admin on public.release_posts
  for select to authenticated using (public.is_admin() or public.is_web_admin());

drop policy if exists release_posts_insert_admin on public.release_posts;
create policy release_posts_insert_admin on public.release_posts
  for insert to authenticated with check (public.is_admin() or public.is_web_admin());

drop policy if exists release_posts_update_admin on public.release_posts;
create policy release_posts_update_admin on public.release_posts
  for update to authenticated
  using (public.is_admin() or public.is_web_admin())
  with check (public.is_admin() or public.is_web_admin());

-- One step, so a release can't be posted twice by two clicks or two admins.
-- If its post was deleted in the app, it can be posted again.
create or replace function public.post_release_to_app(release_id uuid, caption text)
returns public.release_posts
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_release public.release_posts;
  v_post public.posts;
begin
  if not public.is_admin() then
    raise exception 'Only app admins can post in the app' using errcode = '42501';
  end if;
  select * into v_release from public.release_posts r where r.id = release_id for update;
  if not found then
    raise exception 'That release is not on the list';
  end if;
  if v_release.image_url is null then
    raise exception 'Save an image first';
  end if;
  if btrim(coalesce(caption, '')) = '' then
    raise exception 'The text is empty';
  end if;
  if exists (select 1 from public.posts p where p.id = v_release.app_post_id and p.deleted_at is null) then
    raise exception 'This release is already posted in the app';
  end if;
  v_post := public.create_post_as_official(jsonb_build_object(
    'content_type', 'single',
    'media_urls', jsonb_build_array(v_release.image_url),
    'caption', caption
  ));
  update public.release_posts r
    set app_post_id = v_post.id, app_posted_at = now()
    where r.id = release_id
    returning * into v_release;
  return v_release;
end;
$$;

revoke all on function public.post_release_to_app(uuid, text) from public, anon, authenticated;
grant execute on function public.post_release_to_app(uuid, text) to authenticated;

insert into public.release_posts (version, released_on, photo, app_post_id, app_posted_at, notes) values
('1.0.19', null, 'pexels-7148602', null, null,
'Likes stay put: the heart stays filled when you leave a post and come back
The keyboard closes when you add a photo to a new post, so you can finish and post it
No more repeated location popups while you use your feed or search
Reset your password with a 6-digit code sent to your email
Photos in messages open and close properly'),
('1.0.18', '2026-12-16', 'pexels-32250565', null, null,
'Events: find tattoo conventions, flash days and fundraisers. Artists can post their own (menu > Events)
Guest Spot Finder for artists: list open guest spots or search for one (from your profile)
Posts whose images carry AI-generator tags are flagged to our team for review
Profile photos save again on Android: choose, crop and remove your photo
Fixed the app closing right after opening on iPhones with iOS 27'),
('1.0.16', '2026-11-24', 'pexels-15336572', null, null,
'TATULOGUE now works on iPad, with a layout made for the bigger screen
Now available in Mexico, with local addresses and postal codes
Now in Spanish: the app follows your phone''s language
Distances in km and sizes in cm outside the US, and artist rates in their own currency'),
('1.0.15', '2026-11-12', 'pexels-13870767', null, null,
'Share any post to your Instagram Story, with an @tatulogue credit on it
Share posts to Instagram as a post or Reel: your caption and the TATULOGUE link are copied, ready to paste
Copy a post''s link straight from the share menu'),
('1.0.14', '2026-10-17', 'pexels-8859768', null, null,
'Push notifications now reach iPhones too
Choose which push notifications you get
Articles now show up in your For You feed
Fill the square or fit the whole photo when you post
New tattoo style: Cover-ups
Artists can add how to book to their profile
Comments no longer post twice'),
('1.0.13', '2026-10-12', 'pexels-18271712', 'babbf9b6-8ea1-45e9-b9bd-97a024145148', '2026-10-13 16:36:31+00',
'Profile links: add up to 10, and they save and show properly
Swipe through posts and every photo from a profile
Photo counter: dots and a count on posts with more than one photo
Push notifications for likes, comments, follows, messages and mentions
Sign in with Apple on iPhone
Follow back, and tap any profile picture to enlarge it'),
('1.0.12', '2026-09-18', 'pexels-31448630', null, null,
'Fixed a crash when uploading photos
NSFW tags on your own posts now save
Fixed Google sign-in getting stuck
Liking a post no longer jumps you to the top of the feed
Tag search finds the posts carrying that tag
Fixed comment likes in Articles'),
('1.0.11', '2026-09-15', 'pexels-8563384', '09bf03fa-120e-4a92-83f3-78bfe11f79f8', '2026-09-15 21:26:21+00',
'Your feed keeps loading as you scroll
Notifications take you straight to the right post, comment or profile
Double-tap to like
Tag your own posts NSFW so they are blurred for other users
@ mention people in comments and they get notified
Swipe straight through someone''s posts from their profile
Add links to your profile bio
New report options, including one for underage content
Tablets get a real layout, not a stretched phone screen'),
('1.0.8', '2026-08-27', 'pexels-31282568', null, null,
'Search finds artists by city, state or zip, and matches shop location too
New search filters: Open Now and Accepts Walk-ins
Tag posts with up to 5 tattoo styles
Pinch to zoom on post photos
Display names, so your legal name is no longer shown publicly
Videos upload faster, up to 100MB
Notifications for comments, likes and new followers arrive again
Removed pop-up ads')
on conflict (version) do nothing;

commit;
