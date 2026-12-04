-- new supabase projects don't hand out table access on their own anymore,
-- so the row level security rules had nothing to work with. this gives it back.

-- the sync functions and github jobs use the service role, they need everything
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- signed in, the page can read every table, but the "owner reads" rules still only let me in
grant usage on schema public to authenticated;
grant select on all tables in schema public to authenticated;

-- the only writes the page makes itself, the watchlist and my phone for alerts
grant insert, delete on public.watchlist to authenticated;
grant insert, update, delete on public.push_subscriptions to authenticated;

-- turning the bell on again saves the same phone twice, so it updates the row it already has
create policy "owner updates a device" on public.push_subscriptions for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- tokens stay server only, the page never reads them
revoke all on public.oauth_tokens from authenticated;

-- any table added later gets the same server access by default
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
