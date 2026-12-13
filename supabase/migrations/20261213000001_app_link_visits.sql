-- Counts visits to the site's app links, so each QR code, merch print and
-- page link can be measured, on iPhone too (iOS has no install referrer).
--
-- src/worker.js writes one row per GET of:
--   tatulogue.com/app?src=<where the link was shown>   (link = 'app')
--   tatulogue.com/get/<code>[?src=<item>]              (link = 'get')
-- before sending the visitor on to the App Store, Google Play or the QR page.
-- The write runs after the response (ctx.waitUntil), so it adds no delay, and
-- the redirect works the same whether or not this table exists.
--
-- Nothing about the person is kept: no user agent, IP address, device id or
-- account. Only which link, its src/code, the device type, whether the visit
-- came from scanning one of our own QR pages (via = 'qr'), Cloudflare's
-- two-letter country code, and a bot flag for crawlers and link previews.
--
-- Unlike attribution_events, code has no foreign key to affiliates: merch
-- codes such as "wear" are counted even before they become affiliate codes.

create table public.app_link_visits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  link text not null check (link in ('app', 'get')),
  code text check (code is null or code ~ '^[A-Za-z0-9_-]{1,64}$'),
  src text not null default 'direct' check (src ~ '^[A-Za-z0-9_-]{1,48}$'),
  platform text not null check (platform in ('ios', 'android', 'desktop')),
  via text check (via is null or via = 'qr'),
  country text check (country is null or country ~ '^[A-Z0-9]{2}$'),
  is_bot boolean not null default false,
  check ((link = 'get') = (code is not null))
);

create index app_link_visits_created_at_idx on public.app_link_visits (created_at desc);

alter table public.app_link_visits enable row level security;

-- The worker writes with the public anon key, like attribution_events. The
-- check constraints above keep every column to a short known shape.
create policy "app_link_visits_insert_any"
  on public.app_link_visits
  for insert
  to anon, authenticated
  with check (true);

-- Only staff read it (web admins, and app admins as on attribution_events).
create policy "app_link_visits_admin_select"
  on public.app_link_visits
  for select
  to authenticated
  using (
    is_web_admin()
    or exists (select 1 from public.admins a where a.user_id = auth.uid())
  );

-- No update or delete policy, and no rights to them: rows can't be changed
-- or removed through the API. anon can't read either.
revoke update, delete, truncate on public.app_link_visits from anon, authenticated;
revoke select on public.app_link_visits from anon;

-- Insert only the columns the worker sends. Supabase's default privileges
-- grant insert on every column, which would let anyone holding the public key
-- pick created_at (backdate or future-date visits) or id. With a column-level
-- grant, id and created_at always take their defaults; an insert that names
-- either is refused with "permission denied".
revoke insert on public.app_link_visits from anon, authenticated;
grant insert (link, code, src, platform, via, country, is_bot)
  on public.app_link_visits to anon, authenticated;

-- Weekly counts without bots, for the admin analytics page and the SQL editor.
-- security_invoker makes the view run with the reader's rights, so the admin
-- select policy above still decides who sees anything.
create view public.app_link_visit_counts
  with (security_invoker = true)
as
select
  date_trunc('week', created_at)::date as week,
  link,
  code,
  src,
  platform,
  count(*)::int as visits,
  count(*) filter (where via = 'qr')::int as qr_page_scans
from public.app_link_visits
where not is_bot
group by 1, 2, 3, 4, 5;

revoke all on public.app_link_visit_counts from anon;
grant select on public.app_link_visit_counts to authenticated;
