-- The site reads everything a user owns in one call and writes in one call.
-- Both run with the caller's own rights, so row level security still decides what they can touch.

-- One snapshot instead of 17 requests. It also avoids the API's 1,000-row page, which would cut a year of entries.
create function public.load_ledger() returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(t) - '{user_id,created_at}'::text[] from public.profiles t),
    'paydays', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by day), '[]') from public.paydays t),
    'accounts', (select coalesce(jsonb_agg(to_jsonb(t) - '{user_id,created_at}'::text[] order by id), '[]') from public.accounts t),
    'cards', (select coalesce(jsonb_agg(to_jsonb(t) - '{user_id,created_at}'::text[] order by id), '[]') from public.cards t),
    'categories', (select coalesce(jsonb_agg(to_jsonb(t) - '{user_id,created_at}'::text[] order by id), '[]') from public.categories t),
    'quick_items', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by position), '[]') from public.quick_items t),
    'spending_limits', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by id), '[]') from public.spending_limits t),
    'subscriptions', (select coalesce(jsonb_agg(to_jsonb(t) - '{user_id,created_at}'::text[] order by id), '[]') from public.subscriptions t),
    'subscription_members', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by id), '[]') from public.subscription_members t),
    'installments', (select coalesce(jsonb_agg(to_jsonb(t) - '{user_id,created_at}'::text[] order by id), '[]') from public.installments t),
    'bills', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by id), '[]') from public.bills t),
    'loans', (select coalesce(jsonb_agg(to_jsonb(t) - '{user_id,created_at}'::text[] order by id), '[]') from public.loans t),
    'import_batches', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by id), '[]') from public.import_batches t),
    'transactions', (select coalesce(jsonb_agg(to_jsonb(t) - '{user_id,created_at}'::text[] order by happened_on, id), '[]') from public.transactions t),
    'no_spend_days', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by day), '[]') from public.no_spend_days t),
    'dismissed_suggestions', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by name_key), '[]') from public.dismissed_suggestions t),
    'forecasts', (select coalesce(jsonb_agg(to_jsonb(t) - 'user_id' order by made_on), '[]') from (select * from public.forecasts order by made_on desc limit 1) t),
    'notifications', (select coalesce(jsonb_agg(to_jsonb(t) - '{user_id,created_at}'::text[] order by id), '[]') from public.notifications t where period_on > current_date - 70)
  )
$$;

-- Saves a list of changes together or not at all.
--   {"op": "insert", "table": "loans", "rows": [{...}], "ref": "a"}       "ref" names the new id
--   {"op": "insert", "table": "transactions", "rows": [{...}], "refs": {"loan_id": "a"}}
--   {"op": "update", "table": "accounts", "match": {"id": 3, "name": "Cash"}, "set": {...}, "count": 1}
--   {"op": "delete", "table": "loans", "match": {"id": 3}, "count": 1}
-- "match" holds what the row looked like when the change was worked out. If fewer rows still look like that,
-- somebody else changed them first and nothing is saved.
create function public.apply_changes(changes jsonb) returns jsonb language plpgsql security invoker set search_path = '' as $$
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

    else raise exception 'unknown_change';
    end if;

    if change ? 'count' and jsonb_array_length(result) <> (change ->> 'count')::int then raise exception 'changed_elsewhere'; end if;
    results := results || jsonb_build_array(result);
  end loop;

  if exists (select from public.loan_balances where still_owed < 0) then raise exception 'over_repaid'; end if;
  return results;
end $$;

revoke execute on function public.load_ledger(), public.apply_changes(jsonb) from public, anon;
grant execute on function public.load_ledger(), public.apply_changes(jsonb) to authenticated;
revoke execute on function public.limit_feedback() from public, anon, authenticated;
