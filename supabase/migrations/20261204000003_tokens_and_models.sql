-- tokens that rotate, like strava's refresh token. row level security is on with no policies,
-- so only the edge functions (service key) can ever see these
create table public.oauth_tokens (
  provider text primary key,
  refresh_token text not null,
  access_token text,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.oauth_tokens enable row level security;

-- private bucket for the retrained stock models
insert into storage.buckets (id, name, public)
values ('models', 'models', false)
on conflict (id) do nothing;
