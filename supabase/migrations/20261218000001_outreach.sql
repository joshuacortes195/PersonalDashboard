-- linkedin drafts the team writes for me each day, i copy the note and send it myself
create table if not exists public.outreach_drafts (
  id text primary key check (char_length(id) <= 120),
  name text not null check (char_length(name) between 1 and 120),
  title text check (char_length(title) <= 200),
  company text check (char_length(company) <= 120),
  location text check (char_length(location) <= 120),
  profile_url text not null check (char_length(profile_url) <= 500),
  -- which of the four groups the person is in
  group_kind text not null check (group_kind in ('applied', 'cbu', 'socal', 'bigtech')),
  why text check (char_length(why) <= 400),
  -- links that show how they were found
  sources jsonb not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array' and jsonb_array_length(sources) <= 5),
  -- the note i paste into linkedin, 200 is linkedin's limit and the page warns past it
  note text not null check (char_length(note) between 1 and 300),
  followup text check (char_length(followup) <= 1000),
  status text not null default 'new' check (status in ('new', 'approved', 'skipped', 'sent')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  -- the profile link is https on www.linkedin.com or linkedin.com only
  constraint outreach_profile_linkedin check (profile_url ~ '^https://(www\.)?linkedin\.com/')
);

-- only i can read it, the functions write it
alter table public.outreach_drafts enable row level security;
drop policy if exists "owner reads" on public.outreach_drafts;
create policy "owner reads" on public.outreach_drafts for select to authenticated using (public.is_owner());

-- nobody but me sees it through the api, and the service role keeps full access for the functions
revoke all on public.outreach_drafts from anon, authenticated;
grant select on public.outreach_drafts to authenticated;
grant all on public.outreach_drafts to service_role;

-- newest first for the tile
create index if not exists outreach_drafts_created_idx on public.outreach_drafts (created_at desc);

-- the tile updates live when a new batch lands or a note changes, only add it once
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'outreach_drafts') then
    alter publication supabase_realtime add table public.outreach_drafts;
  end if;
end $$;
