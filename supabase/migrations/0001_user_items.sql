-- upskills: синхронизация прогресса (local-first).
-- Выполните этот файл в SQL Editor проекта Supabase (или через `supabase db push`).
-- Клиент использует только anon key; доступ ограничен RLS-политиками по auth.uid().

create table if not exists public.user_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (
    kind in (
      'progress',
      'bookmark',
      'note',
      'task',
      'activity',
      'mock',
      'setting',
      'english',
      'assessment'
    )
  ),
  item_id text not null,
  data jsonb not null,
  updated_at bigint not null check (updated_at > 0),
  primary key (user_id, kind, item_id)
);

comment on table public.user_items is
  'upskills: локальный прогресс пользователя. updated_at — миллисекунды epoch (гибридные часы клиента), слияние last-write-wins по элементу.';

alter table public.user_items enable row level security;

drop policy if exists "user_items_select_own" on public.user_items;
drop policy if exists "user_items_insert_own" on public.user_items;
drop policy if exists "user_items_update_own" on public.user_items;
drop policy if exists "user_items_delete_own" on public.user_items;

create policy "user_items_select_own"
  on public.user_items
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_items_insert_own"
  on public.user_items
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_items_update_own"
  on public.user_items
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_items_delete_own"
  on public.user_items
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.user_items from anon;
grant select, insert, update, delete on table public.user_items to authenticated;
