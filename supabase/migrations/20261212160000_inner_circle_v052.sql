-- Inner Circle 0.5.2 (v052). Run AFTER v051. Safe to run twice.
-- 1) Open interaction: any two approved members may message each other, send friend requests and play together,
--    with no friendship or introduction first. Content VISIBILITY is unchanged: posts, photos, chat history, diary,
--    real names (cover), friend lists (friends-of-friends sharing) and room privacy still use can_reach / can_interact.
-- 2) @mentions: a private notification row for the tagged member.
-- 3) Videos: the private media bucket keeps its 50 MB per-file cap and only accepts image, video and audio types.

-- ============ 1. open interaction ============
create or replace function public.can_message(x uuid, y uuid) returns boolean language sql stable security definer set search_path = public as $$
  select x is not null and y is not null and x <> y
     and exists (select 1 from public.members where id = x and status = 'approved')
     and exists (select 1 from public.members where id = y and status = 'approved');
$$;
revoke all on function public.can_message(uuid, uuid) from public, anon;
grant execute on function public.can_message(uuid, uuid) to authenticated;

-- Swap the interaction check inside the messaging, friend-request and game functions only (idempotent: once swapped,
-- the text no longer contains can_interact and the replace is a no-op).
do $$ declare f regprocedure; d text; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('dm_send', 'dm_send2', 'dm_mark', 'friend_add', 'game_create', 'game_join') loop
    d := pg_get_functiondef(f);
    if position('public.can_interact(' in d) > 0 then execute replace(d, 'public.can_interact(', 'public.can_message('); end if;
  end loop;
end $$;

-- DM attachments: either person in the chat may upload, no friendship needed; reads stay limited to the two people.
drop policy if exists ic_media_insert on storage.objects;
create policy ic_media_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'media' and public.is_member() and (storage.foldername(name))[1] in ('m', 'diary', 'dmx') and (storage.foldername(name))[2] = auth.uid()::text
  and ((storage.foldername(name))[1] <> 'dmx' or (
    auth.uid()::text in (split_part((storage.foldername(name))[3], '_', 1), split_part((storage.foldername(name))[3], '_', 2))
    and public.can_message(split_part((storage.foldername(name))[3], '_', 1)::uuid, split_part((storage.foldername(name))[3], '_', 2)::uuid))));

-- ============ 2. @mentions ============
create table if not exists public.mentions (
  id text primary key check (char_length(id) between 8 and 64),
  author uuid not null references public.members(id) on delete cascade,
  target uuid not null references public.members(id) on delete cascade,
  kind text not null default 'post' check (kind in ('post', 'caption', 'comment', 'chat', 'dm', 'diary')),
  ref text not null default '' check (char_length(ref) <= 120),
  snippet text not null default '' check (char_length(snippet) <= 160),
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists mentions_target on public.mentions (target, created_at desc);
alter table public.mentions enable row level security;
revoke all on public.mentions from anon, authenticated;
grant select, insert, delete on public.mentions to authenticated;
grant update (seen) on public.mentions to authenticated;
drop policy if exists mentions_read on public.mentions;
drop policy if exists mentions_insert on public.mentions;
drop policy if exists mentions_seen on public.mentions;
drop policy if exists mentions_delete on public.mentions;
create policy mentions_read on public.mentions for select to authenticated using (public.is_member() and auth.uid() in (author, target));
create policy mentions_insert on public.mentions for insert to authenticated with check (public.is_member() and author = auth.uid() and public.can_message(author, target));
create policy mentions_seen on public.mentions for update to authenticated using (public.is_member() and target = auth.uid()) with check (target = auth.uid());
create policy mentions_delete on public.mentions for delete to authenticated using (public.is_member() and auth.uid() in (author, target));

-- ============ 3. video limits in storage ============
update storage.buckets set file_size_limit = 52428800,
  allowed_mime_types = array['image/*','video/*','audio/*']
where id = 'media';

-- DM video messages: allow kind 'video' (safe to run twice)
alter table public.dms drop constraint if exists dms_kind_check;
alter table public.dms add constraint dms_kind_check check (kind in ('text', 'image', 'voice', 'sticker', 'share', 'video'));
