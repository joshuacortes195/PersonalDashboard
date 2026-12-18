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
4. Authentication, Users, Add user: you@example.com. That is the only account that can ever sign in, and `app_owner` in the database only lets that email read anything.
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
     VAPID_SUBJECT=mailto:you@example.com \
     VAPID_PUBLIC_KEY=<public key> \
     VAPID_PRIVATE_KEY=<private key> \
     EMAIL_INGEST_SECRET=<another long random secret> \
     PASSKEY_TICKET_SECRET=<another long random secret>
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

1. Go to script.google.com while signed in as you@example.com, New project, name it "josh.hq mail".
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

## 7. Market data

1. Free keys from finnhub.io and alphavantage.co.
2. `supabase secrets set FINNHUB_KEY=<key> ALPHA_VANTAGE_KEY=<key>`
3. Add a ticker on the Markets page to check it, its quote shows up within 5 minutes during market hours.

## 8. Robinhood and Vanguard (SnapTrade, read only)

1. Make a SnapTrade Personal account (free), verify the email and turn on two factor.
2. Connect Robinhood and Vanguard in the SnapTrade dashboard, then make a Personal API key.
3. GitHub repo settings, Secrets and variables, Actions. Secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SNAPTRADE_CLIENT_ID`, `SNAPTRADE_CONSUMER_KEY`. Variable: `BROKERAGE_ON` = `true`.
4. Actions tab, "Brokerage sync", Run workflow to try it once.

SnapTrade can only read these two brokerages, so nothing can ever trade in them from here.

## 9. AI desk and the paper bot

1. Make a free Alpaca account and switch to the Paper account (fake money). Generate paper API keys.
2. Actions secrets: `ALPACA_KEY_ID`, `ALPACA_SECRET_KEY`. Variable: `AI_DESK_ON` = `true`.
3. Weekly retraining: variable `RETRAIN_ON` = `true`. Every Saturday it downloads prices up to that day, trains a challenger, and scores it and the live model on the last 13 weeks (which neither trained on). The challenger only replaces the live model if it ranks those weeks better, or if the live one is over half a year old. Every run lands in the `model_versions` table either way. There's no fallback copy: the live ranker has to be in the models bucket with its `.sha256` next to it, so with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set in the shell, run `python pipeline/bootstrap_sidecars.py` once to check and then `--real` to write any missing sidecars. Do that before the next AI desk run after updating, or signals and the nightly refit stop on the missing sidecar. If the bucket has no ranker at all, the AI desk stays red until the first Saturday retrain promotes one.
4. Nightly learning uses the same `RETRAIN_ON` switch. Every weeknight, before ranking, `retrain.py --nightly` checks whether a new week's result has come in (each Friday's picks get their result at the Monday open when their week of holding ends). The night one does, it refits the live model on everything known, so it learns right away instead of waiting for Saturday. Quiet nights are skipped. I tried training on a row for every trading day so it would learn something every single night, but in the backtest that cut the 2024 to 2026 return from 28.9% to 11.6% a year, so the model learns from whole weeks, the same unit it trades. A refit whose ranking of that night's stocks barely agrees with the current model (rank correlation under 0.5) is thrown away as a bad data night. These runs show up as `mode = nightly` in `model_versions`.

The bot is hard coded to Alpaca's paper endpoint. Every weeknight `pipeline/signals.py` ranks the whole S&P 500 (plus anything I hold or watch) and `pipeline/bot.py` logs the account. On the last trading night of each week the bot rebalances: it holds the top 20 at an equal share each, no more than 8 from one sector, keeps a stock while it's still in the top 40, trims or tops up a kept stock once it drifts more than 25% from its equal share, and won't buy a stock that reports earnings the coming week. Orders go in after the close and fill at the next open. The rules live in `pipeline/strategy.py` and stock-predictor's `select_portfolio`, the same code its backtest uses.

The Render app for Stock Predictor is kept awake by a pg_cron job (`keep-stock-predictor-awake`) that pings it every 10 minutes.

## 10. Auto shipping

Cloud runs push finished changes to `improve/` branches. `ship-request.yml` fires on that push and does nothing else, and `ship.yml` runs off it from main's copy (so a branch can't rewrite its own checks), merges, runs every check, and puts it live unless `scripts/ship-gate.sh` says it touches a careful file, then it waits for me. Ship it anyway with `gh workflow run ship.yml -f branch=improve/<name>`.

- `ship-request.yml`, `ship.yml` and `scripts/ship-gate.sh` have to be on main together, or nothing ships (or every ship shows "checks failed")
- branches pushed before the split have no trigger, re-push them or ship them by hand
- if a branch gets a second push while the first is still checking, the older run stops on the moved branch with no note line, the newer push ships it
- stock-predictor code runs at the commit in `pipeline/predictor.lock`, so a change there only reaches the AI desk once that file is bumped (which waits for me)

## 11. LinkedIn outreach drafts

The drafts live in a private outreach notes repo, never in this one. This repo is public, so outreach data stays out of it and out of the team-notes branch. The daily routine writes `notes/outreach/<date>.json` to the private repo. That repo's sync workflow (its README has the file format) posts the last three days to `outreach-sync`. The function saves the new ones, pushes "N people to reach out to today", and sends back the companies I applied to in the last 60 days and the profiles already drafted. The workflow writes those to `notes/outreach/context.json` in the private repo, so the routine skips them.

1. Apply the migration and deploy both functions: `supabase db push --remote --yes`, `supabase functions deploy outreach-sync --use-api --yes`, `supabase functions deploy outreach-decide --use-api --yes`. `outreach-sync` has `verify_jwt` off in `supabase/config.toml` because it checks its own secret.
2. Make one long random value and keep it in two places. In Supabase function secrets: `OUTREACH_SECRET`. In the private repo's Actions secrets: `OUTREACH_SECRET`, the same value.
3. In the private repo's Actions secrets also add `OUTREACH_URL` = `https://<project-ref>.supabase.co/functions/v1/outreach-sync`.
4. On the Jobs page the Reach out tile lists the new and approved drafts. "Copy note & open profile" copies the note and opens the profile from the same tap, then saves the note as approved. I send the connect myself and tap "Mark sent" after. Skip drops a draft. A sent draft keeps a "Copy follow-up" button for three days.
5. The note box counts characters against LinkedIn's 200. It goes red past 200 but still copies, so trim it first.

Drafts only. The dashboard never connects or messages anyone on LinkedIn.

## 12. Auto Apply

Each posting on the Jobs page has an Auto Apply button. It opens a sheet with the resumes from ResumeFit, the posting's best resume picked by name, and a Queue Auto Apply button. ResumeFit does the applying, the dashboard only queues it. The Auto Apply tile on the Jobs page lists the last five requests with their status.

1. Deploy the function: `supabase functions deploy auto-apply --use-api --yes`. No new secrets, it reuses `RESUMEFIT_KEY` from step 3. It has `verify_jwt` on (the default, nothing to add to `supabase/config.toml`) and checks that you're the owner before it calls ResumeFit.
2. ResumeFit has to be deployed with its auto apply routes and auto apply turned on there, or the sheet shows ResumeFit's message (a 403 means it's off).

The function only passes ResumeFit's 400, 403, 404 and 429 errors through to the page, with their text cut to 200 characters and control characters removed. Any other ResumeFit failure shows as "ResumeFit had a problem, try again in a bit". Only public https links are sent (no user names, localhost, single word hosts or private IP addresses). Before a queue call the function reads ResumeFit's list and refuses a posting that is already queued or running from the last 24 hours with "Already queued". ResumeFit doesn't send the link in its list yet, so the match is on title and company. If a queue call times out or fails in the middle, the page says to check the Auto Apply list before retrying, since the request may have gone through.

## Where to look when something's off

The thin line at the bottom of the dashboard shows when each sync last ran, red when one failed or went stale (hover it for the reason). Function logs are in Supabase, Edge Functions, Logs. The GitHub jobs show in the Actions tab.
