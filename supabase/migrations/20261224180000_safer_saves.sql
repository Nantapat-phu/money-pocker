-- The browser gives every save an id. When only the answer was lost, trying again does not save it twice.
create table private.saved_requests (
  user_id uuid not null references auth.users (id) on delete cascade,
  id uuid not null,
  saved_at timestamptz not null default now(),
  primary key (user_id, id)
);
create function private.is_new_request(request uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into private.saved_requests (user_id, id) values ((select auth.uid()), request) on conflict do nothing;
  return found;
end $$;
-- PostgreSQL lets everyone run a new function, and from here on users can look into this schema
revoke execute on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_new_request(uuid) to authenticated;

-- Answers null when this request was saved before. The rest is as it was.
drop function public.apply_changes(jsonb);
create function public.apply_changes(changes jsonb, request uuid default null) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  change jsonb;
  new_rows jsonb;
  names text;
  result jsonb;
  results jsonb := '[]';
  ids jsonb := '{}';
  link record;
begin
  -- one save at a time per user, so two tabs cannot both pay the last part of a loan
  perform pg_advisory_xact_lock(hashtextextended((select auth.uid())::text, 0));
  if request is not null and not private.is_new_request(request) then return null; end if;

  for change in select value from jsonb_array_elements(changes) loop
    if change ->> 'op' = 'insert' then
      new_rows := change -> 'rows';
      for link in select key, value from jsonb_each_text(coalesce(change -> 'refs', '{}')) loop
        select jsonb_agg(r.value || jsonb_build_object(link.key, ids -> link.value) order by r.ordinality)
          into new_rows from jsonb_array_elements(new_rows) with ordinality r;
      end loop;
      select string_agg(distinct format('%I', k), ', ') into names from jsonb_array_elements(new_rows) r, jsonb_object_keys(r) k;
      execute format('with done as (insert into public.%1$I (%2$s) select %2$s from jsonb_populate_recordset(null::public.%1$I, $1) returning *)
        select jsonb_agg(to_jsonb(done) - ''user_id'') from done', change ->> 'table', names) into result using new_rows;
      if change ? 'ref' then ids := ids || jsonb_build_object(change ->> 'ref', result -> 0 -> 'id'); end if;

    elsif change ->> 'op' = 'update' then
      select string_agg(format('%1$I = (jsonb_populate_record(null::public.%2$I, $2)).%1$I', k, change ->> 'table'), ', ')
        into names from jsonb_object_keys(change -> 'set') k;
      execute format('with done as (update public.%I t set %s where to_jsonb(t) @> $1 returning t.*)
        select coalesce(jsonb_agg(to_jsonb(done) - ''user_id''), ''[]'') from done', change ->> 'table', names)
        into result using change -> 'match', change -> 'set';

    elsif change ->> 'op' = 'delete' then
      execute format('with done as (delete from public.%I t where to_jsonb(t) @> $1 returning t.*)
        select coalesce(jsonb_agg(to_jsonb(done) - ''user_id''), ''[]'') from done', change ->> 'table')
        into result using change -> 'match';

    -- an amount that was worked out from a balance is only right while the balance is the same
    elsif change ->> 'op' = 'check' then
      select coalesce(jsonb_agg(change -> 'match'), '[]') into result from public.account_balances b where to_jsonb(b) @> (change -> 'match');

    else raise exception 'unknown_change';
    end if;

    if change ? 'count' and jsonb_array_length(result) <> (change ->> 'count')::int then raise exception 'changed_elsewhere'; end if;
    results := results || jsonb_build_array(result);
  end loop;

  if exists (select from public.loan_balances where still_owed < 0) then raise exception 'over_repaid'; end if;
  return results;
end $$;
revoke execute on function public.apply_changes(jsonb, uuid) from public, anon;
grant execute on function public.apply_changes(jsonb, uuid) to authenticated;

-- Google confirms the address of everybody who signs in. Mail with amounts in it must never go to one that nobody confirmed.
create or replace function public.mail_people(since date) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.user_id,
    'email', u.email,
    'joined_at', p.created_at,
    'profile', to_jsonb(p) - '{user_id,created_at}'::text[],
    'logged', (select coalesce(jsonb_agg(day), '[]') from (
      select happened_on as day from public.transactions where user_id = p.user_id and happened_on >= since
      union select day from public.no_spend_days where user_id = p.user_id and day >= since) days),
    'sent', (select coalesce(jsonb_agg(jsonb_build_object('topic', topic, 'day', period_on)), '[]')
      from public.notifications where user_id = p.user_id and period_on >= since and emailed_at is not null and topic in ('log_reminder', 'money_summary'))
  ) order by p.created_at), '[]')
  from public.profiles p join auth.users u on u.id = p.user_id
  where u.email is not null and u.email_confirmed_at is not null
$$;

-- A photo is one file in the folder of its owner, and a new one is there for a moment before the old one goes.
-- With a limit nobody can fill the storage by asking for it directly. Many at the same moment can still pass it by a few.
create function private.photo_count() returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from storage.objects where bucket_id = 'avatars' and name like auth.uid() || '/%'
$$;
revoke execute on function private.photo_count() from public;
grant execute on function private.photo_count() to authenticated;
create policy few_photos on storage.objects as restrictive for insert to authenticated
  with check (bucket_id <> 'avatars' or (cardinality(storage.foldername(name)) = 1 and private.photo_count() < 5));
-- the site never moves a file, and one in an inner folder would stay behind when the account goes
create policy no_moved_photos on storage.objects as restrictive for update to authenticated using (bucket_id <> 'avatars');

do $$ begin
  if to_regnamespace('cron') is null then return; end if;
  perform cron.schedule('tidy the log', '30 20 * * *', $c$
    delete from cron.job_run_details where end_time < now() - interval '7 days';
    delete from private.saved_requests where saved_at < now() - interval '1 day'
  $c$);
end $$;
