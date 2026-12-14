create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  free_time_slots jsonb not null default '[]'::jsonb,
  categories jsonb not null default '["Technology","AI","Science","Business","Health"]'::jsonb,
  push_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.user_settings enable row level security;
drop policy if exists "Users can manage their own settings" on public.user_settings;
create policy "Users can manage their own settings" on public.user_settings
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
