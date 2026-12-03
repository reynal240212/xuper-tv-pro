-- Avatar visual opcional para cada perfil.
alter table public.xuper_profiles
  add column if not exists avatar_url text;
