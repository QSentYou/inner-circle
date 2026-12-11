-- The Inner Circle 0.4.6: Squadmates (ranked top friends). NOT applied. SIC applies.
-- Until this runs, the site shows "Squadmates switch on after the next database update" and nothing else changes.
create table if not exists public.squadmates (
  owner uuid not null references public.members(id) on delete cascade,
  mate  uuid not null references public.members(id) on delete cascade,
  rank  smallint not null check (rank between 1 and 8),
  created_at timestamptz not null default now(),
  primary key (owner, mate),
  unique (owner, rank),
  check (owner <> mate)
);
alter table public.squadmates enable row level security;
-- Read: the owner, the squadmate, or anyone allowed to see the owner's friends (same friends-of-friends rule as the friend list).
drop policy if exists squad_read on public.squadmates;
create policy squad_read on public.squadmates for select to authenticated using (
  public.is_member() and (owner = auth.uid() or mate = auth.uid() or public.is_admin() or public.can_see_friends_of(owner))
);
-- No direct writes. All changes go through squad_save, which checks every mate is a connected friend.
revoke insert, update, delete on public.squadmates from anon, authenticated;
grant select on public.squadmates to authenticated;

create or replace function public.squad_save(p_mates uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); i int; n int := coalesce(array_length(p_mates, 1), 0);
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if n > 8 then raise exception 'up to 8 squadmates'; end if;
  if (select count(distinct x) from unnest(p_mates) x) <> n then raise exception 'duplicate squadmate'; end if;
  for i in 1..n loop
    if p_mates[i] = me then raise exception 'you cannot add yourself'; end if;
    if not public.is_friend(me, p_mates[i]) then raise exception 'squadmates must be connected friends'; end if;
  end loop;
  delete from public.squadmates where owner = me;
  for i in 1..n loop insert into public.squadmates (owner, mate, rank) values (me, p_mates[i], i); end loop;
end $$;
revoke all on function public.squad_save(uuid[]) from public, anon;
grant execute on function public.squad_save(uuid[]) to authenticated;

-- ============ Avatar creator 0.4.6: new fields (eyes, beard, fit), new hair styles, 5 free gear items ============
-- Old saved avatars stay valid: every old value is still accepted and means the same thing.
create or replace function public.avatar_save(p_spec jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare u text[]; k text; v jsonb;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if p_spec is null or jsonb_typeof(p_spec) <> 'object' then raise exception 'bad avatar'; end if;
  for k, v in select * from jsonb_each(p_spec) loop
    if k not in ('skin', 'hair', 'hc', 'shirt', 'item', 'hat', 'extra', 'eyes', 'beard', 'fit') then raise exception 'bad avatar field'; end if;
    if k in ('skin', 'hc', 'shirt') and (jsonb_typeof(v) <> 'number' or (v #>> '{}') !~ '^[0-9]{1,2}$') then raise exception 'bad avatar number'; end if;
    if k = 'hair' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('short', 'long', 'spiky', 'bun', 'mohawk', 'bald', 'afro', 'curly', 'ponytail', 'sidepart', 'braids')) then raise exception 'bad hair'; end if;
    if k = 'eyes' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('dot', 'wide', 'sharp', 'glow', 'shades', 'scar')) then raise exception 'bad eyes'; end if;
    if k = 'beard' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('none', 'stubble', 'mustache', 'goatee', 'beard')) then raise exception 'bad beard'; end if;
    if k = 'fit' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('tee', 'jacket', 'hoodie', 'suit', 'tactical', 'armor')) then raise exception 'bad outfit'; end if;
    if k in ('item', 'hat', 'extra') and (jsonb_typeof(v) <> 'string' or (v #>> '{}') !~ '^[a-z]{2,16}$') then raise exception 'bad item'; end if;
  end loop;
  -- game unlocks stay as before; the five new gear items are free for everyone
  u := public._avatar_unlocks(auth.uid()) || array['katana', 'pistol', 'rifle', 'axe', 'staff'];
  if coalesce(p_spec ->> 'item', 'none') <> all(u) or coalesce(p_spec ->> 'hat', 'none') <> all(u) or coalesce(p_spec ->> 'extra', 'none') <> all(u) then raise exception 'item not unlocked yet'; end if;
  insert into public.pixel_avatars (member, spec, updated_at) values (auth.uid(), p_spec, now())
    on conflict (member) do update set spec = excluded.spec, updated_at = now();
end $$;
revoke all on function public.avatar_save(jsonb) from public, anon;
grant execute on function public.avatar_save(jsonb) to authenticated;
