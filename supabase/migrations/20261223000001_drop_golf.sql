-- golf is gone from the dashboard: the nightly cleanup stops touching it, then the table goes
select cron.schedule('cleanup', '0 11 * * *', $$
  delete from public.postings where first_seen < now() - interval '45 days';
  delete from public.news where published_at < now() - interval '14 days';
  delete from public.calendar_events where coalesce(ends_at, starts_at) < now() - interval '2 days';
  delete from public.job_changes where changed_at < now() - interval '60 days';
$$);
drop table if exists public.golf_deals;
