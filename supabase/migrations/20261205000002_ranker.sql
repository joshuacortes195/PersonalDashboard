-- stock predictor v2: the weekly ranker. every s&p 500 stock gets ranked each night,
-- the paper bot holds the top 20 and rebalances once a week

-- tonight's rank for every stock in the s&p 500 plus anything i hold or watch
create table public.rankings (
  as_of date not null,
  symbol text not null,
  rank integer not null,
  total integer not null,
  percentile numeric not null,
  score numeric not null,
  sector text,
  reasons jsonb not null default '[]'::jsonb,
  in_universe boolean not null default true,
  primary key (as_of, symbol)
);
create index rankings_as_of_idx on public.rankings (as_of desc, rank);

-- the 20 stocks the bot holds each week, and whether each one was kept or newly bought
create table public.bot_picks (
  week date not null,
  symbol text not null,
  rank integer not null,
  sector text,
  status text not null check (status in ('kept', 'new', 'sold', 'skipped_earnings')),
  reasons jsonb not null default '[]'::jsonb,
  primary key (week, symbol)
);

-- every weekly retrain, promoted or not, so i can see the model's history
create table public.model_versions (
  id text primary key,
  created_at timestamptz not null default now(),
  kind text not null,
  train_start date,
  train_end date,
  train_rows integer,
  challenger_ic numeric,
  champion_ic numeric,
  promoted boolean not null,
  reason text,
  check_weeks jsonb
);

-- same rules as every other table: row level security on, only i can read, the jobs write with the service key
do $$
declare t text;
begin
  foreach t in array array['rankings', 'bot_picks', 'model_versions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner reads" on public.%I for select to authenticated using (public.is_owner())', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- the stock predictor's render app sleeps after 15 idle minutes and takes minutes to wake,
-- so this pings it every 10 minutes to keep it awake (one always on free app fits in render's free hours)
select cron.schedule(
  'keep-stock-predictor-awake',
  '*/10 * * * *',
  $$ select net.http_get(url := 'https://stock-predictor-o9e2.onrender.com/api/health', timeout_milliseconds := 30000) $$
);
