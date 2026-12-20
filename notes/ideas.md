# Ideas from Josh

These come first, before anything else. Take the oldest open one.

How to mark them:
- `- [ ]` open
- `- [~]` being worked on, add the branch name, like `(improve/due-countdown)`
- `- [x]` shipped, add the date
- `- [?]` stuck or needs Josh, add one line on why

Big ideas can ship in pieces: ship the first useful piece, then leave the rest open with a note.

## Open
- [~] A Sunday night recap of my week: Every Sunday evening a push and a card that sum up the week: applications sent and stage moves, what the paper bot made against SPY, and what got done for school. (team pitch `sunday-recap`, approved 2026-12-05) (improve/week-recap) first piece done 2026-12-06: the Overview card is in. The Sunday evening push is built (improve/week-recap-push, waiting on my go). A button on the Your week card now flips to last week (improve/last-week, 2026-12-08). Still open: truly saved recaps older than that.
- [x] An interview prep card when an interview gets booked: When a job moves to the interview stage, a card shows the company, role, date and countdown, with links to the posting and my resume version for it. (team pitch `interview-prep`, approved 2026-12-05) shipped 2026-12-06 (improve/interview-prep)
- [~] Pushes when the paper bot hits a milestone: A push when the bot pulls ahead of or falls behind SPY, or hits a new worst drop, so I hear about the big moments without checking. (team pitch `bot-milestones`, approved 2026-12-05) (improve/bot-milestones)
- [~] A heads-up the evening before something is due: At 8pm the night before an assignment, OA or interview, a push lists what's due tomorrow. (team pitch `deadline-pushes`, approved 2026-12-06) (improve/deadline-pushes) shipping pending my go
- [x] Flag golf deals that beat the usual price: Tee time deals get a small tag when the price is well under what that course usually costs, so the good ones stand out. (team pitch `golf-price-drops`, approved 2026-12-06) (improve/golf-price-drops) shipped 2026-12-06
- [x] Show the bot against SPY as a tiny line on Overview: A small sparkline on the week card shows the bot and SPY since it started, tap to see the full chart on Markets. (team pitch `markets-glance`, approved 2026-12-07) (improve/markets-glance) shipped 2026-12-07; the full chart is on the AI desk page, so the tap goes there
- [x] Show what slipped past its due date: A small quiet line on the School page lists anything overdue and not handed in, so it doesn't vanish once the date passes. (team pitch `overdue-nudge`, approved 2026-12-07) (improve/overdue-nudge) shipped 2026-12-07
- [x] Show the biggest mover in my watchlist first: The watchlist sorts so the stock that moved most today sits at the top, with a small arrow for up or down. (team pitch `watchlist-movers`, approved 2026-12-08) (improve/watchlist-movers) shipped 2026-12-08
- [x] A quiet hint when a tile's data is out of date: If a source like canvas, jobs or quotes hasn't updated in a day, its tile shows a small 'updated 2 days ago' line. (team pitch `stale-data-hint`, approved 2026-12-08) (improve/stale-hint) shipping 2026-12-08 (live on main, marked 2026-12-18)
- [~] Tap a headline to see its summary first: Headlines open a small sheet with the source, time and a short summary, with the link one tap further. (team pitch `news-tap-to-expand`, approved 2026-12-08) (improve/news-sheet) built 2026-12-08, shipping pending my go (adds a summary column to the news table)
- [x] Tap a holding to see its price chart: Tapping a holding opens a small sheet with its 60 day price line, your cost and gain. (team pitch `tap-stock-detail`, approved 2026-12-10) (improve/stock-sheet) shipped 2026-12-11
- [x] Pull down to refresh on the phone: Dragging the page down a little reloads the data, with a small spinner, like other iPhone apps do. (team pitch `pull-to-refresh`, approved 2026-12-10) (improve/pull-refresh) shipped 2026-12-12
- [x] A weekly goal for applications sent: Set a number of applications for the week and the Jobs page shows a small ring that fills as you send them, resetting each Monday. (team pitch `weekly-apply-goal`, approved 2026-12-13) (improve/apply-goal) built 2026-12-15
- [x] A badge on Jobs for listings that are new since I last looked: The Jobs tab shows a small dot with a count of postings added since the last time I opened that page, and the new ones get a tiny 'new' tag. (team pitch `new-jobs-badge`, approved 2026-12-13) (improve/new-jobs-badge) built 2026-12-16 (live on main, marked 2026-12-18)
- [x] Show just this weekend's tee times in one tap: A small Weekend chip on the golf tile narrows the deals to Saturday and Sunday, and tapping it again shows everything. (team pitch `golf-weekend-filter`, approved 2026-12-13) (improve/golf-weekend) built 2026-12-16 (live on main, marked 2026-12-18)
- [x] Show 'updated just now' after pulling to refresh: After a pull down to refresh, a small line under the status bar says the data was updated just now, then fades away. (team pitch `updated-just-now`, approved 2026-12-15) (improve/updated-just-now) built 2026-12-16 (live on main, marked 2026-12-18)
- [x] Show how many days since I last applied: A small line on the Jobs page says 'last application 3 days ago', and turns a bit warmer once it passes a week. (team pitch `days-since-applied`, approved 2026-12-15) (improve/days-since-applied) built 2026-12-16 (live on main, marked 2026-12-18)
- [x] Open on the page I was last looking at: The app reopens on the page you used last, like Jobs or Markets, instead of always starting on Overview. A link from a push still opens its own page. (team pitch `remember-last-page`, approved 2026-12-18) (improve/remember-page) built 2026-12-18 shipped 2026-12-18
- [x] Say when the markets are closed: On weekends and holidays the Markets page and watchlist show a small 'markets closed, prices from Friday' line instead of looking stale. (team pitch `market-closed-note`, approved 2026-12-18) (improve/market-closed) built 2026-12-19, shipped 2026-12-19 (watchlist done, portfolio tile left)
- [x] Show a late-work dot on the School tab: A small dot on the School tab appears when something is overdue and not handed in, so I see it without opening the page. (team pitch `overdue-on-overview`, approved 2026-12-18) (improve/school-late-dot) built 2026-12-19, shipped 2026-12-19
- [~] Swipe sideways to change pages on the phone: On the phone, swiping left or right moves to the next or previous page in the tab bar order, with the same fade as tapping a tab. (team pitch `swipe-between-pages`, approved 2026-12-19) (improve/swipe-pages)
- [ ] Tap the current tab to jump back to the top: Tapping the tab you're already on scrolls the page smoothly back to the top, like most iPhone apps do. (team pitch `tab-scroll-top`, approved 2026-12-19)
- [ ] Save a job by pasting its link: A small paste button on the Jobs page takes a posting link from the clipboard and adds it as a saved application with the company and role filled in where it can. (team pitch `paste-job-link`, approved 2026-12-19)
- [ ] Tap a bot pick to see why it was chosen: Each pick on the AI desk opens a small sheet with its rank, sector and the reasons the ranker gave, instead of one cramped line. (team pitch `bot-pick-reasons`, approved 2026-12-20)
- [ ] Show how many picks the bot made today: The AI desk tile gets a small count of today's picks next to its label, so you know if there is anything new before opening it. (team pitch `pick-count-badge`, approved 2026-12-20)
- [ ] Show the closed-market note on the portfolio tile too: The Markets portfolio tile shows the same small 'markets closed, prices from Friday' line the watchlist has, so every price on the page says when it's old. (team pitch `markets-closed-portfolio`, approved 2026-12-20)
