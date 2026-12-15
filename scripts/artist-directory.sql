-- Rows behind content/artists/directory.json, for the artist pages at
-- /artists/<handle> (lib/artistDirectory.js, app/artists/[slug]/page.tsx).
-- Read-only. Run it in the Supabase SQL editor (project "inkwell"), save the
-- single JSON value it returns as a file, then build the directory from it:
--
--   node scripts/build-artist-directory.mjs <saved-file.json> [YYYY-MM-DD]
--
-- Who is in it: artists whose verification passed, whose account is an artist
-- account, who can still sign in (blocked test and demo accounts carry
-- Supabase's ban mark, banned_until), with a username and a city.
-- lib/artistDirectory.js leaves out the known test and demo handles again, so
-- a slip here never reaches the site.
--
-- What leaves the database: only what an artist's profile already shows
-- publicly: handle, display name, bio, profile photo, city, state, country,
-- shop name, style tags, walk-ins, and a count of posts. Never an email,
-- phone, street address, booking link, document, rate or location.
--
-- Work photos: "work" lists up to 9 image addresses from the artist's own
-- posts (not deleted, not marked NSFW, cleared by the AI check). The build
-- script drops them unless SHOW_WORK_ON_WEB in lib/artistDirectory.js is
-- true. Posts are only visible to signed-in users in the app, so showing
-- them on the public site is the owner's decision.

select coalesce(json_agg(row_to_json(a) order by a.username), '[]'::json) as artists
from (
  select
    u.username,
    u.display_name,
    u.bio,
    u.avatar,
    ap.city,
    ap.state,
    ap.country,
    ap.shop_name,
    ap.specializations,
    coalesce(ap.walk_ins_accepted, false) as walk_ins_accepted,
    (select count(*) from posts p where p.author_id = ap.id and p.deleted_at is null) as posts,
    coalesce((
      select json_agg(w.url order by w.created_at desc)
      from (
        select p.media_urls[1] as url, p.created_at
        from posts p
        where p.author_id = ap.id
          and p.deleted_at is null
          and not coalesce(p.is_nsfw, false)
          and p.ai_detection_status = 'clear'
          and p.content_type in ('single', 'carousel')
          and not coalesce(u.hide_posts, false)
        order by p.created_at desc
        limit 9
      ) w
    ), '[]'::json) as work
  from artist_profiles ap
  join users u on u.id = ap.id
  left join auth.users au on au.id = ap.id
  where ap.verification_status = 'verified'
    and u.user_type = 'artist'
    and u.username is not null
    and nullif(trim(ap.city), '') is not null
    and (au.banned_until is null or au.banned_until <= now())
) a;
