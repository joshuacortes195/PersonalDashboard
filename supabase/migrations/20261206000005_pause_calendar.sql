-- apple calendar isn't connected yet, so its 15 minute sync just fails. this pauses it until i set it up
-- (turn it back on with the cron.schedule line from 20261204000002_cron.sql)
do $$
begin
  if exists (select 1 from cron.job where jobname = 'sync-calendar') then
    perform cron.unschedule('sync-calendar');
  end if;
end $$;

-- clears its failed status so the sync dot stops flagging it
delete from public.sync_status where source = 'calendar';
