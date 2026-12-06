-- the go button: the exact commit i was shown, when i tapped go, and when github picked it up
alter table public.ships
  add column if not exists sha text,
  add column if not exists approved_at timestamptz,
  add column if not exists dispatched_at timestamptz;
