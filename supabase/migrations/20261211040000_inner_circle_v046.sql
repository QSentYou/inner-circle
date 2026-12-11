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
