-- The Inner Circle 0.4.0 — richer DMs, profile extras (picture-or-avatar choice + profile music), Shardbound Saga saves.
-- Run AFTER v020, v030, v031, v032, v033, v034 and v035 (in that order). Safe to run twice. No secrets.
-- Does not grant SELECT on members.name/bio/avatar/socials and does not change cover-name or friends-of-friends rules.

-- ============ 1. profile extras: picture-or-avatar choice and profile music ============
create table if not exists public.profile_extras (
  member uuid primary key references public.members(id) on delete cascade,
  face text not null default 'pixel' check (face in ('pixel', 'photo')),
  music_kind text not null default 'none' check (music_kind in ('none', 'track', 'upload')),
  music_ref text not null default '' check (char_length(music_ref) <= 200),
  music_title text not null default '' check (char_length(music_title) <= 60),
  updated_at timestamptz not null default now()
);
alter table public.profile_extras enable row level security;
revoke all on public.profile_extras from anon, authenticated;
grant select on public.profile_extras to authenticated;
-- same rule as real names in member_directory: you, an admin, or someone you can interact with who has not kept their cover
create or replace function public.can_see_real(p_other uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_member() and (p_other = auth.uid() or public.is_admin() or
    (public.can_interact(auth.uid(), p_other) and not coalesce((select keep_cover from public.members where id = p_other), false)));
$$;
revoke all on function public.can_see_real(uuid) from public, anon;
grant execute on function public.can_see_real(uuid) to authenticated;
drop policy if exists profile_extras_read on public.profile_extras;
create policy profile_extras_read on public.profile_extras for select to authenticated using (public.can_see_real(member));

create or replace function public.profile_extras_save(p_face text, p_kind text, p_ref text, p_title text) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if p_face not in ('pixel', 'photo') or p_kind not in ('none', 'track', 'upload') then raise exception 'bad value'; end if;
  if p_kind = 'track' and coalesce(p_ref, '') !~ '^[a-z0-9-]{1,32}$' then raise exception 'bad track'; end if;
  if p_kind = 'upload' and (coalesce(p_ref, '') not like 'm/' || me::text || '/%' or p_ref ~ '\.\.' or char_length(p_ref) > 200) then raise exception 'bad upload path'; end if;
  insert into public.profile_extras (member, face, music_kind, music_ref, music_title, updated_at)
  values (me, p_face, p_kind, case when p_kind = 'none' then '' else p_ref end, left(coalesce(trim(p_title), ''), 60), now())
  on conflict (member) do update set face = excluded.face, music_kind = excluded.music_kind, music_ref = excluded.music_ref, music_title = excluded.music_title, updated_at = now();
end $$;
revoke all on function public.profile_extras_save(text, text, text, text) from public, anon;
grant execute on function public.profile_extras_save(text, text, text, text) to authenticated;

-- ============ 2. richer DMs ============
alter table public.dms add column if not exists kind text not null default 'text';
alter table public.dms add column if not exists media text;
alter table public.dms add column if not exists reply_to text;
alter table public.dms add column if not exists meta jsonb not null default '{}'::jsonb;
alter table public.dms add column if not exists edited_at timestamptz;
alter table public.dms add column if not exists deleted boolean not null default false;
alter table public.dms drop constraint if exists dms_text_check;
alter table public.dms drop constraint if exists dms_text_len;
alter table public.dms add constraint dms_text_len check (char_length(text) <= 2000 and (kind <> 'text' or deleted or char_length(text) >= 1));
alter table public.dms drop constraint if exists dms_kind_check;
alter table public.dms add constraint dms_kind_check check (kind in ('text', 'image', 'voice', 'sticker', 'share'));

create table if not exists public.dm_reactions (
  msg text not null references public.dms(id) on delete cascade,
  member uuid not null references public.members(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 8),
  created_at timestamptz not null default now(),
  primary key (msg, member)
);
alter table public.dm_reactions enable row level security;
revoke all on public.dm_reactions from anon, authenticated;
grant select on public.dm_reactions to authenticated;
drop policy if exists dm_reactions_read on public.dm_reactions;
create policy dm_reactions_read on public.dm_reactions for select to authenticated using (
  public.is_member() and exists (select 1 from public.dms d where d.id = msg and auth.uid() in (d.a, d.b)));

-- read receipts and typing: one row per (owner, peer); only the two people in the chat can read it
create table if not exists public.dm_state (
  owner uuid not null references public.members(id) on delete cascade,
  peer uuid not null references public.members(id) on delete cascade,
  last_read timestamptz,
  typing_at timestamptz,
  primary key (owner, peer)
);
alter table public.dm_state enable row level security;
revoke all on public.dm_state from anon, authenticated;
grant select on public.dm_state to authenticated;
drop policy if exists dm_state_read on public.dm_state;
create policy dm_state_read on public.dm_state for select to authenticated using (public.is_member() and auth.uid() in (owner, peer));

create or replace function public.dm_send2(p_to uuid, p_id text, p_text text, p_kind text, p_media text, p_reply text, p_meta jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); lo uuid; hi uuid;
begin
  if not public.is_member() or not exists (select 1 from public.members where id = p_to and status = 'approved') then raise exception 'members only'; end if;
  if not public.can_interact(me, p_to) or me = p_to then raise exception 'ask a mutual friend for an introduction first'; end if;
  lo := least(me, p_to); hi := greatest(me, p_to);
  if coalesce(p_kind, 'text') not in ('text', 'image', 'voice', 'sticker', 'share') then raise exception 'bad kind'; end if;
  if p_media is not null and (p_media not like 'dmx/' || me::text || '/' || lo::text || '_' || hi::text || '/%' or p_media ~ '\.\.') then raise exception 'bad media path'; end if;
  if p_kind in ('image', 'voice') and p_media is null then raise exception 'media missing'; end if;
  if p_kind = 'sticker' and coalesce(p_meta ->> 'sticker', '') !~ '^[a-z0-9-]{1,32}$' then raise exception 'bad sticker'; end if;
  if p_reply is not null and not exists (select 1 from public.dms where id = p_reply and a = lo and b = hi) then raise exception 'bad reply'; end if;
  if p_meta is not null and (jsonb_typeof(p_meta) <> 'object' or char_length(p_meta::text) > 1000) then raise exception 'bad meta'; end if;
  insert into public.dms (id, a, b, author, text, kind, media, reply_to, meta)
  values (p_id, lo, hi, me, left(trim(coalesce(p_text, '')), 2000), coalesce(p_kind, 'text'), p_media, p_reply, coalesce(p_meta, '{}'::jsonb));
  insert into public.dm_state (owner, peer, last_read, typing_at) values (me, p_to, now(), null)
    on conflict (owner, peer) do update set last_read = now(), typing_at = null;
end $$;
create or replace function public.dm_edit(p_id text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(trim(coalesce(p_text, ''))) = 0 then raise exception 'empty'; end if;
  update public.dms set text = left(trim(p_text), 2000), edited_at = now()
   where id = p_id and author = auth.uid() and kind = 'text' and not deleted and created_at > now() - interval '15 minutes';
  if not found then raise exception 'you can only edit your own text messages for 15 minutes'; end if;
end $$;
create or replace function public.dm_unsend(p_id text) returns text
language plpgsql security definer set search_path = public as $$
declare m text;
begin
  select media into m from public.dms where id = p_id and author = auth.uid();
  if not found then raise exception 'not yours'; end if;
  update public.dms set deleted = true, text = '', media = null, meta = '{}'::jsonb where id = p_id;
  delete from public.dm_reactions where msg = p_id;
  return m; -- the client removes the file from storage (only the author can)
end $$;
create or replace function public.dm_react(p_id text, p_emoji text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() or not exists (select 1 from public.dms d where d.id = p_id and auth.uid() in (d.a, d.b) and not d.deleted) then raise exception 'not found'; end if;
  if p_emoji is null or p_emoji = '' then delete from public.dm_reactions where msg = p_id and member = auth.uid(); return; end if;
  if char_length(p_emoji) > 8 then raise exception 'bad emoji'; end if;
  insert into public.dm_reactions (msg, member, emoji) values (p_id, auth.uid(), p_emoji)
    on conflict (msg, member) do update set emoji = excluded.emoji, created_at = now();
end $$;
create or replace function public.dm_mark(p_peer uuid, p_typing boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() or not public.can_interact(auth.uid(), p_peer) then return; end if;
  insert into public.dm_state (owner, peer, last_read, typing_at) values (auth.uid(), p_peer, case when p_typing then null else now() end, case when p_typing then now() else null end)
  on conflict (owner, peer) do update set last_read = case when p_typing then public.dm_state.last_read else now() end, typing_at = case when p_typing then now() else null end;
end $$;
do $$ declare f text; begin
  foreach f in array array['dm_send2(uuid, text, text, text, text, text, jsonb)', 'dm_edit(text, text)', 'dm_unsend(text)', 'dm_react(text, text)', 'dm_mark(uuid, boolean)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated';
  end loop; end $$;

-- DM attachments live under dmx/<author>/<lowId>_<highId>/file. Only the two people in that chat can read them.
drop policy if exists ic_media_insert on storage.objects;
create policy ic_media_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'media' and public.is_member() and (storage.foldername(name))[1] in ('m', 'diary', 'dmx') and (storage.foldername(name))[2] = auth.uid()::text
  and ((storage.foldername(name))[1] <> 'dmx' or public.can_reach((case when split_part((storage.foldername(name))[3], '_', 1) = auth.uid()::text then split_part((storage.foldername(name))[3], '_', 2) else split_part((storage.foldername(name))[3], '_', 1) end)::uuid)));
drop policy if exists ic_dm_media_read on storage.objects;
create policy ic_dm_media_read on storage.objects for select to authenticated using (
  bucket_id = 'media' and (storage.foldername(name))[1] = 'dmx' and public.is_member()
  and auth.uid()::text in (split_part((storage.foldername(name))[3], '_', 1), split_part((storage.foldername(name))[3], '_', 2)));

-- live updates (Realtime still applies the read policies above)
do $$ declare t text; begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['dms', 'dm_reactions', 'dm_state'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if; end $$;

-- ============ 3. Shardbound Saga saves (the pixel RPG) ============
create table if not exists public.rpg_saves (
  owner uuid primary key references public.members(id) on delete cascade,
  data jsonb not null,
  level int not null default 1,
  bosses int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.rpg_saves enable row level security;
revoke all on public.rpg_saves from anon, authenticated;
grant select on public.rpg_saves to authenticated;
drop policy if exists rpg_saves_read on public.rpg_saves;
create policy rpg_saves_read on public.rpg_saves for select to authenticated using (public.is_member() and (owner = auth.uid() or public.can_reach(owner)));
create or replace function public.rpg_save(p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or char_length(p_data::text) > 60000 then raise exception 'bad save'; end if;
  insert into public.rpg_saves (owner, data, level, bosses, updated_at)
  values (auth.uid(), p_data, least(99, greatest(1, coalesce((p_data ->> 'lv')::int, 1))), least(10, greatest(0, coalesce(jsonb_array_length(p_data -> 'beat'), 0))), now())
  on conflict (owner) do update set data = excluded.data, level = excluded.level, bosses = excluded.bosses, updated_at = now();
exception when invalid_text_representation then raise exception 'bad save';
end $$;
revoke all on function public.rpg_save(jsonb) from public, anon;
grant execute on function public.rpg_save(jsonb) to authenticated;

-- self-check
select 'v040 ok' as status,
  (select count(*) from pg_policies where schemaname = 'public' and tablename in ('profile_extras', 'dm_reactions', 'dm_state', 'rpg_saves')) as policies;
