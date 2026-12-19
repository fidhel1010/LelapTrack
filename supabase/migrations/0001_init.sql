-- LelapTrack cloud schema. Every row belongs to one auth user; row level security
-- makes sure users can only read and change their own rows.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.sleep_logs (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  entry_date date not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists sleep_logs_user_date_idx on public.sleep_logs (user_id, entry_date desc);

alter table public.profiles enable row level security;
alter table public.sleep_logs enable row level security;

create policy "profiles: own rows" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "sleep_logs: own rows" on public.sleep_logs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Lets a signed-in user delete their own account (rows cascade).
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
