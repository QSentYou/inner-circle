-- The Inner Circle 0.3.2 — friends-of-friends privacy for content, pixel avatars, player stats.
-- Run AFTER v020, v030 and v031. Paste into Supabase Dashboard > SQL Editor > New query > Run. Safe to re-run. No secrets.
--
-- Privacy rule: a member only sees personal content (posts, photos, chat messages, questions, journal entries and their
-- media files) from people they are connected to: themselves, their friends, or someone a mutual friend introduced.
-- Friends of friends who are not yet introduced can see the friend list only. After the introduction is approved,
-- the normal sharing settings apply (e.g. journal visibility private / chosen / all).


-- storage paths carry the uid as text
create or replace function public.can_reach_text(p_uid text) returns boolean language sql stable security definer set search_path = public as $$
  select case when p_uid ~ '^[0-9a-f-]{36}$' then public.is_member() and public.can_interact(auth.uid(), p_uid::uuid) else false end;
$$;

-- ============ content policies (replace the 0.2.0 read policies) ============
drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated using (public.is_member() and public.can_reach(author));
drop policy if exists photos_read on public.photos;
create policy photos_read on public.photos for select to authenticated using (public.is_member() and public.can_reach(author));
drop policy if exists chat_read on public.chat;
create policy chat_read on public.chat for select to authenticated using (public.is_member() and public.can_reach(author));
drop policy if exists asks_read on public.asks;
create policy asks_read on public.asks for select to authenticated using (public.is_member() and public.can_reach(author));
drop policy if exists diary_read on public.diary;
create policy diary_read on public.diary for select to authenticated using (
  owner = auth.uid() or (public.is_member() and status = 'published' and public.can_reach(owner) and (visibility = 'all' or (visibility = 'chosen' and auth.uid() = any(shared_with)))));
create or replace function public.can_read_diary(p_id text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.diary d where d.id = p_id and (d.owner = auth.uid() or (public.is_member() and d.status = 'published' and public.can_interact(auth.uid(), d.owner) and (d.visibility = 'all' or (d.visibility = 'chosen' and auth.uid() = any(d.shared_with))))));
$$;
-- media files: m/<uid>/... only for people connected to <uid>; diary files follow the entry.
drop policy if exists ic_media_read on storage.objects;
create policy ic_media_read on storage.objects for select to authenticated using (
  bucket_id = 'media' and (
    (storage.foldername(name))[2] = auth.uid()::text
    or (public.is_member() and (storage.foldername(name))[1] = 'm' and public.can_reach_text((storage.foldername(name))[2]))
    or ((storage.foldername(name))[1] = 'diary' and public.can_read_diary((storage.foldername(name))[3]))));

-- reactions, comments, votes, answers: only on content from people you are connected to
create or replace function public.social(p_table text, p_id text, p_op text, p_arg text default null) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c jsonb; n int := 0; who uuid;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  -- friends-of-friends privacy: only content from people you are connected to
  if p_table in ('posts','photos','asks') then
    execute format('select author from public.%I where id = $1', p_table) into who using p_id;
    if who is not null and not public.can_interact(me, who) then raise exception 'not connected'; end if;
  end if;
  if p_op in ('react') and (p_arg is null or char_length(p_arg) > 16) then raise exception 'bad reaction'; end if;
  if p_op in ('comment','answer') then
    if p_arg is null or char_length(trim(p_arg)) = 0 then raise exception 'empty'; end if;
    c := jsonb_build_object('id', replace(gen_random_uuid()::text, '-', ''), 'by', me::text, 'text', left(p_arg, 2000), 'at', (extract(epoch from now()) * 1000)::bigint);
  end if;
  if p_table = 'posts' then
    if p_op = 'react' then update public.posts set reactions = public._toggle_react(reactions, p_arg, me) where id = p_id;
    elsif p_op = 'comment' then update public.posts set comments = comments || jsonb_build_array(c) where id = p_id and jsonb_array_length(comments) < 500;
    else raise exception 'bad op'; end if;
  elsif p_table = 'photos' then
    if p_op = 'react' then update public.photos set reactions = public._toggle_react(reactions, p_arg, me) where id = p_id;
    elsif p_op = 'comment' then update public.photos set comments = comments || jsonb_build_array(c) where id = p_id and jsonb_array_length(comments) < 500;
    elsif p_op = 'fav' then update public.photos set fav = case when me = any(fav) then array_remove(fav, me) else fav || me end where id = p_id;
    elsif p_op = 'tags' then
      if jsonb_typeof(p_arg::jsonb) <> 'array' or jsonb_array_length(p_arg::jsonb) > 30 then raise exception 'bad tags'; end if;
      update public.photos set tags = p_arg::jsonb where id = p_id;
    else raise exception 'bad op'; end if;
  elsif p_table = 'asks' then
    if p_op = 'vote' then update public.asks set votes = case when me = any(votes) then array_remove(votes, me) else votes || me end where id = p_id;
    elsif p_op = 'answer' then update public.asks set answers = answers || jsonb_build_array(c) where id = p_id and jsonb_array_length(answers) < 500;
    else raise exception 'bad op'; end if;
  elsif p_table = 'diary' then
    if not exists (select 1 from public.diary d where d.id = p_id and d.visibility <> 'private' and d.status = 'published') or not public.can_read_diary(p_id) then
      raise exception 'not allowed'; end if;
    if p_op = 'react' then update public.diary set reactions = public._toggle_react(reactions, p_arg, me) where id = p_id;
    elsif p_op = 'comment' then update public.diary set comments = comments || jsonb_build_array(c) where id = p_id and jsonb_array_length(comments) < 500;
    else raise exception 'bad op'; end if;
  else raise exception 'bad table'; end if;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'not found'; end if;
end $$;

-- ============ cover names ============
-- Until two members are connected, each sees the other's handle (their cover name) instead of the real display name,
-- and no bio, status line, profile photo or social links. A member can also keep their cover name for everyone
-- (keep_cover = true; simpler than per-viewer). The site admin and the member themself always see the real name.
alter table public.members add column if not exists keep_cover boolean not null default false;
grant update (keep_cover) on public.members to authenticated;
revoke select on public.members from authenticated;
grant select (id, handle, role, status, accent, star_x, star_y, created_at, share_friends, keep_cover) on public.members to authenticated;
create or replace function public.member_directory() returns table (id uuid, name text, handle text, role text, status text, bio text, mood text, accent text, avatar text, socials jsonb, star_x int, star_y int, created_at timestamptz, share_friends boolean, keep_cover boolean, cover boolean)
language sql stable security definer set search_path = public as $$
  select m.id, case when s.r then m.name else m.handle end, m.handle, m.role, m.status,
    case when s.r then m.bio else '' end, case when s.r then m.mood else '' end, m.accent,
    case when s.r then m.avatar else null end, case when s.r then m.socials else '{}'::jsonb end,
    m.star_x, m.star_y, m.created_at, m.share_friends, m.keep_cover, not s.r
  from public.members m
  cross join lateral (select (m.id = auth.uid() or public.is_admin() or (public.can_interact(auth.uid(), m.id) and not m.keep_cover)) as r) s
  where (public.is_member() or m.id = auth.uid()) and (m.status = 'approved' or m.id = auth.uid() or public.is_admin())
  order by m.created_at;
$$;
revoke all on function public.member_directory() from public, anon, authenticated;
grant execute on function public.member_directory() to authenticated;

-- ============ pixel avatars + player stats ============
create table if not exists public.pixel_avatars (
  member uuid primary key references public.members(id) on delete cascade,
  spec jsonb not null check (jsonb_typeof(spec) = 'object' and char_length(spec::text) <= 2000),
  updated_at timestamptz not null default now()
);
create table if not exists public.player_stats (
  member uuid not null references public.members(id) on delete cascade,
  game text not null check (game in ('kingsfall','depth','crawl','critter')),
  played int not null default 0, wins int not null default 0, losses int not null default 0, draws int not null default 0, best int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (member, game)
);
revoke all on public.pixel_avatars, public.player_stats from anon, authenticated;
grant select on public.pixel_avatars, public.player_stats to authenticated;
alter table public.pixel_avatars enable row level security;
alter table public.player_stats enable row level security;
drop policy if exists pixel_avatars_read on public.pixel_avatars;
drop policy if exists player_stats_read on public.player_stats;
-- Avatars and scores follow the friends-of-friends rule: only you, your friends and approved introductions see them.
create policy pixel_avatars_read on public.pixel_avatars for select to authenticated using (public.is_member() and public.can_reach(member));
create policy player_stats_read on public.player_stats for select to authenticated using (public.is_member() and public.can_reach(member));

-- Stats are written only by the server when a game ends (no client writes).
create or replace function public._game_done() returns trigger language plpgsql security definer set search_path = public as $$
declare p uuid;
begin
  if new.status = 'done' and old.status is distinct from 'done' then
    foreach p in array new.players loop
      insert into public.player_stats (member, game, played, wins, losses, draws, best)
      values (p, new.kind, 1, (new.winner = p)::int, (new.winner is not null and new.winner <> p)::int, (new.winner is null and new.kind <> 'crawl')::int, coalesce((new.state ->> 'best')::int, 0))
      on conflict (member, game) do update set played = player_stats.played + 1, wins = player_stats.wins + excluded.wins, losses = player_stats.losses + excluded.losses,
        draws = player_stats.draws + excluded.draws, best = greatest(player_stats.best, excluded.best), updated_at = now();
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists games_done_stats on public.games;
create trigger games_done_stats after update on public.games for each row execute function public._game_done();

-- Items you can wear are unlocked by your server-side stats.
create or replace function public.avatar_unlocks(p_member uuid) returns text[] language sql stable security definer set search_path = public as $$
  select array_remove(array[
    'none', 'wrench', 'cap', 'beanie', 'band',
    case when coalesce((select best from public.player_stats where member = p_member and game = 'crawl'), 0) >= 2 then 'crowbar' end,
    case when coalesce((select best from public.player_stats where member = p_member and game = 'crawl'), 0) >= 4 then 'lantern' end,
    case when coalesce((select best from public.player_stats where member = p_member and game = 'crawl'), 0) >= 6 then 'emberblade' end,
    case when coalesce((select wins from public.player_stats where member = p_member and game = 'kingsfall'), 0) >= 1 then 'rookshield' end,
    case when coalesce((select wins from public.player_stats where member = p_member and game = 'kingsfall'), 0) >= 3 then 'crown' end,
    case when coalesce((select wins from public.player_stats where member = p_member and game = 'depth'), 0) >= 1 then 'harpoon' end,
    case when coalesce((select wins from public.player_stats where member = p_member and game = 'depth'), 0) >= 3 then 'voltblaster' end,
    case when coalesce((select wins from public.player_stats where member = p_member and game = 'critter'), 0) >= 1 then 'thornsword' end,
    case when coalesce((select wins from public.player_stats where member = p_member and game = 'critter'), 0) >= 3 then 'wings' end,
    case when coalesce((select sum(played) from public.player_stats where member = p_member), 0) >= 10 then 'goldchain' end
  ], null);
$$;
create or replace function public.avatar_save(p_spec jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare u text[];
begin
  if not public.is_member() then raise exception 'members only'; end if;
  u := public.avatar_unlocks(auth.uid());
  if coalesce(p_spec ->> 'item', 'none') <> all(u) or coalesce(p_spec ->> 'hat', 'none') <> all(u) or coalesce(p_spec ->> 'extra', 'none') <> all(u) then raise exception 'item not unlocked yet'; end if;
  insert into public.pixel_avatars (member, spec, updated_at) values (auth.uid(), p_spec, now())
    on conflict (member) do update set spec = excluded.spec, updated_at = now();
end $$;
revoke all on function public._game_done(), public.avatar_unlocks(uuid), public.avatar_save(jsonb), public.can_reach_text(text) from public, anon, authenticated;
grant execute on function public.avatar_unlocks(uuid), public.avatar_save(jsonb), public.can_reach_text(text) to authenticated;
