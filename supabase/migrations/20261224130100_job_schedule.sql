-- Calls the site on time. Thailand is 7 hours ahead of the clock of the database, and has no summer time.
do $$ begin
  -- a plain PostgreSQL, such as the one of the tests, has no scheduler
  if not exists (select from pg_available_extensions where name = 'pg_cron') then return; end if;

  create extension if not exists pg_cron;
  create extension if not exists pg_net;

  create function private.call_job(job text) returns void language sql set search_path = '' as $f$
    select net.http_post(
      url := 'https://money-pocker.vercel.app/api/jobs/' || job,
      headers := jsonb_build_object('authorization', 'Bearer ' || (select secret from private.job_secret)),
      timeout_milliseconds := 120000)
  $f$;

  perform cron.schedule('evening mail', '*/5 * * * *', $c$ select private.call_job('evening') $c$);
  -- 19:00, and again until 19:50 for what did not go out the first time. A mail that went out does not go out twice.
  perform cron.schedule('daily mail', '*/10 12 * * *', $c$ select private.call_job('daily') $c$);
  perform cron.schedule('tidy the log', '30 20 * * *', $c$ delete from cron.job_run_details where end_time < now() - interval '7 days' $c$);
end $$;
