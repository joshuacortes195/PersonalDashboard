-- everything the dashboard stores. the edge functions write with the service key, the page only reads,
-- and only the one owner account can read anything

-- who's allowed in, just me
create table public.app_owner (
  email text primary key
);
insert into public.app_owner (email) values ('joshuacortes195@gmail.com');
alter table public.app_owner enable row level security;

-- true when the signed in user is the owner
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.app_owner
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- when each sync last ran and whether it worked, so the page can show stale data
create table public.sync_status (
  source text primary key,
  ok boolean not null,
  message text,
  ran_at timestamptz not null default now()
);

-- job hunt numbers copied from resumefit
create table public.job_summary (
  id int primary key default 1 check (id = 1),
  counts jsonb not null default '{}'::jsonb,
  deadlines jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- tracker cards that changed stage, newest first on the page
create table public.job_changes (
  id text primary key,
  job_id text not null,
  title text not null,
  company text,
  from_status text,
  to_status text not null,
  source text,
  changed_at timestamptz not null,
  notified boolean not null default false
);

-- new internship postings from resumefit's feed
create table public.postings (
  id text primary key,
  title text not null,
  company text not null,
  location text,
  url text not null,
  source text,
  fit int,
  best_resume text,
  posted_at timestamptz,
  first_seen timestamptz not null default now(),
  notified boolean not null default false
);

-- job emails resumefit couldn't place, waiting for me to assign or dismiss
create table public.review_items (
  id text primary key,
  sender text,
  subject text not null,
  snippet text,
  received_at timestamptz,
  guess jsonb,
  synced_at timestamptz not null default now()
);

-- canvas assignments and anything else with a due date from school
create table public.assignments (
  id text primary key,
  course text,
  title text not null,
  due_at timestamptz,
  url text,
  submitted boolean not null default false,
  points numeric,
  score numeric,
  source text not null default 'canvas'
);

-- events from my icloud calendars
create table public.calendar_events (
  id text primary key,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  calendar text,
  location text
);

-- strava activities, outdoor and the treadmill walks i log by hand
create table public.activities (
  id bigint primary key,
  sport text not null,
  name text,
  distance_m numeric not null default 0,
  moving_s int not null default 0,
  started_at timestamptz not null,
  manual boolean not null default false
);

-- golfnow hot deals pulled out of email
create table public.golf_deals (
  id text primary key,
  course text,
  tee_time text,
  price numeric,
  original_price numeric,
  url text,
  subject text not null,
  received_at timestamptz not null default now()
);

-- what i own in robinhood and vanguard, from snaptrade
create table public.holdings (
  id text primary key,
  account text not null,
  institution text,
  symbol text not null,
  quantity numeric not null,
  price numeric,
  market_value numeric,
  cost_basis numeric,
  updated_at timestamptz not null default now()
);

-- each brokerage account's total and cash
create table public.account_balances (
  account text primary key,
  institution text,
  total_value numeric,
  cash numeric,
  updated_at timestamptz not null default now()
);

-- extra tickers i want to follow but don't own
create table public.watchlist (
  symbol text primary key check (symbol ~ '^[A-Z.\-]{1,10}$'),
  added_at timestamptz not null default now()
);

-- latest price for every ticker i hold or watch
create table public.quotes (
  symbol text primary key,
  price numeric not null,
  prev_close numeric,
  change_pct numeric,
  updated_at timestamptz not null default now()
);

-- daily closes for the little charts
create table public.price_history (
  symbol text not null,
  day date not null,
  close numeric not null,
  primary key (symbol, day)
);

-- headlines about my tickers, with a sentiment score
create table public.news (
  id text primary key,
  symbol text not null,
  headline text not null,
  url text,
  source text,
  sentiment numeric,
  published_at timestamptz not null
);

-- upcoming earnings dates
create table public.earnings (
  symbol text not null,
  report_date date not null,
  primary key (symbol, report_date)
);

-- what the model thinks each night
create table public.signals (
  symbol text not null,
  as_of date not null,
  horizon text not null,
  prob_up numeric not null,
  threshold numeric not null,
  sentiment numeric,
  action text not null check (action in ('buy', 'hold', 'sell')),
  summary text,
  primary key (symbol, as_of, horizon)
);

-- the paper bot's orders in alpaca
create table public.bot_orders (
  id text primary key,
  symbol text not null,
  side text not null,
  qty numeric not null,
  status text not null,
  filled_price numeric,
  submitted_at timestamptz not null,
  filled_at timestamptz
);

-- the paper account's value each day next to spy, to see if the bot beats buy and hold
create table public.bot_equity (
  day date primary key,
  equity numeric not null,
  spy_close numeric not null
);

-- phones and browsers that get push alerts
create table public.push_subscriptions (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- when each kind of push last went out, so alerts can be batched
create table public.push_log (
  key text primary key,
  sent_at timestamptz not null default now()
);

-- turns on row level security everywhere and lets only the owner read
do $$
declare t text;
begin
  foreach t in array array[
    'sync_status', 'job_summary', 'job_changes', 'postings', 'review_items', 'assignments',
    'calendar_events', 'activities', 'golf_deals', 'holdings', 'account_balances', 'watchlist',
    'quotes', 'price_history', 'news', 'earnings', 'signals', 'bot_orders', 'bot_equity',
    'push_subscriptions', 'push_log'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner reads" on public.%I for select to authenticated using (public.is_owner())', t);
  end loop;
end $$;

-- the only tables the page writes to itself
create policy "owner adds to watchlist" on public.watchlist for insert to authenticated with check (public.is_owner());
create policy "owner removes from watchlist" on public.watchlist for delete to authenticated using (public.is_owner());
create policy "owner adds a device" on public.push_subscriptions for insert to authenticated with check (public.is_owner());
create policy "owner removes a device" on public.push_subscriptions for delete to authenticated using (public.is_owner());

-- lists sorted the way the page asks for them
create index postings_seen_idx on public.postings (first_seen desc);
create index job_changes_at_idx on public.job_changes (changed_at desc);
create index assignments_due_idx on public.assignments (due_at);
create index calendar_starts_idx on public.calendar_events (starts_at);
create index activities_started_idx on public.activities (started_at desc);
create index news_published_idx on public.news (published_at desc);

-- tables the page listens to so it updates live
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.quotes, public.postings, public.review_items, public.job_summary, public.holdings, public.golf_deals, public.signals;
  end if;
end $$;
