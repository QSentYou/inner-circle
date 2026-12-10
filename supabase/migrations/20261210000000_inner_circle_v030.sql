-- The Inner Circle 0.3.0 — member circles, games (async multiplayer), creature collection.
-- Run AFTER 20261209000000_inner_circle_v020.sql. Paste into Supabase Dashboard > SQL Editor > New query > Run.
-- Safe to re-run. No secrets in this file. All writes go through security-definer functions; tables are read-only to clients.

-- ============ tables ============
create table if not exists public.circles (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{4,40}$'),
  name text not null check (char_length(trim(name)) between 2 and 40),
  about text not null default '' check (char_length(about) <= 500),
  intro jsonb not null default '{}'::jsonb check (jsonb_typeof(intro) = 'object' and char_length(intro::text) <= 4000),
  owner uuid not null references public.members(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create table if not exists public.circle_members (
  circle text not null references public.circles(id) on delete cascade,
  member uuid not null references public.members(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  primary key (circle, member)
);
create table if not exists public.circle_invites (
  code text primary key,
  circle text not null references public.circles(id) on delete cascade,
  state text not null default 'active' check (state in ('active','used','revoked')),
  created_by uuid references public.members(id) on delete set null,
  used_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.circle_posts (
  id text primary key check (char_length(id) <= 40),
  circle text not null references public.circles(id) on delete cascade,
  author uuid not null references public.members(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);
create table if not exists public.games (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{4,40}$'),
  kind text not null check (kind in ('kingsfall','depth','crawl','critter')),
  title text not null default '' check (char_length(title) <= 60),
  created_by uuid not null references public.members(id) on delete cascade,
  players uuid[] not null default '{}',
  invited uuid[] not null default '{}',
  max_players int not null default 2 check (max_players between 1 and 4),
  state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object' and char_length(state::text) <= 200000),
  turn uuid,
  status text not null default 'open' check (status in ('open','active','done')),
  winner uuid,
  ver int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists games_updated on public.games (updated_at desc);
create table if not exists public.game_secrets (
  game text not null references public.games(id) on delete cascade,
  member uuid not null references public.members(id) on delete cascade,
  board jsonb not null,
  primary key (game, member)
);
create table if not exists public.critter_dex (
  owner uuid primary key references public.members(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and char_length(data::text) <= 60000),
  updated_at timestamptz not null default now()
);

-- ============ helpers ============
create or replace function public.in_circle(p_circle text) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (select 1 from public.circle_members cm join public.circles c on c.id = cm.circle
    where cm.circle = p_circle and cm.member = auth.uid() and c.status = 'approved');
$$;
create or replace function public._code8() returns text language sql volatile as $$
  select upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 4) || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 4));
$$;

-- ============ privileges + RLS ============
revoke all on public.circles, public.circle_members, public.circle_invites, public.circle_posts, public.games, public.game_secrets, public.critter_dex from anon, authenticated;
grant select on public.circles, public.circle_members, public.circle_invites, public.circle_posts, public.games, public.game_secrets, public.critter_dex to authenticated;
alter table public.circles enable row level security;
alter table public.circle_members enable row level security;
alter table public.circle_invites enable row level security;
alter table public.circle_posts enable row level security;
alter table public.games enable row level security;
alter table public.game_secrets enable row level security;
alter table public.critter_dex enable row level security;
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' and tablename in ('circles','circle_members','circle_invites','circle_posts','games','game_secrets','critter_dex') loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;
-- Circles: the admin sees requests (name, intro) to review; owner and circle members see their circle. Nobody else.
create policy circles_read on public.circles for select to authenticated using (public.is_member() and (public.is_admin() or owner = auth.uid() or public.in_circle(id)));
-- Circle content is separated: only that circle's members (the site admin is not automatically included).
create policy circle_members_read on public.circle_members for select to authenticated using (public.in_circle(circle));
create policy circle_invites_read on public.circle_invites for select to authenticated using (public.is_member() and exists (select 1 from public.circles c where c.id = circle and c.owner = auth.uid()));
create policy circle_posts_read on public.circle_posts for select to authenticated using (public.in_circle(circle));
-- Games are visible to approved members (spectating + leaderboards). Hidden boards live in game_secrets, owner-only.
create policy games_read on public.games for select to authenticated using (public.is_member());
create policy game_secrets_read on public.game_secrets for select to authenticated using (member = auth.uid() and public.is_member());
create policy critter_dex_read on public.critter_dex for select to authenticated using (public.is_member());

-- ============ circle RPCs ============
create or replace function public.circle_request(p_id text, p_name text, p_about text, p_intro jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if (select count(*) from public.circles where owner = auth.uid() and status = 'pending') >= 3 then raise exception 'you already have 3 requests waiting'; end if;
  insert into public.circles (id, name, about, intro, owner) values (p_id, trim(p_name), coalesce(p_about, ''), coalesce(p_intro, '{}'::jsonb), auth.uid());
end $$;
create or replace function public.circle_review(p_id text, p_ok boolean, p_note text default '') returns void
language plpgsql security definer set search_path = public as $$
declare c public.circles%rowtype;
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  select * into c from public.circles where id = p_id and status = 'pending' for update;
  if not found then raise exception 'not found'; end if;
  update public.circles set status = case when p_ok then 'approved' else 'declined' end, note = left(coalesce(p_note, ''), 300), reviewed_at = now() where id = p_id;
  if p_ok then insert into public.circle_members (circle, member, role) values (p_id, c.owner, 'owner') on conflict do nothing; end if;
end $$;
create or replace function public.circle_invite(p_circle text) returns text
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if not exists (select 1 from public.circles where id = p_circle and owner = auth.uid() and status = 'approved') or not public.is_member() then raise exception 'circle owner only'; end if;
  loop k := 'C-' || public._code8(); exit when not exists (select 1 from public.circle_invites where code = k); end loop;
  insert into public.circle_invites (code, circle, created_by) values (k, p_circle, auth.uid());
  return k;
end $$;
create or replace function public.circle_revoke(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.circle_invites i set state = 'revoked' where i.code = upper(trim(p_code)) and i.state = 'active'
    and exists (select 1 from public.circles c where c.id = i.circle and c.owner = auth.uid());
  if not found then raise exception 'not found'; end if;
end $$;
create or replace function public.circle_join(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare i public.circle_invites%rowtype;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  select * into i from public.circle_invites where code = upper(trim(p_code)) and state = 'active' for update;
  if not found or not exists (select 1 from public.circles where id = i.circle and status = 'approved') then raise exception 'circle code not valid'; end if;
  insert into public.circle_members (circle, member) values (i.circle, auth.uid()) on conflict do nothing;
  update public.circle_invites set state = 'used', used_by = auth.uid() where code = i.code;
  return i.circle;
end $$;
create or replace function public.circle_post(p_circle text, p_id text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.in_circle(p_circle) then raise exception 'circle members only'; end if;
  insert into public.circle_posts (id, circle, author, text) values (p_id, p_circle, auth.uid(), trim(p_text));
end $$;
create or replace function public.circle_unpost(p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.circle_posts p where p.id = p_id and public.in_circle(p.circle)
    and (p.author = auth.uid() or exists (select 1 from public.circles c where c.id = p.circle and c.owner = auth.uid()));
end $$;
create or replace function public.circle_leave(p_circle text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.circles where id = p_circle and owner = auth.uid()) then
    delete from public.circles where id = p_circle; -- owner closes the circle (and all its posts)
  else delete from public.circle_members where circle = p_circle and member = auth.uid(); end if;
end $$;

-- ============ game RPCs ============
create or replace function public.game_create(p_id text, p_kind text, p_title text, p_invited uuid[], p_max int, p_state jsonb, p_seat jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if (select count(*) from public.games where created_by = me and status <> 'done') >= 20 then raise exception 'too many open games'; end if;
  insert into public.games (id, kind, title, created_by, players, invited, max_players, state, turn, status)
  values (p_id, p_kind, left(coalesce(p_title, ''), 60), me, array[me], coalesce(p_invited, '{}'), greatest(1, least(4, coalesce(p_max, 2))),
    jsonb_set(coalesce(p_state, '{}'::jsonb), '{seats}', jsonb_build_object(me::text, coalesce(p_seat, '{}'::jsonb)), true), me,
    case when coalesce(p_max, 2) <= 1 then 'active' else 'open' end);
end $$;
create or replace function public.game_join(p_id text, p_seat jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.games%rowtype;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  select * into g from public.games where id = p_id for update;
  if not found or g.status <> 'open' then raise exception 'game is not open'; end if;
  if me = any(g.players) then return; end if;
  if cardinality(g.invited) > 0 and not (me = any(g.invited)) then raise exception 'invite only'; end if;
  update public.games set players = players || me,
    state = jsonb_set(state, array['seats', me::text], coalesce(p_seat, '{}'::jsonb), true),
    status = case when cardinality(players) + 1 >= max_players and kind <> 'depth' then 'active' else status end,
    ver = ver + 1, updated_at = now() where id = p_id;
end $$;
-- Turn-based update for chess-style, adventure and creature duels: only a seated player, only on their turn, optimistic version check.
create or replace function public.game_update(p_id text, p_ver int, p_state jsonb, p_turn uuid, p_status text, p_winner uuid) returns int
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.games%rowtype;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  select * into g from public.games where id = p_id for update;
  if not found or not (me = any(g.players)) then raise exception 'not a player'; end if;
  if g.kind = 'depth' then raise exception 'use depth_fire'; end if;
  if g.status = 'done' then raise exception 'game over'; end if;
  if g.status = 'open' and not (g.kind = 'crawl' and me = g.created_by) then raise exception 'waiting for players'; end if;
  if g.turn is distinct from me then raise exception 'not your turn'; end if;
  if g.ver <> p_ver then raise exception 'game changed, reload'; end if;
  if p_status not in ('active','done') then raise exception 'bad status'; end if;
  if p_turn is not null and not (p_turn = any(g.players)) then raise exception 'bad turn'; end if;
  if p_winner is not null and not (p_winner = any(g.players)) then raise exception 'bad winner'; end if;
  if (p_state -> 'seats') is distinct from (g.state -> 'seats') and g.kind <> 'crawl' then raise exception 'seats are fixed'; end if;
  update public.games set state = p_state, turn = p_turn, status = p_status, winner = p_winner, ver = ver + 1, updated_at = now() where id = p_id;
  return g.ver + 1;
end $$;
-- Leave: creator cancels an open game; a player leaving an active 2-player game forfeits; adventure players just step out.
create or replace function public.game_leave(p_id text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.games%rowtype; rest uuid[];
begin
  select * into g from public.games where id = p_id for update;
  if not found or not (me = any(g.players)) or g.status = 'done' then return; end if;
  rest := array_remove(g.players, me);
  if g.status = 'open' and me = g.created_by then delete from public.games where id = p_id; return; end if;
  if g.kind = 'crawl' and cardinality(rest) > 0 then
    update public.games set players = rest, turn = case when turn = me then rest[1] else turn end, ver = ver + 1, updated_at = now() where id = p_id;
  else
    update public.games set players = case when g.status = 'open' then rest else players end,
      status = case when g.status = 'open' then 'open' else 'done' end,
      winner = case when g.status = 'open' then null else rest[1] end, ver = ver + 1, updated_at = now() where id = p_id;
  end if;
end $$;

-- Depth Charge (battleship-style): boards stay secret; the server checks every shot.
create or replace function public.depth_setup(p_id text, p_ships jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.games%rowtype; s jsonb; lens int[] := '{}'; cells int[] := '{}'; c int; n int; d int; i int; ready jsonb;
begin
  select * into g from public.games where id = p_id for update;
  if not found or g.kind <> 'depth' or not (me = any(g.players)) or g.status = 'done' then raise exception 'not allowed'; end if;
  if exists (select 1 from public.game_secrets where game = p_id and member = me) then raise exception 'fleet already placed'; end if;
  if jsonb_typeof(p_ships) <> 'array' or jsonb_array_length(p_ships) <> 5 then raise exception 'need 5 ships'; end if;
  for s in select * from jsonb_array_elements(p_ships) loop
    n := jsonb_array_length(s); lens := lens || n;
    d := case when n > 1 then (s ->> 1)::int - (s ->> 0)::int else 1 end;
    if d not in (1, 10) then raise exception 'ships must be straight'; end if;
    for i in 0 .. n - 1 loop
      c := (s ->> i)::int;
      if c < 0 or c > 99 or c = any(cells) then raise exception 'bad cell'; end if;
      if i > 0 and (c - (s ->> (i - 1))::int <> d or (d = 1 and c / 10 <> (s ->> 0)::int / 10)) then raise exception 'ships must be straight'; end if;
      cells := cells || c;
    end loop;
  end loop;
  if (select array_agg(x order by x) from unnest(lens) x) <> '{2,3,3,4,5}'::int[] then raise exception 'fleet must be 5,4,3,3,2'; end if;
  insert into public.game_secrets (game, member, board) values (p_id, me, p_ships);
  ready := coalesce(g.state -> 'ready', '[]'::jsonb) || to_jsonb(me::text);
  update public.games set state = jsonb_set(state, '{ready}', ready, true),
    status = case when jsonb_array_length(ready) >= 2 and cardinality(players) >= 2 then 'active' else status end,
    turn = created_by, ver = ver + 1, updated_at = now() where id = p_id;
end $$;
create or replace function public.depth_fire(p_id text, p_cell int) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); g public.games%rowtype; foe uuid; b jsonb; s jsonb; shots jsonb; hit boolean := false; res text := 'miss';
  mine jsonb; sunk jsonb; allhit boolean := true; c jsonb;
begin
  select * into g from public.games where id = p_id for update;
  if not found or g.kind <> 'depth' or g.status <> 'active' then raise exception 'game not active'; end if;
  if g.turn is distinct from me then raise exception 'not your turn'; end if;
  if p_cell < 0 or p_cell > 99 then raise exception 'bad cell'; end if;
  foe := (select x from unnest(g.players) x where x <> me limit 1);
  select board into b from public.game_secrets where game = p_id and member = foe;
  mine := coalesce(g.state -> 'shots' -> (me::text), '[]'::jsonb);
  if exists (select 1 from jsonb_array_elements(mine) e where (e ->> 0)::int = p_cell) then raise exception 'already fired there'; end if;
  hit := exists (select 1 from jsonb_array_elements(b) sh, jsonb_array_elements(sh) cc where (cc #>> '{}')::int = p_cell);
  mine := mine || jsonb_build_array(jsonb_build_array(p_cell, case when hit then 1 else 0 end));
  sunk := coalesce(g.state -> 'sunk' -> (me::text), '[]'::jsonb);
  if hit then
    res := 'hit';
    for s in select * from jsonb_array_elements(b) loop
      if s @> to_jsonb(p_cell) and not exists (select 1 from jsonb_array_elements(s) cc where not exists (select 1 from jsonb_array_elements(mine) e where (e ->> 0)::int = (cc #>> '{}')::int)) then
        sunk := sunk || jsonb_build_array(s); res := 'sunk';
      end if;
    end loop;
    allhit := not exists (select 1 from jsonb_array_elements(b) sh, jsonb_array_elements(sh) cc where not exists (select 1 from jsonb_array_elements(mine) e where (e ->> 0)::int = (cc #>> '{}')::int));
  else allhit := false; end if;
  shots := jsonb_set(coalesce(g.state -> 'shots', '{}'::jsonb), array[me::text], mine, true);
  update public.games set state = jsonb_set(jsonb_set(jsonb_set(state, '{shots}', shots, true), '{sunk}', jsonb_set(coalesce(state -> 'sunk', '{}'::jsonb), array[me::text], sunk, true), true), '{last}', jsonb_build_object('by', me::text, 'cell', p_cell, 'res', res), true),
    turn = case when allhit then null else foe end, status = case when allhit then 'done' else 'active' end, winner = case when allhit then me else null end,
    ver = ver + 1, updated_at = now() where id = p_id;
  return case when allhit then 'win' else res end;
end $$;

-- Creature collection: each member saves their own.
create or replace function public.dex_save(p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'members only'; end if;
  insert into public.critter_dex (owner, data, updated_at) values (auth.uid(), p_data, now())
    on conflict (owner) do update set data = excluded.data, updated_at = now();
end $$;

revoke all on function public.in_circle(text), public._code8(), public.circle_request(text, text, text, jsonb), public.circle_review(text, boolean, text), public.circle_invite(text), public.circle_revoke(text), public.circle_join(text),
  public.circle_post(text, text, text), public.circle_unpost(text), public.circle_leave(text), public.game_create(text, text, text, uuid[], int, jsonb, jsonb), public.game_join(text, jsonb),
  public.game_update(text, int, jsonb, uuid, text, uuid), public.game_leave(text), public.depth_setup(text, jsonb), public.depth_fire(text, int), public.dex_save(jsonb) from public, anon, authenticated;
grant execute on function public.in_circle(text), public.circle_request(text, text, text, jsonb), public.circle_review(text, boolean, text), public.circle_invite(text), public.circle_revoke(text), public.circle_join(text),
  public.circle_post(text, text, text), public.circle_unpost(text), public.circle_leave(text), public.game_create(text, text, text, uuid[], int, jsonb, jsonb), public.game_join(text, jsonb),
  public.game_update(text, int, jsonb, uuid, text, uuid), public.game_leave(text), public.depth_setup(text, jsonb), public.depth_fire(text, int), public.dex_save(jsonb) to authenticated;
