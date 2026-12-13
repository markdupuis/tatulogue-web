-- Counts behind content/cities/cities.json, for /tattoo-artists.
-- Read-only. Run in the Supabase SQL editor (project "inkwell") once a month,
-- then copy the numbers into the JSON and set counted_on to the day you ran it.
-- Counts only: no names, addresses or contact details leave the database.
--
-- Areas: a city and the towns next to it. Add a city to the JSON only when it
-- clears the rule in cities.json ("rule"): 4+ verified artists, 3+ with work posted.

with a as (
  select
    ap.id,
    lower(trim(ap.city)) as city,
    ap.specializations,
    ap.walk_ins_accepted,
    case
      when lower(trim(ap.city)) in ('salt lake city', 'murray', 'midvale', 'millcreek') then 'salt-lake-city'
      when lower(trim(ap.city)) in ('ogden', 'south ogden', 'clearfield', 'layton', 'riverdale', 'sunset city', 'sunset') then 'ogden'
      when lower(trim(ap.city)) in ('chicago', 'lombard', 'crystal lake') then 'chicago'
      when lower(trim(ap.city)) = 'idaho falls' then 'idaho-falls'
    end as area,
    (select count(*) from posts p where p.author_id = ap.id and p.deleted_at is null) as posts
  from artist_profiles ap
  join users u on u.id = ap.id
  where ap.verification_status = 'verified'
    and u.user_type = 'artist'
)
-- 1. Per area: artists, artists with work posted, posts, walk-ins.
select area,
       count(*) as artists,
       count(*) filter (where posts > 0) as artists_with_work,
       sum(posts) as posts,
       count(*) filter (where walk_ins_accepted) as walk_ins
from a
where area is not null
group by area
order by area;

-- 2. Per area and town.
-- select area, city, count(*) from a where area is not null group by 1, 2 order by 1, 3 desc;

-- 3. Styles per area.
-- select area, s as style, count(*) from a, unnest(coalesce(specializations, '{}')) s
-- where area is not null group by 1, 2 order by 1, 3 desc;

-- 4. Candidate cities anywhere (to find the next page worth making).
-- select lower(trim(ap.city)), upper(trim(ap.state)), count(*) from artist_profiles ap
-- join users u on u.id = ap.id where ap.verification_status = 'verified' and u.user_type = 'artist'
-- group by 1, 2 having count(*) >= 3 order by 3 desc;
