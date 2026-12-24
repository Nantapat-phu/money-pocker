-- A round that stops halfway must not leave mail marked as sent. A claim is a mark of its own now, and only a mail
-- that Gmail took is marked as sent.
alter table public.notifications add column claimed_at timestamptz;

create or replace function public.claim_mail(owner uuid, alerts jsonb, sent_at timestamptz) returns bigint[] language plpgsql security invoker set search_path = '' as $$
declare
  ids bigint[];
begin
  insert into public.notifications (user_id, topic, subject, period_on)
    select owner, topic, subject, period_on from jsonb_to_recordset(alerts) as a (topic text, subject text, period_on date)
    on conflict do nothing;
  with claimed as (
    update public.notifications n set claimed_at = sent_at
    from jsonb_to_recordset(alerts) as a (topic text, subject text, period_on date)
    where n.user_id = owner and n.topic = a.topic and n.subject = a.subject and n.period_on = a.period_on
      and n.emailed_at is null and n.dismissed_at is null
      -- no round runs for longer than 5 minutes, so an older claim is of one that stopped
      and (n.claimed_at is null or n.claimed_at <= sent_at - interval '9 minutes')
    returning n.id)
  select coalesce(array_agg(id), '{}') into ids from claimed;
  return ids;
end $$;

-- Gmail took the mail.
create function public.confirm_mail(ids bigint[]) returns void language sql security invoker set search_path = '' as $$
  update public.notifications set emailed_at = claimed_at where id = any (ids)
$$;

create or replace function public.release_mail(ids bigint[]) returns void language sql security invoker set search_path = '' as $$
  update public.notifications set claimed_at = null where id = any (ids) and emailed_at is null
$$;

revoke execute on function public.confirm_mail(bigint[]) from public, anon, authenticated;
grant execute on function public.confirm_mail(bigint[]) to service_role;
