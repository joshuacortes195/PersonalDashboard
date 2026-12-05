-- ideas the team pitches to me, which i approve or skip from the dashboard
create table if not exists public.proposals (
  id text primary key,
  project text not null,
  slug text not null,
  title text not null,
  pitch text not null,
  why text,
  size text,
  status text not null default 'new' check (status in ('new', 'approved', 'skipped')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

-- only i can read it, the functions write it
alter table public.proposals enable row level security;
create policy "owner reads" on public.proposals for select to authenticated using (public.is_owner());
grant select on public.proposals to authenticated;
grant all on public.proposals to service_role;

-- newest first for the tile
create index if not exists proposals_created_idx on public.proposals (created_at desc);

-- the tile updates live when a new pitch lands
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.proposals;
  end if;
end $$;
