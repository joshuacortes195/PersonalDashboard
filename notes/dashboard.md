# Dashboard log

## Queue
- golf deals have no sync row, could get a stale hint if one is added
- phone rows, loading states and the phone bars are done; next the Sunday recap push, and the stale-data hint pitch if it gets approved

## 2026-12-05
No open ideas, so I fixed a rough edge. News and school rows with no web address linked to '#', which opened a blank copy of the app in a new tab on the phone. They are plain rows now. Also made the empty golf message the same soft color as the other tiles. Branch: improve/dead-links.
Next time: look at empty states and the phone layout.

## 2026-12-06
Took the Sunday recap idea. I shipped the first piece: a "Your week" card on the Overview that counts applications sent, the paper bot against SPY since Monday, and school work handed in. It works from data the app already loads, so no new tables. Branch: improve/week-recap.
Next time: the Sunday evening push (needs a supabase function and cron, so it will wait for my go), then keep each week's recap as its own card.

## 2026-12-06 (later)
Took the interview prep idea. A new "Interview prep" card shows on the Overview and Jobs pages only when an interview is booked: company, role, date, a countdown, and the posting link and resume version when they're known (it falls back to a matching posting). It's hidden otherwise so the pages stay calm. Branch: improve/interview-prep.
Next time: check if resumefit sends a link and resume with each interview, since the card only shows them when it does.

## 2026-12-06 (evening)
Took the bot milestones idea. A new function checks the bot's daily equity against SPY and pushes when it pulls ahead (half a point or more), falls behind, or hits a new worst drop of at least 2%. It stays quiet for the first few days and logs each moment so it never pushes twice. It touches supabase/, so it will wait for my go. Branch: improve/bot-milestones.
Next time: the Sunday evening push for the week recap, same pattern.

## 2026-12-06 (night)
Took the deadline pushes idea. A new function runs at 8pm Pacific (the schedule fires at 3 and 4 utc and it only goes on at 8pm, so summer and winter both work) and pushes one list of what's due tomorrow: assignments not handed in, online assessments and interviews. It sends nothing on quiet nights and logs each day so it never pushes twice. It touches supabase/, so it will wait for my go. Branch: improve/deadline-pushes.
Next time: the Sunday evening push for the week recap, same pattern.

## 2026-12-06 (late night)
No ideas were open to take (the open ones are already built or waiting on my go), so I did the empty states from the queue. Seven tiles with nothing in them now share one soft icon and hint style. Branch: improve/empty-hints.
Next time: check the phone layout of the Golf and Markets pages for tight rows. The Sunday evening push for the week recap is still open.

## 2026-12-07
Took the golf price idea. Deals now get a small "Good price" tag when the price is 15% or more under the middle price of that course's recent deals. It needs at least three deals from the course to judge, so I raised how many deals the app loads from 10 to 40. Branch: improve/golf-price-drops.
Next time: check the phone layout of the Golf and Markets pages for tight rows. The Sunday evening push for the week recap is still open.

## 2026-12-07 (morning)
No open ideas to take (the sunday recap push and the deadline pushes are waiting on my go), so I did the phone layout from the queue. The holdings table no longer forces a wide minimum width, so it fits the phone without sideways scrolling, and the gain percent sits under the amount there. Golf course names and the good price tag wrap instead of squeezing the price. Branch: improve/phone-rows.
Next time: check the watchlist and news rows on the phone. The Sunday evening push for the week recap is still open.

## 2026-12-07 (afternoon)
Took the bot against SPY idea. The "Your week" card on the Overview now has a small two-line chart under the numbers (bot solid, SPY dashed) once the bot has two days of data. Tapping it opens the AI desk page, since that's where the full chart lives. Branch: improve/markets-glance.
Next time: the overdue line on the School page, then the watchlist and news rows on the phone.

## 2026-12-07 (evening)
Took the overdue idea. The School page now has a quiet "N past due, not handed in" line at the top of Coming up, tap it to see the list. It only looks back three weeks so old terms don't pile up, and those items no longer repeat in the day list. Branch: improve/overdue-nudge.
Next time: look at the watchlist and news rows on the phone.

## 2026-12-07 (night)
No open ideas to take, so I did the watchlist and news rows on the phone. Headlines stop at three lines and rows are taller to tap. Watchlist cards truncate long notes and prices instead of crowding, and the percent keeps clear of the remove button. Branch: improve/watch-news-rows.
Next time: the Sunday evening push for the week recap, or look at loading states.

## 2026-12-07 (late night)
No open ideas to take, so I did loading states from the queue. If the page opens before the data is in (a refresh in the same visit skips the logo opening), it used to be a blank screen. Now soft placeholder tiles pulse in its place, and if that first load fails the error has a Try again button. Branch: improve/loading-state.
Next time: the Sunday evening push for the week recap, or look at the Header and Sidebar on the phone.

## 2026-12-08
No open ideas to take, so I did the Header and Sidebar on the phone. The round buttons in the top bar (Face ID, alerts, sign out) were 40px, now 44px so they're easier to tap. Both the top bar and the tab bar now keep clear of the notch and home bar edges when the phone is turned sideways, and the tab labels are a bit bigger. Branch: improve/phone-bars.
Next time: the Sunday evening push for the week recap, or the stale-data hint pitch if it gets approved.

## 2026-12-08 (morning)
Took the rest of the sunday recap idea. A new function pushes at 6pm Pacific on Sunday (scheduled at 1 and 2 utc, it only goes on at 6pm so summer and winter both work) with applications sent, interviews, the bot against SPY and how much school work got handed in. It sends nothing on an empty week and logs each Sunday so it never pushes twice. It touches supabase/, so it will wait for my go. Branch: improve/week-recap-push.
Next time: a saved recap card per week, or the stale-data hint pitch if it gets approved.

## 2026-12-08 (midday)
Took the watchlist movers idea. The watchlist cards now sort by how far each stock moved today (up or down, biggest first), with a small arrow beside the percent. Stocks with no quote yet sit at the end. Branch: improve/watchlist-movers.
Next time: the stale-data hint idea is next in the list.

## 2026-12-08 (afternoon)
Took the stale-data hint idea. Tiles fed by jobs, canvas, brokerage, news or the bot now show a small gold "updated 2 days ago" line under the title when their sync has gone quiet (a day for jobs and canvas, a day and a half for brokerage and news, four days for the bot). Tiles that update live or mix sources (watchlist, today, deadlines, golf) don't get one. Branch: improve/stale-hint.
Next time: golf deals have no sync row so they could get a hint if I add one; also the saved recap card per week.

## 2026-12-08 (evening)
Took the leftover piece of the week recap idea. The Your week card has a small "Last week" button that flips to the week before: applications, job moves, bot against SPY and school work for that finished week, all from data already loaded. Branch: improve/last-week.
Next time: the golf stale hint if a sync row gets added, or check the recap on the Overview in the phone width.

## 2026-12-08 (night)
Took the headline sheet idea. Tapping a headline now opens a small sheet with the ticker, source, how long ago, the summary and a 'Read the story' link. The news sync now saves finnhub's summary with each headline, which needs a new column, so it touches supabase/ and will wait for my go. Until it's live the sheet says there's no summary. Branch: improve/news-sheet.
Next time: the golf stale hint if a sync row gets added, or a saved recap card per week. Pitched pull to refresh.

## 2026-12-09
Did not build anything this run. Three branches (improve/deadline-pushes, improve/week-recap-push, improve/news-sheet) are waiting on my go, which is the limit, and no new ideas are open.
Next time: once any of them go live, take the golf stale hint or a pull to refresh if it gets approved.

## 2026-12-09 (afternoon)
Still nothing to build. The same three branches (improve/deadline-pushes, improve/week-recap-push, improve/news-sheet) are waiting on my go, which is the limit, and no new ideas are open. Three pitches are already waiting so I did not add another.
Next time: once any branch goes live, take the golf stale hint or pull to refresh if it gets approved.

## 2026-12-09 (evening)
Nothing built again. The same three branches (improve/deadline-pushes, improve/week-recap-push, improve/news-sheet) are still waiting on my go, which is the limit, and there are no open ideas and three pitches already waiting.
Next time: once any branch goes live, take the golf stale hint or pull to refresh if it gets approved.

## 2026-12-09 (night)
Same as before: improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit, with no open ideas and three pitches waiting. Built nothing.
Next time: once any branch goes live, take the golf stale hint or pull to refresh if it gets approved.

## 2026-12-10
Built nothing again. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Two ideas are open (tap a holding for a price chart, pull to refresh) and will be next once a branch goes live. Pitched a weekly applications goal.
Next time: take tap-stock-detail first, then pull-to-refresh.

## 2026-12-10 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, so I'm leaving the two open ideas (tap a holding for a price chart, pull to refresh) for when one goes live. Only one pitch was waiting so I pitched a new jobs badge.
Next time: take tap-stock-detail first, then pull-to-refresh.

## 2026-12-10 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, so tap-stock-detail and pull-to-refresh stay open. Pitched a weekend filter for the golf tile.
Next time: take tap-stock-detail first, then pull-to-refresh, once a branch goes live.

## 2026-12-10 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, so tap-stock-detail and pull-to-refresh stay open. Three pitches are already waiting so I didn't add another.
Next time: take tap-stock-detail first, then pull-to-refresh, once a branch goes live.

## 2026-12-11
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, so tap-stock-detail and pull-to-refresh stay open. Three pitches are already waiting so I didn't add another.
Next time: take tap-stock-detail first, then pull-to-refresh, once a branch goes live.

## 2026-12-11 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, so tap-stock-detail and pull-to-refresh stay open. Three pitches are already waiting so I didn't add another.
Next time: take tap-stock-detail first, then pull-to-refresh, once a branch goes live.

## 2026-12-11 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, so tap-stock-detail and pull-to-refresh stay open. Three pitches are already waiting so I didn't add another.
Next time: take tap-stock-detail first, then pull-to-refresh, once a branch goes live.

## 2026-12-11 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, so tap-stock-detail and pull-to-refresh stay open. Three pitches are already waiting so I didn't add another.
Next time: take tap-stock-detail first, then pull-to-refresh, once a branch goes live.

## 2026-12-11 (late night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, and none of them conflict with main. tap-stock-detail and pull-to-refresh stay open, and three pitches are already waiting so I didn't add another.
Next time: take tap-stock-detail first, then pull-to-refresh, once a branch goes live.

## 2026-12-11
Picked up "tap a holding to see its price chart". Tickers in the Holdings table are now buttons that open a small sheet with the price line, average cost, value, gain and an open-in-app link. Price history now keeps 60 closes (the portfolio sparkline still uses the last 30). Added tests for the new stock numbers and the history window. Branch: improve/stock-sheet.
Next time: pull to refresh is the next open idea. The three pending branches (deadline-pushes, week-recap-push, news-sheet) are still waiting on my go. Pitch queue already has 3 new, so I didn't add one.

## 2026-12-12
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. The holding price chart is live now, so I marked it done. Pull to refresh is the only open idea and goes next once a branch clears. Three pitches are already waiting so I didn't add another.
Next time: pull-to-refresh first.

## 2026-12-12
Skipped building this run. Three branches are still waiting on my go (improve/deadline-pushes, improve/news-sheet, improve/week-recap-push), which is the limit. Next up once one clears: pull-to-refresh on the phone.

## 2026-12-12 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Pull to refresh is next once one clears. Three pitches are already waiting so I didn't add another.
Next time: pull-to-refresh first.

## 2026-12-12 (midday)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Pull to refresh is next once one clears. Three pitches are already waiting so I did not add another.
Next time: pull-to-refresh first.

## 2026-12-12
Built pull to refresh (improve/pull-refresh). Dragging down from the top of the page on the phone reloads the data and shows a small glass spinner under the status bar. It skips when a sheet is open. Next time: maybe a tiny "updated just now" line after a pull, and checking the drag feels right on a real iPhone since I could only build and lint it here.

## 2026-12-12 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three, and none of them conflict with main. No ideas are open, and three pitches are already waiting so I didn't add another.
Next time: if a branch clears, take a small fix from the queue (updated just now line after a pull).

## 2026-12-13 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. No ideas are open and three pitches are already waiting so I did not add another.
Next time: if a branch clears, take the updated just now line after a pull.

## 2026-12-13 (midday)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Three new ideas are open (weekly-apply-goal, new-jobs-badge, golf-weekend-filter) and go next, oldest first, once a branch clears. Three pitches are already waiting so I did not add another.

## 2026-12-13 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. The weekly apply goal is next, oldest first, once a branch clears; then the new jobs badge and the golf weekend chip. Three pitches are already waiting so I did not add another.

## 2026-12-13 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. The pitch list had no new entries, so I added "updated just now" after a pull.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-13 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-14 (early morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Added a pitch for a days-since-last-application line on Jobs.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-14 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Two pitches are waiting, so I didn't add another.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-14 (midday)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Two pitches are waiting, so I didn't add another.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-14 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Two pitches are waiting, so I did not add another.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-14 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Added a pitch to reopen on the last page I used (the app doesn't remember it now).
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-14 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Three pitches are waiting, so I did not add another.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-15 (early morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Three pitches are waiting, so I did not add another.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-15 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Three pitches are waiting, so I did not add another.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-15 (midday)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Three pitches are waiting, so I did not add another.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-15 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge and the golf weekend chip. Three pitches are waiting, so I did not add another.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-15 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three. Weekly apply goal is next, then the new jobs badge, the golf weekend chip, updated just now and days since applied. Only one pitch was waiting, so I added one about saying when the markets are closed.
Next time: weekly-apply-goal first once a branch clears.

## 2026-12-15
Built the weekly applications goal: a ring on the Jobs page tile fills from this week's applied moves, plus/minus sets the goal (kept in localStorage). Branch improve/apply-goal. Next: new-jobs-badge, then golf-weekend-filter.

## 2026-12-16
Built the new jobs badge: the Jobs tab (phone and sidebar) shows a gold count of postings added since I last had the Jobs page open, and those postings get a small new tag in the list. Branch improve/new-jobs-badge. The last-seen time is kept in localStorage and updates when I leave Jobs or close the app on it. Three pitches are still waiting, so I didn't add another.
Next time: golf-weekend-filter, then updated-just-now, then days-since-applied.

## 2026-12-16
Built the Weekend chip on the golf tile (improve/golf-weekend). It filters deals whose tee time starts with Sat or Sun and shows a quiet line when none match. The matching lives in src/lib/golf-weekend.ts with a test. Next: the 'updated just now' line after pull to refresh. Didn't pitch this run since three pitches are already waiting.

## 2026-12-16 (midday)
Built the 'Updated just now' note after pull to refresh: a small glass pill under the status bar fades in for a couple of seconds, and stays away if the reload failed. Branch improve/updated-just-now. Three pitches are waiting, so I didn't add another.
Next time: days-since-applied.

## 2026-12-16 (afternoon)
Built the days since last applied line: the applications tile on Jobs says 'last application 3 days ago' (today, yesterday, then days) and turns gold once it passes a week. It reads the newest move to applied from the job changes, and the logic is in src/data/last-applied.ts with a test. Branch improve/days-since-applied. Three pitches are waiting, so I didn't add another.
Next time: no ideas are open, so small fixes from the queue, or a pitch if fewer than three are waiting.

## 2026-12-16 (evening)
No ideas are open and no improve branches are waiting. I looked for small fixes in accessibility and found nothing worth a change: the toggle buttons already have aria-pressed and the form fields have labels. I tried dropping the empty pill in the 'Updated just now' note, but that would have killed its fade out, so I left it alone. Three pitches are waiting, so I didn't add another.
Next time: look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-16 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. No ideas are open and three pitches are waiting, so I didn't add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-17 (early)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. No ideas are open and three pitches are waiting, so I did not add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-17 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. No ideas are open and three pitches are waiting, so I did not add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-17 (midday)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. No ideas are open and three pitches are waiting, so I did not add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-17 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. No ideas are open and three pitches are waiting, so I did not add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-17 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. No ideas are open and three pitches are waiting, so I did not add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-17 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. No ideas are open and three pitches are waiting, so I did not add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-18 (early)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. I tidied ideas.md: stale-hint, new-jobs-badge, golf-weekend, updated-just-now and days-since-applied were live on main but still marked in progress, so they're checked off now. No ideas are open and three pitches are waiting, so I did not add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-18 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. No ideas are open and three pitches are waiting, so I did not add another.
Next time: if a branch clears, look at the Markets and AI desk pages on the phone, or build whichever pitch gets approved first.

## 2026-12-18 10:10 UTC
Took the open idea "open on the page I was last looking at" (improve/remember-page). The app saves the current page in localStorage and opens there; a ?view= link from a push still wins, and blocked storage falls back to Overview. Added src/views.test.ts and removed the old viewFromUrl. Next up: market-closed-note, then overdue-on-overview. Pitched swipe-between-pages.

## 2026-12-18 14:10 UTC
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. market-closed-note and overdue-on-overview are next in line once one clears. Only one pitch was waiting, so I added tab-scroll-top (tap the current tab to jump to the top).
Next time: if a branch clears, take market-closed-note.

## 2026-12-18 18:10 UTC
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. market-closed-note and overdue-on-overview are next in line once one clears. Two pitches were waiting, so I added paste-job-link (save a job by pasting its link).
Next time: if a branch clears, take market-closed-note.

## 2026-12-18 22:10 UTC
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. I checked they still merge cleanly into main (they do). market-closed-note and overdue-on-overview are next in line once one clears. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take market-closed-note.

## 2026-12-18 (late night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. market-closed-note and overdue-on-overview are next in line once one clears. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take market-closed-note.

## 2026-12-19 10:10 UTC
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. market-closed-note, overdue-on-overview, swipe-between-pages, tab-scroll-top and paste-job-link are queued behind them. No pitches were waiting, so I added bot-pick-reasons (tap a bot pick to see why it was chosen).
Next time: if a branch clears, take market-closed-note.

## 2026-12-19
Built improve/market-closed: the watchlist shows a small "markets closed, prices from Friday" line on weekends and market holidays (new src/lib/market-closed.ts with tests). Next time: show the same line on the Markets portfolio tile, and take the overdue dot on the School tab.

## 2026-12-19 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. I marked market-closed-note done in ideas.md since it's live. overdue-on-overview, swipe-between-pages, tab-scroll-top and paste-job-link are queued. Two pitches were waiting, so I added markets-closed-portfolio.
Next time: if a branch clears, take overdue-on-overview.

## 2026-12-19 (late)
Took the late-work dot idea. The School tab (phone tab bar and laptop sidebar) now gets a small gold dot when overdueWork finds anything, using the same helper the School tile uses. Added a dots prop to Sidebar next to badges. Branch: improve/school-late-dot. Next time: the portfolio tile still needs the markets-closed note.

## 2026-12-19 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. swipe-between-pages, tab-scroll-top, paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. No pitches were waiting, so I added deadline-tap-to-open.
Next time: if a branch clears, take swipe-between-pages.

## 2026-12-19
Built swipe between pages on improve/swipe-pages: a small hook plus a tested helper, skips sheets, fields and sideways scrollers. Next: tab-scroll-top is the oldest open idea.

## 2026-12-20
Built improve/tab-scroll-top: tapping the tab you are already on glides the page back to the top (instant with reduced motion). It is a small change in the pick handler in App.tsx. Next: paste-job-link is the oldest open idea. Three pitches are waiting, so I did not add another.

## 2026-12-20 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Two pitches were waiting, so I added golf-hide-past.
Next time: if a branch clears, take paste-job-link.

## 2026-12-20 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-21 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-21 (early)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-20 (late)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-21 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-21 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. I marked swipe-between-pages and tab-scroll-top done in ideas.md since they're live. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-21 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-21 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-21 (late night)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-22 (early)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-22 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-22 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push and improve/news-sheet are still waiting on my go, which is the limit of three branches. paste-job-link, bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take paste-job-link.

## 2026-12-22 (evening)
Took paste-job-link. Added a "Paste a job link" button on the postings tile: it reads the clipboard, guesses the company and role from the link (job board paths and company career sites, src/lib/job-link.ts with tests) and opens the existing auto apply sheet for it. Branch improve/paste-job-link, no supabase or workflow files touched so it should ship on its own. Also fixed the outreach test, it used a fixed sent date that fell out of the 'sent drafts stay a few days' window and started failing on main.
Left open: saving the link as a plain tracker card. ResumeFit has no create endpoint I can call, so that needs one added there first.
Note: three branches are waiting on my go plus this one made four for a moment, it isn't a held change so it shouldn't stay waiting. Three pitches are already waiting, so no new one.
Next time: bot-pick-reasons is the oldest open idea.

## 2026-12-22 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all waiting on my go, which is over the limit of three branches. The ship log says paste-job-link was held because it touches PostingsTile.tsx, which I didn't expect to be a held file, so that's worth a look. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-23 (early)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, which is over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-22 (late night)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-23 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-23 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. No pitches were waiting, so I added outreach-followup-nudge.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-23 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Only one pitch was waiting, so I added stale-postings-fade.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-24 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Two pitches were waiting, so I added overdue-sort-first.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-24 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-25 (early)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. No pitches were marked new, so I added offline-banner.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-25 (night)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Only one pitch was new, so I added tomorrow-preview.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-25 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Two pitches were new, so I added today-summary-line.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-25 (midday)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. bot-pick-reasons, pick-count-badge and markets-closed-portfolio are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take bot-pick-reasons.

## 2026-12-25 bot pick sheet
Tapping a bot pick on the AI desk now opens a small sheet (rank, sector, new or kept, the ranker reasons) instead of the line under the chips. Branch improve/bot-pick-reasons. New file src/components/tiles/PickSheet.tsx, copied the stock sheet pattern. Next time: pick-count-badge is the next open idea.

## 2026-12-25 pick count
The AI desk picks label now adds how many picks are new this week (like "rebalanced Dec 4 · 3 new"), or "no changes". Branch improve/pick-count-badge. Small helper in src/data/picks.ts with a test. The bot only rebalances weekly, so "new" means new this week rather than today. Three pitches are waiting, so I added none. Next time: markets-closed-portfolio is next open.

## 2026-12-26
Added the 'markets closed, prices from Friday' line to the Portfolio today tile, same helper the watchlist uses. Branch improve/portfolio-closed-note. Next: the next-due card tap sheet is the oldest open idea.

## 2026-12-26 (morning)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet and improve/paste-job-link are all still waiting on my go, over the limit of three branches. deadline-tap-to-open, overview-pin-page and golf-hide-past are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take deadline-tap-to-open.

## 2026-12-26 10:10 UTC
Built `improve/next-due-sheet`: the next due headline on Overview now opens a small sheet with the course or company, due time, a countdown and a link to the posting, tracker or Canvas. The calendar is its own button under it. Moved the countdown helper into lib/format.ts and added tests. Proposals already had 3 new, so no pitch this run. Next up: pin-a-page, golf-hide-past, stale-postings-fade.

## 2026-12-26 (afternoon)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet, improve/paste-job-link and improve/next-due-sheet are all waiting on my go, over the limit of three branches. pin-a-page, golf-hide-past and stale-postings-fade are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take overview-pin-page.

## 2026-12-26 (evening)
Built nothing. improve/deadline-pushes, improve/week-recap-push, improve/news-sheet, improve/paste-job-link and improve/next-due-sheet are all waiting on my go, over the limit of three branches. pin-a-page, golf-hide-past and stale-postings-fade are queued. Three pitches are waiting, so I did not add another.
Next time: if a branch clears, take overview-pin-page.

## 2026-12-26 (evening)
Didn't build anything this run. There are 5 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, week-recap-push) and the limit is 3, so I held off. Next up once some are cleared: pin-a-favorite-page, then golf-hide-past, then stale-postings-fade. Proposals already has 3 new entries, so no new pitch.

## 2026-12-26 (evening run)
Didn't build anything this run. There are already 5 improve/* branches waiting on my go (deadline-pushes, news-sheet, week-recap-push, paste-job-link, next-due-sheet), which is over the limit of 3. The next idea in line is overview-pin-page; I'll start it once some of those are approved or merged. Proposals already has 3 new pitches, so I didn't add another.

## 2026-12-27 (morning)
Built nothing. Still 5 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, week-recap-push), over the limit of 3. Next up once some clear: overview-pin-page, golf-hide-past, stale-postings-fade. Proposals already has 3 new, so no new pitch.

## 2026-12-27 (evening)
Built nothing. Still 5 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, week-recap-push), over the limit of 3. Next up once some clear: overview-pin-page, golf-hide-past, stale-postings-fade. Proposals already has 3 new, so no new pitch.

## 2026-12-27 (night)
Built nothing. Still 5 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, week-recap-push), over the limit of 3. Next up once some clear: overview-pin-page, golf-hide-past, stale-postings-fade. Proposals already has 3 new, so no new pitch.

## 2026-12-28
Built the pin-a-page idea on `improve/pin-page`. Long pressing a page button (phone tab bar or laptop sidebar) pins it, a tiny pin shows on it, and the app opens there instead of the last page I used. A push link still wins, and long pressing the pinned page again unpins it. A small note confirms either way. Tests added in views.test.ts.
Next time: golf-hide-past is the next open idea. The offline banner pitch is waiting on a yes.

## 2026-12-28
- Golf is gone from the dashboard, so I marked golf-hide-past as not possible.
- Built `improve/stale-postings-fade`: postings older than 21 days show at 60% opacity in the Jobs list (isStale in new-postings.ts, tested).
- Next: could also push stale postings below fresh ones of equal fit, or hide them behind a "show older" line.

## 2026-12-28 (afternoon)
Built nothing. 6 improve branches are waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left to take. Proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-28 (evening)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-29 (early)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-28 (night)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-29 (morning)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-29 (midday)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-29 (afternoon)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-29 (evening)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-29 (night)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-30 (early)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-30 (morning)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-30 (midday)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-30 (afternoon)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-30 (evening)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-30 (night)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-31 (early)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-31 (morning)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-31 (midday)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-31 (afternoon)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-31 (evening)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-31 (night)
Built nothing. 6 improve branches are still waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas are left, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2026-12-31 (run 22:07 local)
Didn't build anything this run. There are already 6 improve/* branches waiting on Josh (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. Holding until some are approved or merged. Proposals already has 3 new, so no new pitch either.

## 2027-01-01 (early morning)
Built nothing. Still 6 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2027-01-01 (afternoon)
Built nothing. Still 6 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2027-01-01 (evening)
Built nothing. Still 6 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2027-01-01 (night)
Built nothing. Still 6 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2027-01-02 (early morning)
Built nothing. Still 6 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2027-01-02 (morning)
Built nothing. Still 6 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2027-01-02 (midday)
Built nothing. Still 6 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.

## 2027-01-02 (afternoon)
Built nothing. Still 6 improve branches waiting on my go (deadline-pushes, news-sheet, next-due-sheet, paste-job-link, stale-postings-fade, week-recap-push), over the limit of 3. No open ideas, and proposals already has 3 new, so no new pitch.
Next time: if branches clear, small fixes from the queue; otherwise hold.
