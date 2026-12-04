-- Postgres lets PUBLIC execute every new function. Phase 2 granted these two to signed-in users
-- but never took them away from everyone else, so signed-out visitors could call them through
-- /rest/v1/rpc (they did nothing without a user, but they shouldn't be reachable at all).
-- Flagged by Supabase's advisor: anon_security_definer_function_executable.
revoke execute on function public.complete_onboarding(), public.reorder_photos(uuid[]) from public, anon;
grant execute on function public.complete_onboarding(), public.reorder_photos(uuid[]) to authenticated;
