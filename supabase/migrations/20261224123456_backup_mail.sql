-- A copy of all entries by mail, every so many months. 0 is never, and that is how it starts: the user has to ask for it.
alter table public.profiles add column backup_every smallint not null default 0 check (backup_every in (0, 1, 3, 6));
grant update (backup_every) on public.profiles to authenticated;

alter table public.notifications drop constraint notifications_topic_check;
alter table public.notifications add constraint notifications_topic_check
  check (topic in ('limit_near', 'limit_over', 'wants_forecast', 'payment_due', 'loan_due', 'log_reminder', 'money_summary', 'backup'));
