-- Signed-in users may only read the two older weekly stats views.
--
-- public.app_link_visit_counts (20261213000001_app_link_visits.sql) and
-- public.signup_source_counts (the Tat-logue repository's
-- 20261214200000_signup_sources.sql) were created with
--   revoke all ... from anon;  grant select ... to authenticated;
-- but Supabase's default privileges in public had already given
-- authenticated every right on them at create time (arwdDxtm: insert, select,
-- update, delete, truncate, references, trigger, maintain). Revoking from anon
-- only left all of that in place. The newer views
-- (20261214000001_app_link_visit_sweeps.sql) revoke from both roles first, and
-- are select-only for authenticated.
--
-- Nothing could be written through these views today (each is grouped, so
-- not updatable, and has no triggers), but a signed-in user should not hold
-- write, truncate, trigger or maintain rights on any object.
--
-- What uses them, and with which right:
--   - tatulogue.com admin analytics page (lib/admin/queries.ts):
--       fetchAppLinkVisits falls back to app_link_visit_counts (select);
--       fetchWebSignupSources reads signup_source_counts (select).
--     It runs as the signed-in admin (authenticated), so it keeps select.
--   - The SQL editor and service-role clients: postgres and service_role
--     keep all rights; this touches neither.
-- Nothing else in the database depends on either view, and no app, web or
-- edge function source in the two repositories names them.
--
-- Both views keep security_invoker = true, so the admin select policies on
-- app_link_visits and signup_sources still decide which rows anyone sees.
--
-- Only grants change: no view, table, row or policy is created, dropped or
-- rewritten. The revoke and grant run in one transaction, so readers never
-- see a moment without select.
--
-- Check after applying (read-only); each row should show authenticated=r:
--   select relname, relacl from pg_class
--   where oid in ('public.app_link_visit_counts'::regclass,
--                 'public.signup_source_counts'::regclass);
--
-- Undo (puts back the earlier, wider rights):
--   grant all on public.app_link_visit_counts to authenticated;
--   grant all on public.signup_source_counts to authenticated;

begin;

revoke all on public.app_link_visit_counts from anon, authenticated;
revoke all on public.signup_source_counts from anon, authenticated;
grant select on public.app_link_visit_counts to authenticated;
grant select on public.signup_source_counts to authenticated;

commit;
