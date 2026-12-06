-- 8pm pacific is 3 or 4 utc depending on the season, so it runs at both and the function only goes on at 8pm
select cron.schedule('deadline-pushes', '0 3,4 * * *', $$ select private.call_function('deadline-pushes') $$);
