-- Orinoco — harden SECURITY DEFINER functions
--
-- Applied 2026-05-13 in response to Supabase database-linter advisors:
--   - 0011 (function_search_path_mutable) — touch_updated_at
--   - 0028/0029 (security_definer_function_executable) — handle_new_user
--
-- handle_new_user is a TRIGGER function only — it should never be invoked via
-- the REST RPC endpoint. We revoke EXECUTE from anon/authenticated/public to
-- close that surface. Triggers continue to fire because they run with the
-- function's definer privileges independent of role GRANTs.
--
-- grant_parental_consent stays callable by anon by design (the parent has no
-- account; they click an email link). Its 0028/0029 lints are accepted.

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from anon;
revoke execute on function public.handle_new_user() from authenticated;
revoke execute on function public.handle_new_user() from public;
