-- an hour after the bot's nightly run (about 2:15 utc, tuesday to saturday), checks for milestones to push
select cron.schedule('bot-milestones', '30 3 * * 2-6', $$ select private.call_function('bot-milestones') $$);
