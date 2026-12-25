-- Feedback from the demo belongs to nobody. Only the server can write it, and no user can read it.
alter table public.feedback alter column user_id drop not null;
-- the limit below counts with the rights of whoever writes
grant select on public.feedback to service_role;
grant insert (kind, message, page, screen_size, browser) on public.feedback to service_role;

-- A visitor has no account to count by, so all of them together share one limit.
create or replace function public.limit_feedback() returns trigger language plpgsql set search_path = '' as $$
declare
  most constant int := case when new.user_id is null then 20 else 10 end;
begin
  perform pg_advisory_xact_lock(hashtextextended(coalesce(new.user_id::text, 'demo'), 0));
  if (select count(*) from public.feedback where user_id is not distinct from new.user_id and created_at > now() - interval '1 day') >= most then
    raise exception 'feedback_daily_limit';
  end if;
  return new;
end $$;
