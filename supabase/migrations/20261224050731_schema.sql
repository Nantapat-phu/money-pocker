-- Money Pocker: tables, rules and access rights.
-- Every table belongs to one user. Foreign keys carry user_id, because key checks skip row level security:
-- without it a user could attach their entry to somebody else's account by guessing its id.

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  occupation text not null default 'student' check (occupation in ('student', 'working', 'both')),
  photo_path text,
  language text not null default 'en' check (language in ('en', 'th')),
  ui_size text not null default 'small' check (ui_size in ('small', 'large')),
  month_start_day smallint not null default 1 check (month_start_day between 1 and 28),
  week_start_day smallint not null default 1 check (week_start_day in (0, 1)), -- 0 Sunday, 1 Monday
  saving_goal numeric(12, 2) not null default 1000 check (saving_goal >= 0),
  email_log_reminder boolean not null default true,
  log_reminder_at time not null default '20:30', -- shortcut: Thai time only, add a time zone column when users live elsewhere
  email_summary boolean not null default true,
  summary_every text not null default 'daily' check (summary_every in ('daily', 'weekly', 'monthly')),
  summary_at time not null default '21:00',
  email_language text check (email_language in ('en', 'th')), -- null follows language
  email_limits boolean not null default true,
  email_payments boolean not null default true,
  email_loans boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.paydays (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  day smallint not null check (day between 1 and 31),
  primary key (user_id, day)
);

create table public.accounts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null check (kind in ('bank', 'e_wallet', 'cash', 'credit_card')),
  bank_name text,
  last4 text check (last4 ~ '^[0-9]{4}$'),
  opening_balance numeric(12, 2) not null default 0,
  bill_day smallint check (bill_day between 1 and 31),
  is_main boolean not null default false,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  check (not is_main or (removed_at is null and kind <> 'credit_card')),
  check (bill_day is null or kind = 'credit_card')
);
create unique index accounts_one_main_idx on public.accounts (user_id) where is_main;
create unique index accounts_name_idx on public.accounts (user_id, lower(name)) where removed_at is null;

create table public.cards (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  account_id bigint not null,
  name text not null check (char_length(name) between 1 and 40),
  last4 text not null check (last4 ~ '^[0-9]{4}$'),
  colour text not null default 'black' check (colour in ('black', 'orange', 'grey', 'light')),
  created_at timestamptz not null default now(),
  foreign key (user_id, account_id) references public.accounts (user_id, id)
);
create index cards_account_idx on public.cards (user_id, account_id);

create table public.categories (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  emoji text not null,
  description text,
  kind text not null check (kind in ('income', 'expense')),
  necessity text check (necessity in ('need', 'want')),
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, id, kind),
  check ((kind = 'expense') = (necessity is not null))
);
create unique index categories_name_idx on public.categories (user_id, kind, lower(name));

create table public.quick_items (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  position smallint not null check (position between 1 and 5),
  name text not null check (char_length(name) between 1 and 80),
  category_id bigint not null,
  amount numeric(12, 2) not null check (amount > 0),
  primary key (user_id, position),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);
create index quick_items_category_idx on public.quick_items (user_id, category_id);

-- The newest row on or before a month applies to that month, so a limit is set once and old months keep theirs.
create table public.spending_limits (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  category_id bigint, -- empty = limit for all spending
  from_month date not null check (extract(day from from_month) = 1),
  amount numeric(12, 2) not null check (amount >= 0), -- 0 = no limit from this month
  unique nulls not distinct (user_id, category_id, from_month),
  foreign key (user_id, category_id) references public.categories (user_id, id) on delete cascade
);

create table public.subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  price numeric(12, 2) not null check (price > 0),
  next_due_on date not null, -- one month after the day it was really paid
  account_id bigint not null,
  category_id bigint not null,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, account_id) references public.accounts (user_id, id),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);
create index subscriptions_account_idx on public.subscriptions (user_id, account_id);
create index subscriptions_category_idx on public.subscriptions (user_id, category_id);

create table public.subscription_members (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  subscription_id bigint not null,
  person text not null check (char_length(person) between 1 and 40),
  share_amount numeric(12, 2) check (share_amount >= 0), -- empty = equal split
  unique (user_id, subscription_id, person),
  foreign key (user_id, subscription_id) references public.subscriptions (user_id, id) on delete cascade
);

create table public.installments (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  payment_amount numeric(12, 2) not null check (payment_amount > 0),
  payment_count smallint not null check (payment_count between 1 and 60),
  paid_before smallint not null default 0, -- payments made before using the site
  due_day smallint not null check (due_day between 1 and 31),
  first_month date not null check (extract(day from first_month) = 1), -- month of the first payment made on the site
  account_id bigint not null,
  category_id bigint not null,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  check (paid_before >= 0 and paid_before < payment_count),
  foreign key (user_id, account_id) references public.accounts (user_id, id),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);
create index installments_account_idx on public.installments (user_id, account_id);
create index installments_category_idx on public.installments (user_id, category_id);

create table public.bills (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  amount numeric(12, 2) not null check (amount > 0),
  due_day smallint not null check (due_day between 1 and 31),
  account_id bigint not null,
  category_id bigint not null,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, account_id) references public.accounts (user_id, id),
  foreign key (user_id, category_id) references public.categories (user_id, id)
);
create index bills_account_idx on public.bills (user_id, account_id);
create index bills_category_idx on public.bills (user_id, category_id);

-- Amounts are not here: the total and what is left both come from the entries in transactions.
create table public.loans (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  direction text not null check (direction in ('lent', 'borrowed')),
  person text not null check (char_length(person) between 1 and 40),
  reason text check (char_length(reason) <= 80),
  due_on date,
  subscription_id bigint, -- set when it is a friend's share of a subscription
  subscription_due_on date,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, subscription_id, subscription_due_on, person),
  foreign key (user_id, subscription_id) references public.subscriptions (user_id, id) on delete set null (subscription_id)
);

create table public.import_batches (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  file_name text not null check (char_length(file_name) <= 255),
  row_count integer not null check (row_count > 0),
  created_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  happened_on date not null,
  name text not null check (char_length(name) between 1 and 120),
  kind text not null check (kind in ('income', 'expense', 'transfer', 'adjustment', 'loan_out', 'loan_in')),
  amount numeric(12, 2) not null,
  account_id bigint not null,
  to_account_id bigint,
  category_id bigint,
  note text check (char_length(note) <= 500),
  to_check boolean not null default false, -- true for Quick add and imported rows until the user checks them
  import_batch_id bigint,
  subscription_id bigint,
  installment_id bigint,
  bill_id bigint,
  loan_id bigint,
  due_on date, -- the due date this payment settles
  created_at timestamptz not null default now(),

  check (amount > 0 or (kind = 'adjustment' and amount <> 0)),
  check ((kind in ('income', 'expense')) = (category_id is not null)),
  check ((kind = 'transfer') = (to_account_id is not null)),
  check (to_account_id <> account_id),
  check ((kind in ('loan_out', 'loan_in')) = (loan_id is not null)),
  check (num_nonnulls(subscription_id, installment_id, bill_id) <= 1),
  check (num_nonnulls(subscription_id, installment_id, bill_id) = 0 or (kind = 'expense' and due_on is not null)),

  foreign key (user_id, account_id) references public.accounts (user_id, id),
  foreign key (user_id, to_account_id) references public.accounts (user_id, id),
  foreign key (user_id, category_id, kind) references public.categories (user_id, id, kind), -- also keeps income out of spending categories
  foreign key (user_id, import_batch_id) references public.import_batches (user_id, id) on delete cascade, -- undo an import
  foreign key (user_id, loan_id) references public.loans (user_id, id) on delete cascade,
  foreign key (user_id, subscription_id) references public.subscriptions (user_id, id) on delete set null (subscription_id),
  foreign key (user_id, installment_id) references public.installments (user_id, id) on delete set null (installment_id),
  foreign key (user_id, bill_id) references public.bills (user_id, id) on delete set null (bill_id),

  -- pressing Pay twice cannot record the same payment twice
  unique (user_id, subscription_id, due_on),
  unique (user_id, installment_id, due_on),
  unique (user_id, bill_id, due_on)
);
create index transactions_date_idx on public.transactions (user_id, happened_on desc, id desc);
create index transactions_account_idx on public.transactions (user_id, account_id);
create index transactions_to_account_idx on public.transactions (user_id, to_account_id) where to_account_id is not null;
create index transactions_category_idx on public.transactions (user_id, category_id, happened_on);
create index transactions_batch_idx on public.transactions (user_id, import_batch_id) where import_batch_id is not null;
create index transactions_loan_idx on public.transactions (user_id, loan_id) where loan_id is not null;
create index transactions_to_check_idx on public.transactions (user_id, happened_on) where to_check;

create table public.no_spend_days (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  day date not null,
  primary key (user_id, day)
);

create table public.dismissed_suggestions (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name_key text not null check (name_key = lower(name_key)),
  primary key (user_id, name_key)
);

create table public.forecasts (
  user_id uuid not null references public.profiles on delete cascade,
  made_on date not null,
  wants_total numeric(12, 2) not null check (wants_total >= 0), -- expected by the end of the month
  method text not null check (method in ('ml', 'formula')),
  days_of_data integer not null check (days_of_data >= 0),
  primary key (user_id, made_on)
);

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  topic text not null check (topic in ('limit_near', 'limit_over', 'wants_forecast', 'payment_due', 'loan_due', 'log_reminder', 'money_summary')),
  subject text not null default '', -- which limit, bill or loan, such as category:12
  period_on date not null, -- first day of the month, or the sending day for reminders and summaries
  emailed_at timestamptz,
  dismissed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, topic, subject, period_on) -- never told twice
);

create table public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null check (kind in ('problem', 'hard_to_use', 'idea')),
  message text not null check (char_length(message) between 1 and 1000),
  page text not null check (char_length(page) <= 60),
  screen_size text check (char_length(screen_size) <= 20),
  browser text check (char_length(browser) <= 300),
  status text not null default 'new' check (status in ('new', 'read', 'fixed')),
  created_at timestamptz not null default now()
);
create index feedback_user_idx on public.feedback (user_id, created_at);

-- Balance of every account. security_invoker keeps the reader's own access rights.
create view public.account_balances with (security_invoker = true) as
select a.user_id, a.id as account_id, a.opening_balance + coalesce(sum(m.amount), 0) as balance
from public.accounts a
left join (
  select user_id, account_id, case when kind in ('expense', 'transfer', 'loan_out') then -amount else amount end as amount
  from public.transactions
  union all
  select user_id, to_account_id, amount from public.transactions where kind = 'transfer'
) m on m.user_id = a.user_id and m.account_id = a.id
group by a.id;

create view public.loan_balances with (security_invoker = true) as
select l.user_id, l.id as loan_id,
  coalesce(sum(t.amount) filter (where (t.kind = 'loan_out') = (l.direction = 'lent')), 0) as total,
  coalesce(sum(case when (t.kind = 'loan_out') = (l.direction = 'lent') then t.amount else -t.amount end), 0) as still_owed
from public.loans l
left join public.transactions t on t.user_id = l.user_id and t.loan_id = l.id
group by l.id;

create function public.limit_feedback() returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.feedback where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'feedback_daily_limit';
  end if;
  return new;
end $$;
create trigger limit_feedback before insert on public.feedback for each row execute function public.limit_feedback();

-- Access: signed-in users reach their own rows only, visitors reach nothing.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on public.paydays, public.cards, public.categories, public.quick_items, public.spending_limits,
  public.subscriptions, public.subscription_members, public.installments, public.bills, public.loans, public.transactions,
  public.no_spend_days, public.dismissed_suggestions to authenticated;
grant insert, delete on public.import_batches to authenticated;
grant insert, update on public.accounts to authenticated; -- no delete: accounts are only hidden
grant update (display_name, occupation, photo_path, language, ui_size, month_start_day, week_start_day, saving_goal,
  email_log_reminder, log_reminder_at, email_summary, summary_every, summary_at, email_language, email_limits, email_payments, email_loans)
  on public.profiles to authenticated;
grant insert (topic, subject, period_on, dismissed_at), update (dismissed_at) on public.notifications to authenticated;
grant insert (kind, message, page, screen_size, browser) on public.feedback to authenticated;
