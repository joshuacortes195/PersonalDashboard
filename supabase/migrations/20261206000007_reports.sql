-- the weekly research reports, one row per sunday
create table if not exists public.reports (
  id text primary key,
  project text not null,
  title text not null,
  summary text,
  body text not null,
  week_of date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- only i can read it, the sync function writes it
alter table public.reports enable row level security;
create policy "owner reads" on public.reports for select to authenticated using (public.is_owner());
grant select on public.reports to authenticated;
grant all on public.reports to service_role;

-- newest week first for the tile
create index if not exists reports_week_idx on public.reports (week_of desc);

-- the tile updates live when a new report lands
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.reports;
  end if;
end $$;
