-- face id sign in: the passkeys my devices made, and the one time challenges they sign

-- one row per device that can unlock the dashboard, only the public half of the key lives here
create table public.passkeys (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  public_key text not null,
  counter bigint not null default 0,
  transports text[],
  device text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

-- a random challenge the phone has to sign, used once and gone after 5 minutes
create table public.passkey_challenges (
  id uuid primary key default gen_random_uuid(),
  challenge text not null,
  kind text not null check (kind in ('register', 'login')),
  user_id uuid references auth.users (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '5 minutes'
);

-- server only, the page never reads either table
alter table public.passkeys enable row level security;
alter table public.passkey_challenges enable row level security;
revoke all on public.passkeys, public.passkey_challenges from anon, authenticated;
grant all on public.passkeys, public.passkey_challenges to service_role;
