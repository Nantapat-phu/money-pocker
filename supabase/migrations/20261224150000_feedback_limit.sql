-- Two messages sent at the same moment did not see each other, so more than 10 a day could get in.
create or replace function public.limit_feedback() returns trigger language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if (select count(*) from public.feedback where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'feedback_daily_limit';
  end if;
  return new;
end $$;
