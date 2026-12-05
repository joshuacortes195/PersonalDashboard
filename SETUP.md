# Setup

Everything here is free. Do the parts in order, each one makes another tile come alive. The site works on sample data until part 1 is done.

## 0. Run it on my computer

```bash
npm install
npm run dev
```

With no `.env.local` it shows sample data. `npm test` runs the tests.

## 1. Supabase

1. Make a new project at supabase.com. Pick the region closest to me (US West).
2. Install the CLI and link it:

   ```bash
   npm i -g supabase
   supabase login
   supabase link --project-ref <project ref>
   supabase db push
   ```

   That creates every table, the security rules, the scheduled jobs and the models bucket.
3. Authentication, Sign In / Providers: turn off "Allow new users to sign up".
4. Authentication, Users, Add user: joshuacortes195@gmail.com. That is the only account that can ever sign in, and `app_owner` in the database only lets that email read anything.
5. Authentication, URL Configuration: set the Site URL to the Vercel address from part 2, and add it to the redirect URLs too (plus `http://localhost:5173` for working locally).
6. SQL editor, run this once with a long random secret of my own (the scheduled jobs use it to call the functions):

   ```sql
   select vault.create_secret('https://<project ref>.supabase.co', 'project_url');
   select vault.create_secret('<long random secret>', 'cron_secret');
   ```

7. Push keys for phone alerts:

   ```bash
   npx web-push generate-vapid-keys
   ```

8. Function secrets. Start with these, the rest get added in later parts:

   ```bash
   supabase secrets set CRON_SECRET=<same secret as the vault> \
     SITE_URL=https://<my vercel address> \
     VAPID_SUBJECT=mailto:joshuacortes195@gmail.com \
     VAPID_PUBLIC_KEY=<public key> \
     VAPID_PRIVATE_KEY=<private key> \
     EMAIL_INGEST_SECRET=<another long random secret>
   supabase functions deploy
   ```

## 2. Vercel

1. The Vercel project is already made and linked to this repo: `personaldashboard`, live at https://personaldashboard-rosy.vercel.app. Every push to `main` deploys.
2. Project Settings, Environment Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Supabase, Project Settings, API) and `VITE_VAPID_PUBLIC_KEY`.
3. Redeploy, then put that address in Supabase (part 1, step 5) and in `SITE_URL`.
4. On my iPhone: open the site in Safari, Share, Add to Home Screen. Open it from the home screen and sign in once with my email and the password from Supabase (Authentication, Users).
5. Tap Face ID in the menu and scan. From then on the app locks every time it's opened fresh, and Unlock with Face ID gets me back in. Password and an email link stay as backups on the lock screen.
6. Tap the bell in the menu to turn on alerts. A test alert should show up right away.

## 3. Jobs (ResumeFit)

1. ResumeFit is live at https://resumefit-three.vercel.app with the dashboard API (`/api/dashboard/tracker`, `/postings`, `/review`, `/score`) and the email intake (`/api/email/ingest`).
2. In ResumeFit, Settings, Dashboard key, Make a key. It starts with `rfd_` and shows once.
3. `supabase secrets set RESUMEFIT_KEY=<that key>` (or Supabase, Edge Functions, Secrets). `RESUMEFIT_URL` is only needed if ResumeFit moves.
4. In ResumeFit, Settings, Email key, Make a key (`rfe_`). It goes in the Gmail script in part 4, not in Supabase.

The tracker numbers (OA included), recent moves, new postings, interview and OA countdowns, the "Needs a look" list and the OA, interview and offer alerts all come from this. `sync-jobs` asks for postings from the last week every run, since ResumeFit picks them by the date they were posted and a list can add one late, and the ids keep them from doubling up.

"Needs a look" offers one tap to file an email onto ResumeFit's best guess, or "Not a job email". When the guess is the wrong card, dismiss it and move the card in ResumeFit.

## 4. Gmail script

1. Go to script.google.com while signed in as joshuacortes195@gmail.com, New project, name it "josh.hq mail".
2. Paste in `scripts/gmail/Code.gs`.
3. Project Settings, Script properties:
   - `RESUMEFIT_INGEST_URL` = `https://resumefit-three.vercel.app/api/email/ingest`
   - `RESUMEFIT_EMAIL_TOKEN` = the `rfe_` email key from ResumeFit
   - optional, for the golf deals: `DASHBOARD_INGEST_URL` = `https://<project ref>.supabase.co/functions/v1/ingest-email` and `EMAIL_INGEST_SECRET` = the same secret as in part 1. Without them golf emails just wait
4. Run `setup` once and approve the Gmail access. It now runs every 15 minutes.
5. In GolfNow, turn on Hot Deal alerts for the courses I play. Those emails land on the Activity page.

## 5. Canvas

1. Canvas, Account, Settings, "+ New Access Token". If CBU allows it:
   `supabase secrets set CANVAS_BASE_URL=https://<cbu canvas address> CANVAS_TOKEN=<token>`
2. If that button isn't there, use the feed instead. Canvas, Calendar, Calendar Feed, copy the link:
   `supabase secrets set CANVAS_FEED_URL=<feed link>`

## 6. Apple Calendar

1. account.apple.com, Sign-In and Security, App-Specific Passwords, make one called "josh.hq".
2. `supabase secrets set ICLOUD_EMAIL=<apple account email> ICLOUD_APP_PASSWORD=<app password>`

It reads every calendar on my iCloud account, two weeks ahead.

## 7. Strava

1. strava.com/settings/api, create an app. Website and callback domain can both be `localhost`.
2. Supabase, Edge Functions, Secrets: add `STRAVA_CLIENT_ID` and `STRAVA_CLIENT_SECRET` from that page. The secret never has to leave Supabase.
3. Open this link with my client id filled in, approve, and copy the `code=` part of the localhost address it lands on (the page itself won't load, that's fine):
   `https://www.strava.com/oauth/authorize?client_id=<client id>&response_type=code&redirect_uri=http://localhost/exchange_token&approval_prompt=force&scope=read,activity:read_all`
4. Send that code to the Strava sync once, it trades it for a refresh token and keeps it in the database:

   ```bash
   curl -X POST https://<project ref>.supabase.co/functions/v1/sync-strava \
     -H "Authorization: Bearer <cron secret>" -d '{"code":"<code>"}'
   ```

   The code works once and expires in minutes, and it's useless without the client secret. `scripts/strava-auth.mjs` still works for doing it all locally instead.

Treadmill walks logged by hand in Strava count too.

## 8. Market data

1. Free keys from finnhub.io and alphavantage.co.
2. `supabase secrets set FINNHUB_KEY=<key> ALPHA_VANTAGE_KEY=<key>`
3. Add a ticker on the Markets page to check it, its quote shows up within 5 minutes during market hours.

## 9. Robinhood and Vanguard (SnapTrade, read only)

1. Make a SnapTrade Personal account (free), verify the email and turn on two factor.
2. Connect Robinhood and Vanguard in the SnapTrade dashboard, then make a Personal API key.
3. GitHub repo settings, Secrets and variables, Actions. Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SNAPTRADE_CLIENT_ID`, `SNAPTRADE_CONSUMER_KEY`. Variable: `BROKERAGE_ON` = `true`.
4. Actions tab, "Brokerage sync", Run workflow to try it once.

SnapTrade can only read these two brokerages, so nothing can ever trade in them from here.

## 10. AI desk and the paper bot

1. Make a free Alpaca account and switch to the Paper account (fake money). Generate paper API keys.
2. Actions secrets: `ALPACA_KEY_ID`, `ALPACA_SECRET_KEY`. Variable: `AI_DESK_ON` = `true`.
3. Weekly retraining: variable `RETRAIN_ON` = `true`. Every Saturday it downloads prices up to that day, trains a challenger, and scores it and the live model on the last 13 weeks (which neither trained on). The challenger only replaces the live model if it ranks those weeks better, or if the live one is over half a year old. Every run lands in the `model_versions` table either way. Until the first retrain, the ranker committed in stock-predictor is used.

The bot is hard coded to Alpaca's paper endpoint. Every weeknight `pipeline/signals.py` ranks the whole S&P 500 (plus anything I hold or watch) and `pipeline/bot.py` logs the account. On the last trading night of each week the bot rebalances: it holds the top 20 at an equal share each, no more than 8 from one sector, keeps a stock while it's still in the top 40, and won't buy a stock that reports earnings the coming week. Orders go in after the close and fill at the next open. The rules live in `pipeline/strategy.py` and stock-predictor's `select_portfolio`, the same code its backtest uses.

The Render app for Stock Predictor is kept awake by a pg_cron job (`keep-stock-predictor-awake`) that pings it every 10 minutes.

## Where to look when something's off

The thin line at the bottom of the dashboard shows when each sync last ran, red when one failed or went stale (hover it for the reason). Function logs are in Supabase, Edge Functions, Logs. The GitHub jobs show in the Actions tab.
