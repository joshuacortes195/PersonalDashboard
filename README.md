# josh.hq

My personal dashboard. One animated page for my job hunt, my stocks, school, my calendar and my workouts, built so I open it every morning instead of six different apps.

## What's on it

- **Jobs**: tracker counts and stage changes from my ResumeFit app, new SWE and ML internship postings with how well my resume fits, a "Needs a look" list for job emails that couldn't be sorted on their own, and phone alerts for assessments, interviews, offers and strong new postings
- **Markets**: Robinhood and Vanguard positions (read only, through SnapTrade), live quotes and headlines from Finnhub, daily history from Alpha Vantage, a watchlist I edit, dollar amounts blurred until I tap the eye
- **AI desk**: my Stock Predictor's ranker scores every S&P 500 stock each weeknight on fresh prices and relearns the night each new week's result comes in, a paper trading bot on Alpaca holds the top 20 and rebalances every Friday, and the dashboard shows its weekly profit and its account against the same money in SPY
- **School and calendar**: Canvas assignments and my iCloud calendars
- **Golf**: GolfNow Hot Deals from my email

## Stack

- React 19, TypeScript, Vite, Tailwind CSS 4, GSAP, hosted on Vercel, installable on my phone
- Supabase: Postgres with row level security locked to my account, Face ID sign in with a passkey (password and magic link as backups), Edge Functions on pg_cron schedules, realtime updates, web push
- GitHub Actions running Python for the brokerage sync, the nightly model and the paper bot
- A Google Apps Script that sends my job emails to ResumeFit and golf deals here

## Layout

| Path | What's there |
| --- | --- |
| `src/` | The dashboard |
| `src/data/build.ts` | Turns the database rows into what the tiles show |
| `supabase/migrations/` | Tables, security rules and the cron schedule |
| `supabase/functions/` | One function per sync, plus the email intake, review actions and push |
| `supabase/functions/_shared/lib/` | The parsing code, kept free of Deno so it's tested with Vitest |
| `pipeline/` | Python jobs: brokerage sync, nightly rankings, paper bot, nightly relearning and a weekly promotion check |
| `scripts/gmail/Code.gs` | The Gmail sorter |
| `.github/workflows/` | CI and the scheduled Python jobs |

## Running it

```bash
npm install
npm run dev      # sample data until .env.local has the Supabase keys
npm test
npm run build
```

Connecting the real accounts is step by step in [SETUP.md](SETUP.md).
