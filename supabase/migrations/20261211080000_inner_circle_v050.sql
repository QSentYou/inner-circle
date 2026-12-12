-- The Inner Circle 0.5.0. NOT applied. SIC applies this once in the Supabase SQL Editor.
-- REQUIRES 0.4.9 FIRST (20261211060000_inner_circle_v049.sql: room_decor + room_can_visit). Safe to run twice.
-- Adds: trophy case (rare drops + boss kills) per member, readable by whoever may visit that member's room.

create table if not exists public.trophies (
  id uuid primary key default gen_random_uuid(),
  member uuid not null default auth.uid() references public.members(id) on delete cascade,
  kind text not null check (kind in ('drop', 'boss', 'mission')),
  name text not null check (char_length(name) between 1 and 60),
  rarity text check (rarity is null or rarity in ('common', 'magic', 'rare', 'epic', 'legend')),
  icon text check (icon is null or icon ~ '^[a-z]{2,16}$'),
  won_where text not null check (char_length(won_where) between 1 and 60),
  won_at timestamptz not null default now()
);
create index if not exists trophies_member on public.trophies (member, won_at desc);
alter table public.trophies enable row level security;

-- same rule as visiting the room: the owner's room_decor privacy (default 'friends' when no room row yet)
create or replace function public.trophy_can_see(p_member uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.room_can_visit(p_member, coalesce((select vis from public.room_decor where member = p_member), 'friends')) $$;
revoke all on function public.trophy_can_see(uuid) from public, anon;
grant execute on function public.trophy_can_see(uuid) to authenticated;

drop policy if exists trophy_read on public.trophies;
drop policy if exists trophy_delete on public.trophies;
create policy trophy_read on public.trophies for select to authenticated using (public.trophy_can_see(member));
create policy trophy_delete on public.trophies for delete to authenticated using (member = auth.uid());
-- no direct inserts: trophies arrive through trophy_add (validated, capped, light rate limit)
revoke insert, update on public.trophies from anon, authenticated;
grant select, delete on public.trophies to authenticated;

create or replace function public.trophy_add(p_kind text, p_name text, p_rarity text, p_icon text, p_where text) returns uuid
language plpgsql security definer set search_path = public as $$
declare r uuid; me uuid := auth.uid();
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if p_kind = 'drop' and coalesce(p_rarity, '') not in ('rare', 'epic', 'legend') then raise exception 'only rare drops go in the case'; end if;
  if (select count(*) from public.trophies where member = me and won_at > now() - interval '1 minute') >= 10 then raise exception 'slow down'; end if;
  insert into public.trophies (member, kind, name, rarity, icon, won_where) values (me, p_kind, left(p_name, 60), p_rarity, p_icon, left(p_where, 60)) returning id into r;
  delete from public.trophies where member = me and id in (select id from public.trophies where member = me order by won_at desc offset 200);
  return r;
end $$;
revoke all on function public.trophy_add(text, text, text, text, text) from public, anon;
grant execute on function public.trophy_add(text, text, text, text, text) to authenticated;
