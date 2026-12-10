-- The Inner Circle 0.3.3 (part 3) — pixel avatar hardening, for player cards and the town hub.
-- Run AFTER v033 and v034. Safe to run twice. Does not touch cover names, friends-of-friends rules or any column grants.
--
-- What it fixes:
--  1. avatar_unlocks(p_member) let any signed-in member ask what ANOTHER member has unlocked. It now answers only for the caller.
--  2. avatar_save() only checked that items were unlocked. It now also checks the whole spec (known keys only, small numbers,
--     known hair names, plain item names), so nobody can store junk that the town or a player card would then show to everyone.

-- 1) keep the real unlock logic in an internal function nobody can call directly
do $$
begin
  if to_regprocedure('public._avatar_unlocks(uuid)') is null and to_regprocedure('public.avatar_unlocks(uuid)') is not null then
    alter function public.avatar_unlocks(uuid) rename to _avatar_unlocks;
  end if;
end $$;
revoke all on function public._avatar_unlocks(uuid) from public, anon, authenticated;

create or replace function public.avatar_unlocks(p_member uuid) returns text[]
language sql stable security definer set search_path = public as $$
  select case when public.is_member() and p_member = auth.uid() then public._avatar_unlocks(p_member) else array['none']::text[] end;
$$;
revoke all on function public.avatar_unlocks(uuid) from public, anon;
grant execute on function public.avatar_unlocks(uuid) to authenticated;

-- 2) validated save
create or replace function public.avatar_save(p_spec jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare u text[]; k text; v jsonb;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if p_spec is null or jsonb_typeof(p_spec) <> 'object' then raise exception 'bad avatar'; end if;
  for k, v in select * from jsonb_each(p_spec) loop
    if k not in ('skin', 'hair', 'hc', 'shirt', 'item', 'hat', 'extra') then raise exception 'bad avatar field'; end if;
    if k in ('skin', 'hc', 'shirt') and (jsonb_typeof(v) <> 'number' or (v #>> '{}') !~ '^[0-9]{1,2}$') then raise exception 'bad avatar number'; end if;
    if k = 'hair' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('short', 'long', 'spiky', 'bun', 'mohawk', 'bald')) then raise exception 'bad hair'; end if;
    if k in ('item', 'hat', 'extra') and (jsonb_typeof(v) <> 'string' or (v #>> '{}') !~ '^[a-z]{2,16}$') then raise exception 'bad item'; end if;
  end loop;
  u := public._avatar_unlocks(auth.uid());
  if coalesce(p_spec ->> 'item', 'none') <> all(u) or coalesce(p_spec ->> 'hat', 'none') <> all(u) or coalesce(p_spec ->> 'extra', 'none') <> all(u) then raise exception 'item not unlocked yet'; end if;
  insert into public.pixel_avatars (member, spec, updated_at) values (auth.uid(), p_spec, now())
    on conflict (member) do update set spec = excluded.spec, updated_at = now();
end $$;
revoke all on function public.avatar_save(jsonb) from public, anon;
grant execute on function public.avatar_save(jsonb) to authenticated;
