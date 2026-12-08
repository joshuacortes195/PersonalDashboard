-- sunday 6pm pacific is monday 1 or 2 utc depending on the season, so it runs at both and the function only goes on at 6pm
select cron.schedule('week-recap-push', '0 1,2 * * 1', $$ select private.call_function('week-recap-push') $$);
