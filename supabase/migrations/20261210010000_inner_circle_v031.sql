-- The Inner Circle 0.3.1 — friends of friends, introductions, direct messages, friend requests.
-- Run AFTER ..._v020.sql and ..._v030.sql. Paste into Supabase Dashboard > SQL Editor > New query > Run. Safe to re-run. No secrets.
--
-- Model: "friends" = rows in public.links (made when an invite is redeemed, or when two members accept a friend request).
-- A member may switch on share_friends: then their friends may SEE their other friends (links rows), but may not
-- interact (direct messages, game invites/joins) until that connecting friend approves an introduction.

alter table public.members add column if not exists share_friends boolean not null default false;
grant update (share_friends) on public.members to authenticated;

create table if not exists public.intros (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{4,40}$'),
  requester uuid not null references public.members(id) on delete cascade,
  target uuid not null references public.members(id) on delete cascade,
  via uuid not null references public.members(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create unique index if not exists intros_one_open on public.intros (requester, target) where status = 'pending';
create table if not exists public.friend_requests (
  from_id uuid not null references public.members(id) on delete cascade,
  to_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id)
);
create table if not exists public.dms (
  id text primary key check (char_length(id) <= 40),
  a uuid not null references public.members(id) on delete cascade,
  b uuid not null references public.members(id) on delete cascade,
  author uuid not null references public.members(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now(),
  check (a < b)
);
create index if not exists dms_pair on public.dms (a, b, created_at);

-- ============ helpers ============
create or replace function public.is_friend(x uuid, y uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.links l where (l.a = x and l.b = y) or (l.a = y and l.b = x));
$$;
create or replace function public.shares_friends(x uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select share_friends from public.members where id = x and status = 'approved'), false);
$$;
-- May the signed-in member see the friend rows of member x?
create or replace function public.can_see_friends_of(x uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and (x = auth.uid() or public.is_admin() or (public.shares_friends(x) and public.is_friend(auth.uid(), x)));
$$;
-- May x and y interact (direct messages, games)? Friends, or an introduction approved by the connecting friend.
create or replace function public.can_interact(x uuid, y uuid) returns boolean language sql stable security definer set search_path = public as $$
  select x = y or public.is_friend(x, y) or exists (select 1 from public.intros i where i.status = 'approved' and ((i.requester = x and i.target = y) or (i.requester = y and i.target = x)));
$$;

-- For the app: can I reach this member? (only ever about the caller)
create or replace function public.can_reach(p_other uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and public.can_interact(auth.uid(), p_other);
$$;

-- ============ circles: type + no bypass of introductions ============
alter table public.circles add column if not exists ctype text not null default 'Friends' check (char_length(trim(ctype)) between 1 and 24);
drop function if exists public.circle_request(text, text, text, jsonb);
create or replace function public.circle_request(p_id text, p_name text, p_about text, p_intro jsonb, p_type text default 'Friends') returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if (select count(*) from public.circles where owner = auth.uid() and status = 'pending') >= 3 then raise exception 'you already have 3 requests waiting'; end if;
  insert into public.circles (id, name, about, intro, owner, ctype) values (p_id, trim(p_name), coalesce(p_about, ''), coalesce(p_intro, '{}'::jsonb), auth.uid(), left(coalesce(nullif(trim(p_type), ''), 'Friends'), 24));
end $$;
-- Joining a circle needs a connection to its owner (friends or an approved introduction).
create or replace function public.circle_join(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare i public.circle_invites%rowtype; o uuid;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  select * into i from public.circle_invites where code = upper(trim(p_code)) and state = 'active' for update;
  select owner into o from public.circles where id = i.circle and status = 'approved';
  if i.code is null or o is null then raise exception 'circle code not valid'; end if;
  if not public.can_interact(auth.uid(), o) then raise exception 'ask a mutual friend for an introduction first'; end if;
  insert into public.circle_members (circle, member) values (i.circle, auth.uid()) on conflict do nothing;
  update public.circle_invites set state = 'used', used_by = auth.uid() where code = i.code;
  return i.circle;
end $$;

-- ============ privileges + RLS ============
revoke all on public.intros, public.friend_requests, public.dms from anon, authenticated;
grant select on public.intros, public.friend_requests, public.dms to authenticated;
alter table public.intros enable row level security;
alter table public.friend_requests enable row level security;
alter table public.dms enable row level security;
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' and tablename in ('intros','friend_requests','dms') loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;
-- Friend lists: your own rows, plus rows of friends who chose to share theirs with you.
drop policy if exists links_read on public.links;
create policy links_read on public.links for select to authenticated using (
  public.is_member() and (auth.uid() in (a, b) or public.is_admin() or public.can_see_friends_of(a) or public.can_see_friends_of(b)));
create policy intros_read on public.intros for select to authenticated using (public.is_member() and auth.uid() in (requester, target, via));
create policy friend_requests_read on public.friend_requests for select to authenticated using (public.is_member() and auth.uid() in (from_id, to_id));
-- Circle members can see who is in the circle, but only read posts from people they are connected to.
drop policy if exists circle_posts_read on public.circle_posts;
create policy circle_posts_read on public.circle_posts for select to authenticated using (public.in_circle(circle) and (author = auth.uid() or public.can_reach(author)));
create policy dms_read on public.dms for select to authenticated using (public.is_member() and auth.uid() in (a, b));

-- ============ RPCs ============
create or replace function public.intro_request(p_id text, p_target uuid, p_via uuid, p_note text default '') returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if p_target = me or public.can_interact(me, p_target) then raise exception 'you can already reach them'; end if;
  if not (public.is_friend(me, p_via) and public.is_friend(p_via, p_target) and public.shares_friends(p_via)) then raise exception 'not allowed'; end if;
  insert into public.intros (id, requester, target, via, note) values (p_id, me, p_target, p_via, left(coalesce(p_note, ''), 300));
end $$;
create or replace function public.intro_review(p_id text, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.intros set status = case when p_ok then 'approved' else 'declined' end, reviewed_at = now()
    where id = p_id and via = auth.uid() and status = 'pending' and public.is_member();
  if not found then raise exception 'not found'; end if;
end $$;
-- Friend request: needs an existing way to interact (e.g. an approved intro). When both sides ask, they become friends.
create or replace function public.friend_add(p_to uuid) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not public.is_member() or p_to = me then raise exception 'not allowed'; end if;
  if public.is_friend(me, p_to) then return 'friends'; end if;
  if not public.can_interact(me, p_to) then raise exception 'ask a mutual friend for an introduction first'; end if;
  if exists (select 1 from public.friend_requests where from_id = p_to and to_id = me) then
    delete from public.friend_requests where (from_id = p_to and to_id = me) or (from_id = me and to_id = p_to);
    insert into public.links (a, b) values (me, p_to) on conflict do nothing;
    return 'friends';
  end if;
  insert into public.friend_requests (from_id, to_id) values (me, p_to) on conflict do nothing;
  return 'requested';
end $$;
create or replace function public.friend_cancel(p_other uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.friend_requests where (from_id = auth.uid() and to_id = p_other) or (from_id = p_other and to_id = auth.uid());
end $$;
create or replace function public.dm_send(p_to uuid, p_id text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not public.is_member() or not exists (select 1 from public.members where id = p_to and status = 'approved') then raise exception 'members only'; end if;
  if not public.can_interact(me, p_to) then raise exception 'ask a mutual friend for an introduction first'; end if;
  insert into public.dms (id, a, b, author, text) values (p_id, least(me, p_to), greatest(me, p_to), me, trim(p_text));
end $$;

-- Games: only with people you can interact with (replaces the 0.3.0 versions).
create or replace function public.game_create(p_id text, p_kind text, p_title text, p_invited uuid[], p_max int, p_state jsonb, p_seat jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); x uuid;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  foreach x in array coalesce(p_invited, '{}') loop
    if not public.can_interact(me, x) then raise exception 'ask a mutual friend for an introduction first'; end if;
  end loop;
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
  if exists (select 1 from unnest(g.players) p where not public.can_interact(me, p)) then raise exception 'ask a mutual friend for an introduction first'; end if;
  update public.games set players = players || me,
    state = jsonb_set(state, array['seats', me::text], coalesce(p_seat, '{}'::jsonb), true),
    status = case when cardinality(players) + 1 >= max_players and kind <> 'depth' then 'active' else status end,
    ver = ver + 1, updated_at = now() where id = p_id;
end $$;

revoke all on function public.is_friend(uuid, uuid), public.shares_friends(uuid), public.can_see_friends_of(uuid), public.can_interact(uuid, uuid), public.can_reach(uuid),
  public.intro_request(text, uuid, uuid, text), public.intro_review(text, boolean), public.friend_add(uuid), public.friend_cancel(uuid), public.dm_send(uuid, text, text) from public, anon, authenticated;
-- internal helpers (is_friend, shares_friends, can_interact) are NOT exposed to clients
grant execute on function public.can_see_friends_of(uuid), public.can_reach(uuid),
  public.intro_request(text, uuid, uuid, text), public.intro_review(text, boolean), public.friend_add(uuid), public.friend_cancel(uuid), public.dm_send(uuid, text, text) to authenticated;
revoke all on function public.circle_request(text, text, text, jsonb, text), public.circle_join(text) from public, anon;
grant execute on function public.circle_request(text, text, text, jsonb, text), public.circle_join(text) to authenticated;
revoke all on function public.game_create(text, text, text, uuid[], int, jsonb, jsonb), public.game_join(text, jsonb) from public, anon;
grant execute on function public.game_create(text, text, text, uuid[], int, jsonb, jsonb), public.game_join(text, jsonb) to authenticated;
