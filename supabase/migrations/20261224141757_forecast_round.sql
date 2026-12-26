-- The nightly forecast of the wants. Only the server may call these functions, never a user.

-- The answer is about the days still to come. What is spent already is known, and a user can still correct it.
alter table public.forecasts rename column wants_total to wants_to_come;

-- Who has enough days of entries for the model and no answer of this day yet. The number is ENOUGH_DAYS in the code.
create function public.forecast_waiting(today date) returns setof uuid language sql stable security definer set search_path = '' as $$
  select p.user_id from public.profiles p
  where exists (select from public.transactions t where t.user_id = p.user_id and t.happened_on <= today - 60)
    and not exists (select from public.forecasts f where f.user_id = p.user_id and f.made_on = today)
  order by p.created_at
$$;

create function public.save_forecast(owner uuid, forecast jsonb) returns void language sql security invoker set search_path = '' as $$
  insert into public.forecasts (user_id, made_on, wants_to_come, method, days_of_data)
  select owner, made_on, wants_to_come, method, days_of_data from jsonb_populate_record(null::public.forecasts, forecast)
  on conflict do nothing
$$;

revoke execute on function public.forecast_waiting(date), public.save_forecast(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.forecast_waiting(date), public.save_forecast(uuid, jsonb) to service_role;
grant select, insert on public.forecasts to service_role;

-- An answer about other wants, or about a month that ends on another day, is wrong. So is one that was learned from entries or
-- plans that are gone. The daily average takes over until the next night.
create function private.forget_forecasts() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.forecasts where user_id = coalesce(new.user_id, old.user_id);
  return null;
end $$;
revoke execute on function private.forget_forecasts() from public;
create trigger forget_forecasts after update of necessity on public.categories
  for each row when (old.necessity is distinct from new.necessity) execute function private.forget_forecasts();
create trigger forget_forecasts after update of month_start_day on public.profiles
  for each row when (old.month_start_day is distinct from new.month_start_day) execute function private.forget_forecasts();

create trigger forget_forecasts_too after delete on public.categories for each row execute function private.forget_forecasts();
create trigger forget_forecasts after delete on public.subscriptions for each row execute function private.forget_forecasts();
create trigger forget_forecasts after delete on public.import_batches for each row execute function private.forget_forecasts();

-- 00:10, 00:20 and 00:30 in Thailand. The later ones only do who is still waiting.
do $$ begin
  if exists (select from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('forecast', '10,20,30 17 * * *', $c$ select private.call_job('forecast') $c$);
  end if;
end $$;
