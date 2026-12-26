-- Supabase adds this helper to new projects and lets everyone call it. It only works for its own trigger, so nobody needs to.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;
