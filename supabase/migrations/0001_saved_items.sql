create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  title text not null,
  category text not null default 'Technology',
  content_type text not null default 'read' check (content_type in ('read','watch','listen')),
  estimated_minutes integer not null default 10 check (estimated_minutes > 0),
  note text,
  reminder_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id, url)
);
alter table public.saved_items enable row level security;
create policy "Users can manage their own saved items" on public.saved_items
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
