-- the cron wrapper that calls the edge functions is only for the database's own scheduler,
-- so nobody signed in or anonymous can run it from the api
revoke execute on function private.call_function(text, jsonb) from public, anon, authenticated;

-- signed out visitors never read a table, sign in goes through the passkey function.
-- the owner's signed in role keeps its access, and the service role is untouched
revoke all on all tables in schema public from anon;

-- any table added later doesn't hand anon access by default either
alter default privileges in schema public revoke all on tables from anon;

-- anon never needs to advance an id, so sequences are closed to it too
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on sequences from anon;

-- anon and the public role don't run functions from the api. the owner's policies call is_owner
-- as the signed in role, so signed in users and the service role get execute back explicitly
revoke execute on all functions in schema public from anon, public;
alter default privileges in schema public revoke execute on functions from anon, public;
grant execute on all functions in schema public to authenticated, service_role;
