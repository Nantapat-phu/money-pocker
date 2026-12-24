-- Adds the 'check' step to apply_changes: nothing is saved when an account's balance is not what it was.
create or replace function public.apply_changes(changes jsonb) returns jsonb language plpgsql security invoker set search_path = '' as $$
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
