-- What the scheduled mail needs from the database. Only the server may call these, never a user.

-- The scheduler proves with this that it is the one calling. It is made here, so it is in no file and no setting.
create table private.job_secret (only_one boolean primary key default true check (only_one), secret text not null);
insert into private.job_secret (secret) values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

create function public.is_job(given text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select from private.job_secret where secret = given)
$$;

-- Who could get mail, without any of their money. "since" is the first day that still matters for tonight.
create function public.mail_people(since date) returns jsonb language sql stable security definer set search_path = '' as $$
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
  where u.email is not null
$$;

-- The same snapshot the user sees. It is read with the rights of that user, so row level security picks the rows.
create function public.ledger_of(owner uuid) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  caller text := current_user;
  claims text := coalesce(current_setting('request.jwt.claims', true), '');
  ledger jsonb;
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', owner, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
  ledger := public.load_ledger();
  perform set_config('role', caller, true);
  perform set_config('request.jwt.claims', claims, true);
  return ledger;
end $$;

-- Marks what goes out now, and answers with the ids that nobody sent or dismissed before.
create function public.claim_mail(owner uuid, alerts jsonb, sent_at timestamptz) returns bigint[] language plpgsql security invoker set search_path = '' as $$
declare
  ids bigint[];
begin
  insert into public.notifications (user_id, topic, subject, period_on)
    select owner, topic, subject, period_on from jsonb_to_recordset(alerts) as a (topic text, subject text, period_on date)
    on conflict do nothing;
  with claimed as (
    update public.notifications n set emailed_at = sent_at
    from jsonb_to_recordset(alerts) as a (topic text, subject text, period_on date)
    where n.user_id = owner and n.topic = a.topic and n.subject = a.subject and n.period_on = a.period_on
      and n.emailed_at is null and n.dismissed_at is null
    returning n.id)
  select coalesce(array_agg(id), '{}') into ids from claimed;
  return ids;
end $$;

-- The mail did not go out after all.
create function public.release_mail(ids bigint[]) returns void language sql security invoker set search_path = '' as $$
  update public.notifications set emailed_at = null where id = any (ids)
$$;

revoke execute on function public.is_job(text), public.mail_people(date), public.ledger_of(uuid), public.claim_mail(uuid, jsonb, timestamptz), public.release_mail(bigint[])
  from public, anon, authenticated;
grant execute on function public.is_job(text), public.mail_people(date), public.ledger_of(uuid), public.claim_mail(uuid, jsonb, timestamptz), public.release_mail(bigint[])
  to service_role;
