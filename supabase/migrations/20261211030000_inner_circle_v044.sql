-- The Inner Circle 0.4.4: Fred's music uploads (private storage), song requests, per-member song choice + order.
-- Run once in the Supabase SQL Editor AFTER v043. Safe to re-run. The site works without it (uploads/requests show "switches on after the next server update").
--
-- What it does
--  * Private storage bucket "music" (public = false, 25 MB per file, audio types only).
--      - read:   approved members only (is_member()). Files are played through short-lived signed URLs; there is no public URL.
--      - write:  admin only (is_admin()) for insert, update and delete. The client's hidden buttons are cosmetic; this is what enforces "only Fred uploads".
--  * music_tracks: the shared library Fred uploads. Members read; only the admin inserts, edits or deletes.
--  * music_requests: song / playlist requests (a link or text, up to 300 chars). A member sees and removes only their own; the admin sees and removes all.
--      A trigger caps each member at 15 requests (the admin included), so the limit holds even if someone calls the API directly.
--  * music_prefs: each member's chosen songs, play order, play mode and volume (own row only), so the choice follows them across devices.
--  * music_caps(): tells the site this migration is applied (the site uses it to switch the new features on).
--  * 0.4.5 note: members' OWN audio (their mix and profile song) is NOT in this bucket. It stays in the existing private "media" bucket under m/<member id>/, with the existing policies (a member adds and deletes only their own files; readable by approved connected members), as in 0.4.3. So this file needs no change to bring member uploads back; the "music" bucket stays admin-write for Fred's shared tracks only.
--  Nothing here changes existing tables, the "media" bucket, or any existing policy.

-- ---------- storage bucket ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('music', 'music', false, 26214400, array['audio/mpeg','audio/mp3','audio/ogg','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/webm'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists ic_music_read on storage.objects;
drop policy if exists ic_music_insert on storage.objects;
drop policy if exists ic_music_update on storage.objects;
drop policy if exists ic_music_delete on storage.objects;
create policy ic_music_read   on storage.objects for select to authenticated using (bucket_id = 'music' and public.is_member());
create policy ic_music_insert on storage.objects for insert to authenticated with check (bucket_id = 'music' and public.is_admin() and (storage.foldername(name))[1] = 'lib');
create policy ic_music_update on storage.objects for update to authenticated using (bucket_id = 'music' and public.is_admin()) with check (bucket_id = 'music' and public.is_admin());
create policy ic_music_delete on storage.objects for delete to authenticated using (bucket_id = 'music' and public.is_admin());

-- ---------- Fred's library ----------
create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  path text not null unique check (path like 'lib/%'),
  size_bytes integer check (size_bytes is null or size_bytes between 1 and 26214400),
  created_by uuid not null default auth.uid() references public.members(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.music_tracks enable row level security;
revoke all on public.music_tracks from anon, authenticated;
grant select, insert, update, delete on public.music_tracks to authenticated;
drop policy if exists mt_read on public.music_tracks;
drop policy if exists mt_ins on public.music_tracks;
drop policy if exists mt_upd on public.music_tracks;
drop policy if exists mt_del on public.music_tracks;
create policy mt_read on public.music_tracks for select to authenticated using (public.is_member());
create policy mt_ins  on public.music_tracks for insert to authenticated with check (public.is_admin() and created_by = auth.uid());
create policy mt_upd  on public.music_tracks for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy mt_del  on public.music_tracks for delete to authenticated using (public.is_admin());

-- ---------- song requests ----------
create table if not exists public.music_requests (
  id uuid primary key default gen_random_uuid(),
  member uuid not null default auth.uid() references public.members(id) on delete cascade,
  kind text not null default 'text' check (kind in ('link', 'text')),
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists music_requests_member_idx on public.music_requests (member, created_at);
alter table public.music_requests enable row level security;
revoke all on public.music_requests from anon, authenticated;
grant select, insert, delete on public.music_requests to authenticated;
drop policy if exists mr_read on public.music_requests;
drop policy if exists mr_ins on public.music_requests;
drop policy if exists mr_del on public.music_requests;
create policy mr_read on public.music_requests for select to authenticated using (public.is_member() and (member = auth.uid() or public.is_admin()));
create policy mr_ins  on public.music_requests for insert to authenticated with check (public.is_member() and member = auth.uid());
create policy mr_del  on public.music_requests for delete to authenticated using (public.is_member() and (member = auth.uid() or public.is_admin()));

create or replace function public.music_requests_cap() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.music_requests where member = new.member) >= 15 then
    raise exception 'You can request up to 15 songs. Remove one first.' using errcode = 'P0001';
  end if;
  if new.kind = 'link' and new.body !~* '^https?://' then new.kind := 'text'; end if;
  return new;
end $$;
drop trigger if exists music_requests_cap_t on public.music_requests;
create trigger music_requests_cap_t before insert on public.music_requests for each row execute function public.music_requests_cap();

-- ---------- each member's song choice + order ----------
create table if not exists public.music_prefs (
  member uuid primary key default auth.uid() references public.members(id) on delete cascade,
  songs jsonb not null default '[]'::jsonb check (jsonb_typeof(songs) = 'array' and jsonb_array_length(songs) <= 200),
  mode text not null default 'shuffle' check (mode in ('one', 'order', 'shuffle')),
  volume numeric not null default 0.7 check (volume between 0 and 1),
  updated_at timestamptz not null default now()
);
alter table public.music_prefs enable row level security;
revoke all on public.music_prefs from anon, authenticated;
grant select, insert, update on public.music_prefs to authenticated;
drop policy if exists mp_read on public.music_prefs;
drop policy if exists mp_ins on public.music_prefs;
drop policy if exists mp_upd on public.music_prefs;
create policy mp_read on public.music_prefs for select to authenticated using (public.is_member() and member = auth.uid());
create policy mp_ins  on public.music_prefs for insert to authenticated with check (public.is_member() and member = auth.uid());
create policy mp_upd  on public.music_prefs for update to authenticated using (public.is_member() and member = auth.uid()) with check (public.is_member() and member = auth.uid());

-- ---------- feature detection ----------
create or replace function public.music_caps() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('v', 44, 'member', public.is_member(), 'admin', public.is_admin());
$$;
revoke all on function public.music_caps() from public, anon;
grant execute on function public.music_caps() to authenticated;

-- Check: new SELECT policies must gate on approved membership.
do $chk$ declare r record; begin
  for r in select tablename, policyname, qual from pg_policies where (schemaname = 'public' and tablename in ('music_tracks','music_requests','music_prefs'))
    or (schemaname = 'storage' and policyname like 'ic_music_%') loop
    if r.qual is not null and r.qual !~ '(is_member|is_admin)' and r.policyname !~ '(ins)' then raise notice 'REVIEW: policy %.% does not call is_member()/is_admin(): %', r.tablename, r.policyname, left(r.qual, 160); end if;
  end loop;
end $chk$;
