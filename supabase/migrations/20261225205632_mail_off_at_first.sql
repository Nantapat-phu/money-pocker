-- Nobody gets mail they did not ask for: each kind is off until the user turns it on in Settings.
-- This is for new accounts. Whoever is here already keeps what they have.
alter table public.profiles
  alter column email_log_reminder set default false,
  alter column email_summary set default false,
  alter column email_limits set default false,
  alter column email_payments set default false,
  alter column email_loans set default false;
