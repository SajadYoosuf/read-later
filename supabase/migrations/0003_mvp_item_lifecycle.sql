alter table public.saved_items
  add column if not exists completed_at timestamptz;

alter table public.saved_items
  alter column category drop not null,
  alter column category drop default;

create index if not exists saved_items_user_completed_created_idx
  on public.saved_items (user_id, completed_at, created_at desc);
