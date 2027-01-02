create schema if not exists private;

create table if not exists public.ase_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  preferred_class text not null default 'longsword',
  preferred_lang text not null default 'vi' check (preferred_lang in ('vi', 'en')),
  best_floor integer not null default 1 check (best_floor >= 1),
  best_kills integer not null default 0 check (best_kills >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ase_saves (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  slot_key text not null default 'main' check (char_length(slot_key) between 1 and 32),
  schema_version integer not null check (schema_version >= 1),
  hero_class text not null default 'longsword',
  level integer not null default 1 check (level >= 1),
  current_floor integer not null default 1 check (current_floor >= 1),
  best_floor integer not null default 1 check (best_floor >= 1),
  total_kills integer not null default 0 check (total_kills >= 0),
  snapshot jsonb not null,
  revision bigint not null default 1 check (revision >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ase_saves_user_slot_uniq unique (user_id, slot_key)
);

create index if not exists ase_profiles_leaderboard_idx
  on public.ase_profiles (best_floor desc, best_kills desc, updated_at asc);

create index if not exists ase_saves_user_updated_idx
  on public.ase_saves (user_id, updated_at desc);

create or replace function private.ase_touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_ase_profiles_updated_at on public.ase_profiles;
create trigger trg_ase_profiles_updated_at
  before update on public.ase_profiles
  for each row execute function private.ase_touch_updated_at();

drop trigger if exists trg_ase_saves_updated_at on public.ase_saves;
create trigger trg_ase_saves_updated_at
  before update on public.ase_saves
  for each row execute function private.ase_touch_updated_at();

create or replace function private.ase_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Adventurer'
  );
  v_name := left(v_name, 40);

  insert into public.ase_profiles (user_id, display_name)
  values (new.id, v_name)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke execute on function private.ase_handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_ase on auth.users;
create trigger on_auth_user_created_ase
  after insert on auth.users
  for each row execute function private.ase_handle_new_user();

revoke all on public.ase_profiles, public.ase_saves from anon, public;
grant select, insert, update, delete on public.ase_profiles, public.ase_saves to authenticated;
grant usage, select on sequence public.ase_saves_id_seq to authenticated;

alter table public.ase_profiles enable row level security;
alter table public.ase_saves enable row level security;

create policy ase_profiles_select_own on public.ase_profiles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy ase_profiles_insert_own on public.ase_profiles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy ase_profiles_update_own on public.ase_profiles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy ase_profiles_delete_own on public.ase_profiles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy ase_saves_select_own on public.ase_saves
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy ase_saves_insert_own on public.ase_saves
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy ase_saves_update_own on public.ase_saves
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy ase_saves_delete_own on public.ase_saves
  for delete to authenticated
  using ((select auth.uid()) = user_id);
