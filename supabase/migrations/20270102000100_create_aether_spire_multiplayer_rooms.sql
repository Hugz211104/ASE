create table if not exists public.ase_rooms (
  id bigint generated always as identity primary key,
  room_code text not null unique check (char_length(room_code) between 3 and 24),
  host_user_id uuid not null references auth.users(id) on delete cascade,
  host_name text not null check (char_length(host_name) between 1 and 40),
  room_name text not null check (char_length(room_name) between 1 and 48),
  ws_url text not null check (char_length(ws_url) between 5 and 200),
  player_count integer not null default 1 check (player_count >= 0 and player_count <= 32),
  max_players integer not null default 8 check (max_players between 2 and 32),
  is_active boolean not null default true,
  last_heartbeat timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ase_rooms_active_idx
  on public.ase_rooms (last_heartbeat desc)
  where is_active = true;

create index if not exists ase_rooms_host_user_idx
  on public.ase_rooms (host_user_id);

drop trigger if exists trg_ase_rooms_updated_at on public.ase_rooms;
create trigger trg_ase_rooms_updated_at
  before update on public.ase_rooms
  for each row execute function private.ase_touch_updated_at();

revoke all on public.ase_rooms from anon, public;
grant select, insert, update, delete on public.ase_rooms to authenticated;
grant usage, select on sequence public.ase_rooms_id_seq to authenticated;

alter table public.ase_rooms enable row level security;

create policy ase_rooms_select_active_or_host on public.ase_rooms
  for select to authenticated
  using (is_active = true or (select auth.uid()) = host_user_id);

create policy ase_rooms_insert_host on public.ase_rooms
  for insert to authenticated
  with check ((select auth.uid()) = host_user_id);

create policy ase_rooms_update_host on public.ase_rooms
  for update to authenticated
  using ((select auth.uid()) = host_user_id)
  with check ((select auth.uid()) = host_user_id);

create policy ase_rooms_delete_host on public.ase_rooms
  for delete to authenticated
  using ((select auth.uid()) = host_user_id);
