-- Datos adicionales por perfil para personalización y sincronización.
create table if not exists public.xuper_profile_preferences (
  profile_id uuid primary key references public.xuper_profiles(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.xuper_watch_events (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.xuper_profiles(id) on delete cascade,
  content_id text not null,
  content_title text,
  content_type text not null default 'unknown' check (content_type in ('movie','series','anime','live','unknown')),
  event_type text not null check (event_type in ('started','progress','paused','completed','abandoned')),
  progress_seconds integer not null default 0 check (progress_seconds >= 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  device_type text,
  created_at timestamptz not null default now()
);

create table if not exists public.xuper_recommendations (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.xuper_profiles(id) on delete cascade,
  content_id text not null,
  score double precision not null default 0,
  reason text,
  generated_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (profile_id, content_id)
);

create table if not exists public.xuper_devices (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.xuper_accounts(id) on delete cascade,
  profile_id uuid references public.xuper_profiles(id) on delete set null,
  device_name text not null,
  device_type text not null default 'web' check (device_type in ('web','android_tv','mobile','desktop','other')),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.xuper_watchlist (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.xuper_profiles(id) on delete cascade,
  content_id text not null,
  content_title text,
  list_name text not null default 'Ver después',
  created_at timestamptz not null default now(),
  unique (profile_id, content_id, list_name)
);

create index if not exists xuper_watch_events_profile_date_idx on public.xuper_watch_events (profile_id, created_at desc);
create index if not exists xuper_watch_events_content_idx on public.xuper_watch_events (content_id);
create index if not exists xuper_recommendations_profile_score_idx on public.xuper_recommendations (profile_id, score desc);
create index if not exists xuper_recommendations_expiration_idx on public.xuper_recommendations (expires_at);
create index if not exists xuper_devices_account_idx on public.xuper_devices (account_id);
create index if not exists xuper_devices_profile_idx on public.xuper_devices (profile_id);
create index if not exists xuper_watchlist_profile_date_idx on public.xuper_watchlist (profile_id, created_at desc);
create index if not exists xuper_profile_preferences_gin_idx on public.xuper_profile_preferences using gin (preferences);

alter table public.xuper_profile_preferences enable row level security;
alter table public.xuper_watch_events enable row level security;
alter table public.xuper_recommendations enable row level security;
alter table public.xuper_devices enable row level security;
alter table public.xuper_watchlist enable row level security;

-- The current app uses the public anon key and has no per-user JWT in profile
-- sync requests. Do not add permissive policies; access is denied until a
-- properly authenticated access path is implemented.
