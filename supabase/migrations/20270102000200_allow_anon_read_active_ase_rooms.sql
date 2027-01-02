grant select on public.ase_rooms to anon;

drop policy if exists ase_rooms_select_active_anon on public.ase_rooms;
create policy ase_rooms_select_active_anon on public.ase_rooms
  for select to anon
  using (is_active = true);
