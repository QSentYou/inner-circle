-- Inner Circle 0.5.1 (v051). Run AFTER v050 (needs trophies + trophy_can_see from v050, room_can_visit from v049).
-- Safe to run twice.
-- 1) Virtual pet (a Kindred Clash creature that lives in your room), saved server-side, visible under room privacy.
-- 2) Trophies accept the new 'pet' kind (evolution trophies).
-- Avatar v2 (pixel character creator) is stored inside the existing avatar JSON, so it needs no new columns.

create table if not exists public.pets (
  member uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  stage text not null default 'egg',
  updated_at timestamptz not null default now()
);
alter table public.pets enable row level security;

drop policy if exists pet_read on public.pets;
create policy pet_read on public.pets for select using (member = auth.uid() or public.trophy_can_see(member));
drop policy if exists pet_delete on public.pets;
create policy pet_delete on public.pets for delete using (member = auth.uid());
revoke insert, update on public.pets from anon, authenticated;
grant select, delete on public.pets to authenticated; -- matches pet_read / pet_delete; writes only via pet_save

create or replace function public.pet_save(p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); st text;
begin
  if me is null then raise exception 'not signed in'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' then raise exception 'bad pet data'; end if;
  if length(p_data::text) > 8000 then raise exception 'pet data too large'; end if;
  st := coalesce(p_data->>'stage', 'egg');
  if st not in ('egg', 'baby', 'teen', 'radiant', 'wild') then raise exception 'bad stage'; end if;
  insert into public.pets (member, data, stage, updated_at) values (me, p_data, st, now())
  on conflict (member) do update set data = excluded.data, stage = excluded.stage, updated_at = now()
  where public.pets.updated_at < now() - interval '2 seconds';
end $$;
revoke all on function public.pet_save(jsonb) from public;
grant execute on function public.pet_save(jsonb) to authenticated;

create or replace function public.pet_get(p_member uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.pets where member = p_member and (p_member = auth.uid() or public.trophy_can_see(p_member));
$$;
revoke all on function public.pet_get(uuid) from public;
grant execute on function public.pet_get(uuid) to authenticated;

alter table public.trophies drop constraint if exists trophies_kind_check;
alter table public.trophies add constraint trophies_kind_check check (kind in ('drop', 'boss', 'mission', 'pet'));

-- 3) Pixel character creator (avatar v2 layers: body, face, hair, beard, clothing layers). Old pixel_avatars stay as they are.
create table if not exists public.avatar_v2 (
  member uuid primary key references auth.users(id) on delete cascade,
  spec jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.avatar_v2 enable row level security;
drop policy if exists avatar_v2_read on public.avatar_v2;
create policy avatar_v2_read on public.avatar_v2 for select to authenticated using (true);
revoke insert, update, delete on public.avatar_v2 from anon, authenticated;
grant select on public.avatar_v2 to authenticated; -- matches avatar_v2_read; writes only via avatar_v2_save
create or replace function public.avatar_v2_save(p_spec jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  if p_spec is null or jsonb_typeof(p_spec) <> 'object' or length(p_spec::text) > 1200 then raise exception 'bad avatar'; end if;
  insert into public.avatar_v2 (member, spec, updated_at) values (me, p_spec, now())
  on conflict (member) do update set spec = excluded.spec, updated_at = now();
end $$;
revoke all on function public.avatar_v2_save(jsonb) from public;
grant execute on function public.avatar_v2_save(jsonb) to authenticated;

-- ---------- P1: personal Photo Walls + opt-in main wall ----------
-- Existing photos keep their place on the main wall (the column is added with default true, so every current row gets true);
-- new uploads default to the owner's personal wall only. Safe to run twice.
alter table public.photos add column if not exists on_main_wall boolean not null default true;
alter table public.photos alter column on_main_wall set default false;
create index if not exists photos_main_wall_idx on public.photos (on_main_wall, created_at desc);
create index if not exists photos_author_idx on public.photos (author, created_at desc);
-- matches photos_insert (author = auth.uid()) and photos_update (author or admin); RLS still gates every row
grant insert (on_main_wall), update (on_main_wall) on public.photos to authenticated;
notify pgrst, 'reload schema';
