-- Leaves test runs out of the app link visit counts.
--
-- Every row the live Worker writes has a country: Cloudflare sets
-- request.cf.country on each request it serves, and src/worker.js stores it.
-- On 15 December 2026 all 3,406 rows logged since 13 December through
-- Cloudflare had one. A row with no country was written by the Worker's code
-- running somewhere else: a test run or a local check on someone's machine,
-- where request.cf doesn't exist, while fetch still reached the live table.
--
-- That happened: tests/artistDirectory.test.mjs opened /app for 20 artists'
-- links with an Android user agent and didn't replace fetch, so every
-- `npm test` run from 15 December 09:15 UTC added 20 Android "people" under
-- 20 artist_<handle> sources, and a local check of the store column added 6
-- rows on 14 December at 21:37 UTC. By 16:10 UTC on 15 December that was 906
-- rows, about seven times the real people count for the week. The test is
-- fixed and every test file now runs behind a guard that blocks real network
-- calls (tests/support/noLiveNetwork.mjs); this migration marks the rows that
-- are already there, and any that slip through later.
--
-- Rule: a visit that isn't a bot and has no country is kind 'test'. Tests are
-- left out of people, of sweeps, and of the sweep check's window (so test rows
-- on desktop can't make a real person look like a sweep).
--
-- Nothing is deleted or rewritten: every row stays in app_link_visits, the
-- views compute the mark when read. Column lists stay as they are, with one
-- column added at the end of app_link_visits_marked (is_test) and one at the
-- end of app_link_visit_daily (tests), so every existing reader keeps working.
-- create or replace keeps each view's grants (select for authenticated only)
-- and security_invoker, so the admin select policy still decides who sees rows.
--
-- app_link_visit_counts (the admin page's fallback when the people view can't
-- be read) still counts everything the user-agent check lets through,
-- tests included, as it already counts sweeps.
--
-- Revisit the rule if Cloudflare ever logs real visits with no country:
--   select count(*) from app_link_visits_marked where kind = 'test'
--   and created_at > now() - interval '1 day';
-- should stay at 0 once the fixed tests are on every branch.
--
-- Undo: run the "Rollback" block at the end of this file (it restores the
-- three views exactly as 20261214210000_app_link_visit_store.sql and
-- 20261214000001_app_link_visit_sweeps.sql left them, without the added
-- columns; drop and recreate is needed to remove a column, so it recreates
-- the dependants and their grants too).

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
  case
    when v.is_bot then 'bot'
    when v.country is null then 'test'
    when s.is_sweep then 'sweep'
    else 'person'
  end as kind,
  v.store,
  (not v.is_bot and v.country is null) as is_test
from public.app_link_visits v
cross join lateral (
  select
    not v.is_bot
    and v.country is not null
    and v.platform = 'desktop'
    and (
      select count(distinct w.src)
      from public.app_link_visits w
      where not w.is_bot
        and w.country is not null
        and w.platform = 'desktop'
        and w.created_at between v.created_at - interval '180 seconds'
                             and v.created_at + interval '180 seconds'
    ) >= 3 as is_sweep
  offset 0 -- computes the check once per visit, not once per use below
) s;

-- Same columns and numbers for people as before; test rows no longer open a
-- (week, link, code, src, platform) row of their own with 0 visits.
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
where kind in ('person', 'sweep')
group by 1, 2, 3, 4, 5;

-- One row per UTC day. The sweep share is now of the visits from people and
-- sweeps only (tests left out); tests is the count of test rows that day.
create or replace view public.app_link_visit_daily
  with (security_invoker = true)
as
select
  (created_at at time zone 'UTC')::date as day,
  (count(*))::int as all_visits,
  (count(*) filter (where kind = 'bot'))::int as bots,
  (count(*) filter (where kind = 'sweep'))::int as sweeps,
  (count(*) filter (where kind = 'person'))::int as people,
  round(100.0 * count(*) filter (where kind = 'sweep')
        / nullif(count(*) filter (where kind in ('person', 'sweep')), 0), 1) as sweep_pct_of_non_bot,
  (count(*) filter (where kind = 'test'))::int as tests
from public.app_link_visits_marked
group by 1;

-- Check after applying (read-only):
--   select kind, count(*) from app_link_visits_marked group by 1;
--     (test should hold every non-bot row with no country)
--   select relname, relacl from pg_class where relname in
--     ('app_link_visits_marked', 'app_link_visit_people_counts', 'app_link_visit_daily');
--     (each should still show authenticated=r and nothing for anon)

-- Rollback (not run by this migration):
--
-- begin;
-- drop view public.app_link_visit_daily;
-- drop view public.app_link_visit_people_counts;
-- drop view public.app_link_visits_marked;
-- create view public.app_link_visits_marked with (security_invoker = true) as
-- select v.id, v.created_at, v.link, v.code, v.src, v.platform, v.via, v.country, v.is_bot, s.is_sweep,
--   case when v.is_bot then 'bot' when s.is_sweep then 'sweep' else 'person' end as kind,
--   v.store
-- from public.app_link_visits v
-- cross join lateral (
--   select not v.is_bot and v.platform = 'desktop' and (
--     select count(distinct w.src) from public.app_link_visits w
--     where not w.is_bot and w.platform = 'desktop'
--       and w.created_at between v.created_at - interval '180 seconds' and v.created_at + interval '180 seconds'
--   ) >= 3 as is_sweep
--   offset 0
-- ) s;
-- create view public.app_link_visit_people_counts with (security_invoker = true) as
-- select date_trunc('week', created_at)::date as week, link, code, src, platform,
--   (count(*) filter (where kind = 'person'))::int as visits,
--   (count(*) filter (where kind = 'person' and via = 'qr'))::int as qr_page_scans,
--   (count(*) filter (where kind = 'sweep'))::int as sweep_visits,
--   (count(*) filter (where kind = 'person' and store = 'ios'))::int as to_app_store,
--   (count(*) filter (where kind = 'person' and store = 'android'))::int as to_google_play
-- from public.app_link_visits_marked where kind <> 'bot' group by 1, 2, 3, 4, 5;
-- create view public.app_link_visit_daily with (security_invoker = true) as
-- select (created_at at time zone 'UTC')::date as day,
--   (count(*))::int as all_visits,
--   (count(*) filter (where kind = 'bot'))::int as bots,
--   (count(*) filter (where kind = 'sweep'))::int as sweeps,
--   (count(*) filter (where kind = 'person'))::int as people,
--   round(100.0 * count(*) filter (where kind = 'sweep')
--         / nullif(count(*) filter (where kind <> 'bot'), 0), 1) as sweep_pct_of_non_bot
-- from public.app_link_visits_marked group by 1;
-- revoke all on public.app_link_visits_marked from anon, authenticated;
-- revoke all on public.app_link_visit_people_counts from anon, authenticated;
-- revoke all on public.app_link_visit_daily from anon, authenticated;
-- grant select on public.app_link_visits_marked to authenticated;
-- grant select on public.app_link_visit_people_counts to authenticated;
-- grant select on public.app_link_visit_daily to authenticated;
-- commit;
