-- Counts behind content/styles/styles.json, for /tattoo-styles.
-- Read-only. Run in the Supabase SQL editor (project "inkwell") once a month,
-- then copy the numbers into the JSON and set counted_on to the day you ran it.
-- Counts only: no names, photos, profiles or contact details leave the database.
--
-- A style gets a page when it clears the rule in styles.json ("rule"):
-- 20+ verified artists tag it (35+ until December 2026, when it was lowered
-- to give blackwork, fine line and portrait their own pages).

with a as (
  select
    ap.id,
    coalesce(ap.specializations, '{}') as styles,
    ap.walk_ins_accepted,
    upper(trim(ap.state)) as region,
    (select count(*) from posts p where p.author_id = ap.id and p.deleted_at is null) as posts
  from artist_profiles ap
  join users u on u.id = ap.id
  where ap.verification_status = 'verified'
    and u.user_type = 'artist'
)
-- 1. Per style: artists, artists with work posted, posts, walk-ins, states and
--    provinces. Feeds "all_styles" and each page's numbers.
select s as style,
       count(*) as artists,
       count(*) filter (where posts > 0) as artists_with_work,
       sum(posts) as posts,
       count(*) filter (where walk_ins_accepted) as walk_ins,
       count(distinct region) as regions
from a, unnest(a.styles) s
group by s
order by 2 desc;

-- 2. Where each style's artists are: states and provinces with 3+ ("topRegions").
-- select s as style, region, count(*) from a, unnest(a.styles) s
-- group by 1, 2 having count(*) >= 3 order by 1, 3 desc;

-- 3. The tags artists pick alongside each style ("alsoTag", top 3).
-- select x as style, y as also, count(*) from a, unnest(a.styles) x, unnest(a.styles) y
-- where x <> y group by 1, 2 order by 1, 3 desc;

-- 4. Total verified artists ("totals.verified_artists").
-- select count(*) from a;
