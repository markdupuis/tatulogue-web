-- Records which store each app link visit was sent to, so the counts show, per
-- page, how many visitors head for the App Store and how many for Google Play.
--
-- Before this, an App Store badge tap on a computer (/app?src=<page>&store=ios,
-- which goes straight to the App Store) and a plain app button click on a
-- computer (which ends on the scan-this-code page) were both stored as
-- platform = 'desktop', with nothing to tell them apart.
--
-- src/worker.js fills store with where its response sends the visitor:
--   'ios'      the App Store (an iPhone, or any device with &store=ios)
--   'android'  Google Play (an Android phone, or any device with &store=android)
--   null       a page: the QR page on a computer, a shared link's page, or the
--              iPhone invite page of /get/<code> (whose button opens the App Store)
-- Rows written before this migration keep store = null: their store is unknown.
--
-- Additive only: one nullable column, its insert grant, and two views that gain
-- a column at the end. Nothing is dropped, renamed or rewritten. The Worker
-- writes the row again without store if this column or its grant is missing,
-- so it may ship before or after this migration.

alter table public.app_link_visits
  add column store text check (store is null or store in ('ios', 'android'));

-- The public key may insert only the columns the Worker sends
-- (20261213000001_app_link_visits.sql); store joins that list.
grant insert (store) on public.app_link_visits to anon, authenticated;

-- Same view as in 20261214000001_app_link_visit_sweeps.sql, with store added
-- as the last column (create or replace may only add columns at the end).
create or replace view public.app_link_visits_marked
  with (security_invoker = true)
as
select
  v.id,
  v.created_at,
  v.link,
  v.code,
  v.src,
  v.platform,
  v.via,
  v.country,
  v.is_bot,
  s.is_sweep,
  case when v.is_bot then 'bot' when s.is_sweep then 'sweep' else 'person' end as kind,
  v.store
from public.app_link_visits v
cross join lateral (
  select
    not v.is_bot
    and v.platform = 'desktop'
    and (
      select count(distinct w.src)
      from public.app_link_visits w
      where not w.is_bot
        and w.platform = 'desktop'
        and w.created_at between v.created_at - interval '180 seconds'
                             and v.created_at + interval '180 seconds'
    ) >= 3 as is_sweep
  offset 0 -- computes the check once per visit, not once per use below
) s;

-- Weekly counts of people, as before, plus how many of those people were sent
-- to each store. The rows stay one per week, link, code, src and platform, so
-- every existing reader of this view gets the same numbers.
-- visits - to_app_store - to_google_play is the people who got a page (on a
-- computer, mostly the QR page), once every row in the week has a store.
create or replace view public.app_link_visit_people_counts
  with (security_invoker = true)
as
select
  date_trunc('week', created_at)::date as week,
  link,
  code,
  src,
  platform,
  (count(*) filter (where kind = 'person'))::int as visits,
  (count(*) filter (where kind = 'person' and via = 'qr'))::int as qr_page_scans,
  (count(*) filter (where kind = 'sweep'))::int as sweep_visits,
  (count(*) filter (where kind = 'person' and store = 'ios'))::int as to_app_store,
  (count(*) filter (where kind = 'person' and store = 'android'))::int as to_google_play
from public.app_link_visits_marked
where kind <> 'bot'
group by 1, 2, 3, 4, 5;

-- Per page, which store people were sent to, all time; e.g. App Store badge
-- taps from computers:
--   select src, sum(to_app_store) from app_link_visit_people_counts
--   where platform = 'desktop' group by 1 order by 2 desc;
--
-- create or replace keeps each view's grants (select for authenticated only,
-- nothing for anon) and security_invoker, so the admin select policy on
-- app_link_visits still decides who sees rows.
