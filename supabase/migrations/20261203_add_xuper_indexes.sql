-- Índices base para Xuper TV.
-- Ejecutar en Supabase SQL Editor sobre el proyecto de Xuper TV.

create unique index if not exists xuper_accounts_sync_code_uidx
  on public.xuper_accounts (sync_code);

create index if not exists xuper_accounts_auth_user_idx
  on public.xuper_accounts (auth_user_id);

create index if not exists xuper_profiles_account_idx
  on public.xuper_profiles (account_id);

create index if not exists xuper_profiles_updated_idx
  on public.xuper_profiles (updated_at desc);
