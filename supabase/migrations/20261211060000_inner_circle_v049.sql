-- The Inner Circle 0.4.9. NOT applied. SIC applies this once in the Supabase SQL Editor.
-- REQUIRES 0.4.8 FIRST: 20261211050000_inner_circle_v048.sql must already be applied (family_*, karaoke_songs, vault bucket).
-- Safe to run twice (create if not exists / create or replace / drop policy if exists).
-- Adds: server-side room decor + room visiting with owner privacy, Pets & Kids profile photos + per-post photo privacy in storage,
-- Karaoke: only the song owner edits the song; claiming a part and saving a take go through security-definer functions.
-- No location data is stored anywhere.

-- ================= rooms: decor saved per member, visit rules set by the owner =================
create table if not exists public.room_decor (
  member uuid primary key default auth.uid() references public.members(id) on delete cascade,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) <= 24 and pg_column_size(items) < 8000),
  vis text not null default 'friends' check (vis in ('private', 'squad', 'friends', 'fof', 'circle')),
  updated_at timestamptz not null default now()
);
alter table public.room_decor enable row level security;

-- friends-of-friends: the viewer and the owner share at least one friend (same links table as the friend list)
create or replace function public.is_fof(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.links l1 join public.links l2
    on (case when l1.a = x then l1.b else l1.a end) = (case when l2.a = y then l2.b else l2.a end)
    where (l1.a = x or l1.b = x) and (l2.a = y or l2.b = y)) $$;
create or replace function public.room_can_visit(p_owner uuid, p_vis text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member() and (
    p_owner = auth.uid()
    or p_vis = 'circle'
    or (p_vis = 'squad' and exists (select 1 from public.squadmates s where s.owner = p_owner and s.mate = auth.uid()))
    or (p_vis in ('friends', 'fof') and public.is_friend(auth.uid(), p_owner))
    or (p_vis = 'fof' and public.is_fof(auth.uid(), p_owner))) $$;
revoke all on function public.is_fof(uuid, uuid), public.room_can_visit(uuid, text) from public, anon;
grant execute on function public.room_can_visit(uuid, text) to authenticated;

create or replace function public.room_items_ok(p jsonb) returns boolean language sql immutable as $$
  select jsonb_typeof(p) = 'array' and not exists (select 1 from jsonb_array_elements(p) e where
    jsonb_typeof(e) <> 'object' or (e ->> 'k') !~ '^[a-z0-9]{2,16}$'
    or jsonb_typeof(e -> 'x') <> 'number' or jsonb_typeof(e -> 'y') <> 'number'
    or (e ->> 'x')::numeric not between 0 and 100 or (e ->> 'y')::numeric not between 0 and 100
    or (e ? 's' and (jsonb_typeof(e -> 's') <> 'number' or (e ->> 's')::numeric not between 0.5 and 2))
    or (e ? 'f' and jsonb_typeof(e -> 'f') <> 'boolean')) $$;

drop policy if exists room_read on public.room_decor;
drop policy if exists room_insert on public.room_decor;
drop policy if exists room_update on public.room_decor;
drop policy if exists room_delete on public.room_decor;
create policy room_read on public.room_decor for select to authenticated using (public.room_can_visit(member, vis));
create policy room_insert on public.room_decor for insert to authenticated with check (public.is_member() and member = auth.uid() and public.room_items_ok(items));
create policy room_update on public.room_decor for update to authenticated using (member = auth.uid()) with check (member = auth.uid() and public.room_items_ok(items));
create policy room_delete on public.room_decor for delete to authenticated using (member = auth.uid());

-- ================= Pets & Kids: profile photo + photo privacy that follows each post =================
alter table public.family_profiles add column if not exists photo_path text;
do $$ begin
  alter table public.family_profiles add constraint family_profiles_photo_chk check (photo_path is null or photo_path like 'fam/' || id::text || '/%');
exception when duplicate_object then null; end $$;

-- can the caller read this vault file? profile photos follow the profile; post photos follow the post's own privacy.
create or replace function public.fam_file_ok(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member() and (
    public.fam_is_owner(public._uuid_or_null(split_part(p_name, '/', 2)))
    or exists (select 1 from public.family_profiles f where f.photo_path = p_name and public.fam_vis_ok(f.owners, f.vis))
    or exists (select 1 from public.family_posts q where q.photo_path = p_name and public.fam_post_ok(q.profile_id, q.vis))) $$;
-- karaoke files: viewers read; the song and the mix are written only by the song owner; a take only by its singer
create or replace function public.kar_file_write_ok(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (select 1 from public.karaoke_songs k where k.id = public._uuid_or_null(split_part(p_name, '/', 2)) and public.kar_can_see(k.id) and (
    k.created_by = auth.uid() or split_part(p_name, '/', 3) ~ ('^p[0-9]{1,4}-' || auth.uid()::text || '$'))) $$;
revoke all on function public.fam_file_ok(text), public.kar_file_write_ok(text) from public, anon;
grant execute on function public.fam_file_ok(text), public.kar_file_write_ok(text) to authenticated;

drop policy if exists ic_vault_read on storage.objects;
drop policy if exists ic_vault_insert on storage.objects;
create policy ic_vault_read on storage.objects for select to authenticated using (
  bucket_id = 'vault' and (
    (split_part(name, '/', 1) = 'fam' and public.fam_file_ok(name))
    or (split_part(name, '/', 1) = 'kar' and public.kar_can_see(public._uuid_or_null(split_part(name, '/', 2))))));
create policy ic_vault_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'vault' and (
    (split_part(name, '/', 1) = 'fam' and public.fam_is_owner(public._uuid_or_null(split_part(name, '/', 2))))
    or (split_part(name, '/', 1) = 'kar' and public.kar_file_write_ok(name))));

-- ================= Karaoke: owner-only edits, claim + take through functions =================
drop policy if exists kar_update on public.karaoke_songs;
create policy kar_update on public.karaoke_songs for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());

-- claim a part (open parts only; in "random" songs a part is already assigned). Returns the updated song data.
create or replace function public.kar_claim(p_song uuid, p_part int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k public.karaoke_songs; me uuid := auth.uid(); pt jsonb;
begin
  if not public.is_member() or not public.kar_can_see(p_song) then raise exception 'not allowed'; end if;
  select * into k from public.karaoke_songs where id = p_song for update;
  pt := k.data -> 'parts' -> p_part;
  if pt is null or jsonb_typeof(pt) <> 'object' then raise exception 'no such part'; end if;
  if coalesce(pt ->> 'who', '') not in ('', me::text) then raise exception 'part already taken'; end if;
  if k.data ->> 'mode' = 'random' and coalesce(pt ->> 'who', '') = '' and k.created_by <> me then raise exception 'parts are assigned in this song'; end if;
  k.data := jsonb_set(k.data, array['parts', p_part::text, 'who'], to_jsonb(me::text));
  update public.karaoke_songs set data = k.data, updated_at = now() where id = p_song;
  return k.data;
end $$;
-- give up my claim (only if no take yet)
create or replace function public.kar_unclaim(p_song uuid, p_part int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k public.karaoke_songs; me uuid := auth.uid(); pt jsonb;
begin
  if not public.is_member() or not public.kar_can_see(p_song) then raise exception 'not allowed'; end if;
  select * into k from public.karaoke_songs where id = p_song for update;
  pt := k.data -> 'parts' -> p_part;
  if pt is null or coalesce(pt ->> 'who', '') <> me::text then raise exception 'not your part'; end if;
  if k.data ->> 'mode' = 'random' then raise exception 'parts are assigned in this song'; end if;
  k.data := jsonb_set(jsonb_set(k.data, array['parts', p_part::text, 'who'], 'null'::jsonb), array['parts', p_part::text, 'take'], 'null'::jsonb);
  update public.karaoke_songs set data = k.data, updated_at = now() where id = p_song;
  return k.data;
end $$;
-- save my take for a part I hold (claims an open part on the way). p_fx = vocal effect preset name.
create or replace function public.kar_take(p_song uuid, p_part int, p_path text, p_fx text default 'dry') returns jsonb
language plpgsql security definer set search_path = public as $$
declare k public.karaoke_songs; me uuid := auth.uid(); pt jsonb;
begin
  if not public.is_member() or not public.kar_can_see(p_song) then raise exception 'not allowed'; end if;
  if p_path is distinct from ('kar/' || p_song::text || '/p' || p_part::text || '-' || me::text) then raise exception 'bad take path'; end if;
  if coalesce(p_fx, 'dry') not in ('dry', 'room', 'hall', 'echo', 'radio', 'stadium') then raise exception 'bad effect'; end if;
  select * into k from public.karaoke_songs where id = p_song for update;
  pt := k.data -> 'parts' -> p_part;
  if pt is null or jsonb_typeof(pt) <> 'object' then raise exception 'no such part'; end if;
  if coalesce(pt ->> 'who', '') not in ('', me::text) then raise exception 'part already taken'; end if;
  if k.data ->> 'mode' = 'random' and coalesce(pt ->> 'who', '') = '' and k.created_by <> me then raise exception 'parts are assigned in this song'; end if;
  pt := pt || jsonb_build_object('who', me::text, 'take', p_path, 'fx', coalesce(p_fx, 'dry'), 'at', extract(epoch from now())::bigint);
  k.data := jsonb_set(k.data, array['parts', p_part::text], pt);
  update public.karaoke_songs set data = k.data, updated_at = now() where id = p_song;
  return k.data;
end $$;
revoke all on function public.kar_claim(uuid, int), public.kar_unclaim(uuid, int), public.kar_take(uuid, int, text, text) from public, anon;
grant execute on function public.kar_claim(uuid, int), public.kar_unclaim(uuid, int), public.kar_take(uuid, int, text, text) to authenticated;
