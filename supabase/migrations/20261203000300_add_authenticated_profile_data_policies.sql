-- Authenticated users can access cloud data only through profiles on accounts
-- explicitly linked to their Supabase Auth user id.
do $$
declare t text;
begin
  foreach t in array array['xuper_profile_preferences','xuper_watch_events','xuper_recommendations','xuper_watchlist'] loop
    execute format('drop policy if exists %I on public.%I', t || '_owner_access', t);
    execute format('create policy %I on public.%I for all to authenticated using (exists (select 1 from public.xuper_profiles p join public.xuper_accounts a on a.id=p.account_id where p.id=profile_id and a.auth_user_id=auth.uid())) with check (exists (select 1 from public.xuper_profiles p join public.xuper_accounts a on a.id=p.account_id where p.id=profile_id and a.auth_user_id=auth.uid()))', t || '_owner_access', t);
  end loop;
end $$;

drop policy if exists xuper_devices_owner_access on public.xuper_devices;
create policy xuper_devices_owner_access on public.xuper_devices for all to authenticated
using (exists (select 1 from public.xuper_accounts a where a.id=account_id and a.auth_user_id=auth.uid()))
with check (exists (select 1 from public.xuper_accounts a where a.id=account_id and a.auth_user_id=auth.uid()));
