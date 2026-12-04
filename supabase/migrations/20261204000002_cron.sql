-- runs every sync on a schedule. each job calls an edge function with the cron secret,
-- and the project url and secret live in the vault (see SETUP.md for the two inserts)

create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists private;

-- calls one edge function, the body tells it what to do when it does more than one thing
create or replace function private.call_function(fn text, body jsonb default '{}'::jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/' || fn,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := body,
    timeout_milliseconds := 60000
  );
$$;

-- all times are utc. pacific is utc minus 8 in winter, minus 7 in summer

-- job hunt from resumefit, every 20 minutes
select cron.schedule('sync-jobs', '*/20 * * * *', $$ select private.call_function('sync-jobs') $$);

-- calendar every 15 minutes, canvas and strava every hour
select cron.schedule('sync-calendar', '*/15 * * * *', $$ select private.call_function('sync-calendar') $$);
select cron.schedule('sync-canvas', '5 * * * *', $$ select private.call_function('sync-canvas') $$);
select cron.schedule('sync-strava', '10 * * * *', $$ select private.call_function('sync-strava') $$);

-- quotes every 5 minutes while the market is open, news every half hour, closes once after the bell
select cron.schedule('sync-quotes', '*/5 13-21 * * 1-5', $$ select private.call_function('sync-markets', '{"task":"quotes"}') $$);
select cron.schedule('sync-news', '15,45 12-22 * * 1-5', $$ select private.call_function('sync-markets', '{"task":"news"}') $$);
select cron.schedule('sync-history', '30 22 * * 1-5', $$ select private.call_function('sync-markets', '{"task":"history"}') $$);

-- strong new postings go out as one push, morning and evening pacific
select cron.schedule('posting-digest', '0 16,1 * * *', $$ select private.call_function('send-digest') $$);

-- clears out old rows so the free database stays small
select cron.schedule('cleanup', '0 11 * * *', $$
  delete from public.postings where first_seen < now() - interval '45 days';
  delete from public.news where published_at < now() - interval '14 days';
  delete from public.calendar_events where coalesce(ends_at, starts_at) < now() - interval '2 days';
  delete from public.golf_deals where received_at < now() - interval '10 days';
  delete from public.job_changes where changed_at < now() - interval '60 days';
$$);
