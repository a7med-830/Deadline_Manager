-- The public calendar edge function uses the service role to resolve a feed
-- token, then reads only that user's memberships and their groups' tasks.
-- These grants do not change anon/authenticated access or bypass the token.

grant select on table public.calendar_feeds to service_role;
grant select on table public.members, public.tasks, public.courses, public.groups
  to service_role;
