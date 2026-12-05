-- strava is gone from the dashboard: stops its hourly sync and clears out what it stored
select cron.unschedule('sync-strava') where exists (select 1 from cron.job where jobname = 'sync-strava');
drop table if exists public.activities;
delete from public.oauth_tokens where provider = 'strava';
delete from public.sync_status where source = 'strava';
