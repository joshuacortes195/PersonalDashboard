-- the team log: every change that went live on its own, and every one that's waiting on me
create table if not exists public.ships (
  id text primary key,
  project text not null,
  title text not null,
  summary text,
  status text not null check (status in ('shipped', 'waiting')),
  link text,
  updated_at timestamptz not null default now()
);

-- only i can read it, only the server writes it
alter table public.ships enable row level security;
create policy "owner reads" on public.ships for select to authenticated using (public.is_owner());
grant select on public.ships to authenticated;
grant all on public.ships to service_role;

-- newest first for the tile
create index if not exists ships_updated_idx on public.ships (updated_at desc);

-- the tile updates live when something ships
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.ships;
  end if;
end $$;
