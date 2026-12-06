-- security tidy up from the audit

-- each login challenge can only be used once, a second insert of the same one fails
create unique index if not exists passkey_challenges_challenge_key on public.passkey_challenges (challenge);

-- signed out visitors have no reason to call the owner check
revoke execute on function public.is_owner() from anon, public;
grant execute on function public.is_owner() to authenticated;
