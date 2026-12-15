-- Marks crawler "sweeps" in the app link visit log, so the counts show people.
--
-- The user-agent filter in src/worker.js (is_bot) misses crawlers that send a
-- normal desktop browser's user agent. They show up as bursts: one machine (or
-- a farm of them in several countries) opens the app button of 8 to 40
-- different pages within a minute or two. No person does that: a person on a
-- computer who clicks an app button lands on a QR page, and may click a second
-- one, but not a third page's button within three minutes.
--
-- Rule: a desktop visit that is not a bot is a sweep when the desktop non-bot
-- visits within 180 seconds of it (before or after, itself included) came from
-- at least 3 different src values. One or two src values stay people, so a
-- person who clicks the header button and then the page's own button is kept.
-- Phone visits are never marked: a phone goes straight to its store, and no
-- phone bursts have been seen.
--
-- Nothing is deleted or rewritten. Every row stays in app_link_visits; these
-- views only compute the mark when read, so the rule also applies to rows
-- logged before it, and the Worker's insert is unchanged.
--
-- Revisit the rule if desktop visits from people pass roughly 200 a day: then
-- three unrelated people on three pages within three minutes stop being rare.

-- Every visit, with its mark. kind is 'bot', 'sweep' or 'person'.
create view public.app_link_visits_marked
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
  case when v.is_bot then 'bot' when s.is_sweep then 'sweep' else 'person' end as kind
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

-- Weekly counts of people only: the same columns as app_link_visit_counts
-- (which still counts sweeps), plus how many sweep visits were left out.
create view public.app_link_visit_people_counts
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
  (count(*) filter (where kind = 'sweep'))::int as sweep_visits
from public.app_link_visits_marked
where kind <> 'bot'
group by 1, 2, 3, 4, 5;

-- One row per UTC day: people, sweeps and bots, and the sweeps' share of the
-- visits the user-agent filter let through.
create view public.app_link_visit_daily
  with (security_invoker = true)
as
select
  (created_at at time zone 'UTC')::date as day,
  (count(*))::int as all_visits,
  (count(*) filter (where kind = 'bot'))::int as bots,
  (count(*) filter (where kind = 'sweep'))::int as sweeps,
  (count(*) filter (where kind = 'person'))::int as people,
  round(100.0 * count(*) filter (where kind = 'sweep')
        / nullif(count(*) filter (where kind <> 'bot'), 0), 1) as sweep_pct_of_non_bot
from public.app_link_visits_marked
group by 1;

-- Same access as app_link_visit_counts: security_invoker keeps the admin
-- select policy on app_link_visits in charge; signed-in users may only read
-- (and only admins see rows), anon gets nothing.
revoke all on public.app_link_visits_marked from anon, authenticated;
revoke all on public.app_link_visit_people_counts from anon, authenticated;
revoke all on public.app_link_visit_daily from anon, authenticated;
grant select on public.app_link_visits_marked to authenticated;
grant select on public.app_link_visit_people_counts to authenticated;
grant select on public.app_link_visit_daily to authenticated;
