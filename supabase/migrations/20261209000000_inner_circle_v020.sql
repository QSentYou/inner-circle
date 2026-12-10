-- The Inner Circle 0.2.0 — schema, row-level security, invite RPCs, storage policies.
-- Paste the whole file into Supabase Dashboard > SQL Editor > New query > Run. Safe to re-run (idempotent where practical).
-- No secrets in this file.

create extension if not exists pgcrypto;

-- ============ tables ============
create table if not exists public.members (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'New Agent' check (char_length(name) between 1 and 40),
  handle text not null check (handle ~ '^[A-Za-z0-9_]{2,24}$'),
  role text not null default 'member' check (role in ('admin','member')),
  status text not null default 'pending' check (status in ('pending','approved')),
  bio text not null default '' check (char_length(bio) <= 300),
  mood text not null default '' check (char_length(mood) <= 40),
  accent text not null default '#9ad1ff' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  avatar text check (avatar is null or (char_length(avatar) <= 200000 and avatar like 'data:image/%')),
  socials jsonb not null default '{}'::jsonb check (jsonb_typeof(socials) = 'object' and char_length(socials::text) <= 4000),
  star_x int not null default 0,
  star_y int not null default 0,
  created_at timestamptz not null default now()
);
create unique index if not exists members_handle_lower on public.members (lower(handle));

create table if not exists public.invites (
  code text primary key check (code ~ '^[A-Z0-9-]{6,24}$'),
  note text not null default '' check (char_length(note) <= 40),
  state text not null default 'active' check (state in ('active','used','revoked')),
  created_by uuid references public.members(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  used_by uuid references public.members(id) on delete set null,
  used_at timestamptz
);

create table if not exists public.links (
  a uuid not null references public.members(id) on delete cascade,
  b uuid not null references public.members(id) on delete cascade,
  primary key (a, b)
);

create table if not exists public.albums (
  id text primary key check (char_length(id) <= 40),
  name text not null check (char_length(name) between 1 and 40),
  created_by uuid references public.members(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
insert into public.albums (id, name, created_by) values ('a-roll','Camera Roll',null), ('a-feed','From the Feed',null) on conflict do nothing;

create table if not exists public.photos (
  id text primary key check (char_length(id) <= 40),
  album text references public.albums(id) on delete set null,
  author uuid not null default auth.uid() references public.members(id) on delete cascade,
  blob text not null check (char_length(blob) <= 200),
  thumb text check (char_length(thumb) <= 200),
  w int, h int,
  caption text not null default '' check (char_length(caption) <= 300),
  tags jsonb not null default '[]'::jsonb,
  reactions jsonb not null default '{}'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  fav uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id text primary key check (char_length(id) <= 40),
  author uuid not null default auth.uid() references public.members(id) on delete cascade,
  text text not null default '' check (char_length(text) <= 5000),
  link text not null default '' check (link = '' or (link ~* '^https?://' and char_length(link) <= 2000)),
  photos text[] not null default '{}',
  video jsonb,
  tags uuid[] not null default '{}',
  reactions jsonb not null default '{}'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.chat (
  id text primary key check (char_length(id) <= 40),
  author uuid not null default auth.uid() references public.members(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.asks (
  id text primary key check (char_length(id) <= 40),
  author uuid not null default auth.uid() references public.members(id) on delete cascade,
  q text not null check (char_length(q) between 1 and 2000),
  votes uuid[] not null default '{}',
  solved boolean not null default false,
  answers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.diary (
  id text primary key check (char_length(id) <= 40),
  owner uuid not null default auth.uid() references public.members(id) on delete cascade,
  title text not null default '' check (char_length(title) <= 120),
  html text not null default '' check (char_length(html) <= 100000),
  mood text not null default '' check (char_length(mood) <= 40),
  tags text[] not null default '{}',
  date date not null default current_date,
  visibility text not null default 'private' check (visibility in ('private','chosen','all')),
  shared_with uuid[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','published')),
  pinned boolean not null default false,
  media jsonb not null default '[]'::jsonb,
  reactions jsonb not null default '{}'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============ helpers ============
create or replace function public.is_member() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where id = auth.uid() and status = 'approved');
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where id = auth.uid() and status = 'approved' and role = 'admin');
$$;
create or replace function public.can_read_diary(p_id text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.diary d where d.id = p_id and (d.owner = auth.uid() or (public.is_member() and d.status = 'published' and (d.visibility = 'all' or (d.visibility = 'chosen' and auth.uid() = any(d.shared_with))))));
$$;

-- ============ privileges ============
revoke all on public.members, public.invites, public.links, public.albums, public.photos, public.posts, public.chat, public.asks, public.diary from anon, authenticated;
grant select on public.members, public.links, public.albums, public.photos, public.posts, public.chat, public.asks, public.diary, public.invites to authenticated;
grant update (name, handle, bio, mood, accent, avatar, socials) on public.members to authenticated;
grant insert (code, note) on public.invites to authenticated;
grant update (state) on public.invites to authenticated;
grant insert (id, name) on public.albums to authenticated;
grant insert (id, album, blob, thumb, w, h, caption, tags) on public.photos to authenticated;
grant update (caption, album) on public.photos to authenticated;
grant delete on public.photos, public.posts, public.chat, public.asks, public.diary to authenticated;
grant insert (id, text, link, photos, video, tags) on public.posts to authenticated;
grant insert (id, text) on public.chat to authenticated;
grant insert (id, q) on public.asks to authenticated;
grant update (solved) on public.asks to authenticated;
grant insert (id, title, html, mood, tags, date, visibility, shared_with, status, pinned, media) on public.diary to authenticated;
grant update (title, html, mood, tags, date, visibility, shared_with, status, pinned, media, updated_at) on public.diary to authenticated;

-- ============ row-level security ============
alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.links enable row level security;
alter table public.albums enable row level security;
alter table public.photos enable row level security;
alter table public.posts enable row level security;
alter table public.chat enable row level security;
alter table public.asks enable row level security;
alter table public.diary enable row level security;

do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' and tablename in ('members','invites','links','albums','photos','posts','chat','asks','diary') loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- members: approved members see everyone; a pending user sees only their own row.
create policy members_read on public.members for select to authenticated using (public.is_member() or id = auth.uid());
create policy members_update_self on public.members for update to authenticated using (id = auth.uid() and public.is_member()) with check (id = auth.uid());
-- invites: admin only (redeeming goes through redeem_invite()).
create policy invites_admin_read on public.invites for select to authenticated using (public.is_admin());
create policy invites_admin_insert on public.invites for insert to authenticated with check (public.is_admin() and state = 'active');
create policy invites_admin_revoke on public.invites for update to authenticated using (public.is_admin() and state = 'active') with check (state = 'revoked');
-- links / albums
create policy links_read on public.links for select to authenticated using (public.is_member());
create policy albums_read on public.albums for select to authenticated using (public.is_member());
create policy albums_insert on public.albums for insert to authenticated with check (public.is_member());
-- photos
create policy photos_read on public.photos for select to authenticated using (public.is_member());
create policy photos_insert on public.photos for insert to authenticated with check (public.is_member() and author = auth.uid());
create policy photos_update on public.photos for update to authenticated using (public.is_member() and (author = auth.uid() or public.is_admin()));
create policy photos_delete on public.photos for delete to authenticated using (public.is_member() and (author = auth.uid() or public.is_admin()));
-- posts
create policy posts_read on public.posts for select to authenticated using (public.is_member());
create policy posts_insert on public.posts for insert to authenticated with check (public.is_member() and author = auth.uid());
create policy posts_delete on public.posts for delete to authenticated using (public.is_member() and (author = auth.uid() or public.is_admin()));
-- chat
create policy chat_read on public.chat for select to authenticated using (public.is_member());
create policy chat_insert on public.chat for insert to authenticated with check (public.is_member() and author = auth.uid());
create policy chat_delete on public.chat for delete to authenticated using (public.is_member() and (author = auth.uid() or public.is_admin()));
-- asks
create policy asks_read on public.asks for select to authenticated using (public.is_member());
create policy asks_insert on public.asks for insert to authenticated with check (public.is_member() and author = auth.uid());
create policy asks_update on public.asks for update to authenticated using (public.is_member() and (author = auth.uid() or public.is_admin()));
create policy asks_delete on public.asks for delete to authenticated using (public.is_member() and (author = auth.uid() or public.is_admin()));
-- diary: enforced per entry.
create policy diary_read on public.diary for select to authenticated using (
  owner = auth.uid() or (public.is_member() and status = 'published' and (visibility = 'all' or (visibility = 'chosen' and auth.uid() = any(shared_with)))));
create policy diary_insert on public.diary for insert to authenticated with check (public.is_member() and owner = auth.uid());
create policy diary_update on public.diary for update to authenticated using (owner = auth.uid() and public.is_member()) with check (owner = auth.uid());
create policy diary_delete on public.diary for delete to authenticated using (owner = auth.uid());

-- ============ RPCs ============
-- Anyone (even signed out) may ask whether a code is currently valid. Does not use it up.
create or replace function public.check_invite(p_code text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.invites where code = upper(trim(p_code)) and state = 'active');
$$;

-- A signed-in user with no member row redeems a code: atomic, single use.
create or replace function public.redeem_invite(p_code text, p_name text, p_handle text) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); inv public.invites%rowtype; h text := p_handle; st text;
begin
  if me is null then raise exception 'not signed in'; end if;
  select status into st from public.members where id = me;
  if found then return st; end if;
  select * into inv from public.invites where code = upper(trim(p_code)) and state = 'active' for update;
  if not found then raise exception 'invite code not valid'; end if;
  if h is null or h !~ '^[A-Za-z0-9_]{2,24}$' then h := 'agent' || substr(replace(me::text, '-', ''), 1, 6); end if;
  while exists (select 1 from public.members where lower(handle) = lower(h)) loop
    h := left(h, 19) || (floor(random() * 90000) + 10000)::int::text;
  end loop;
  insert into public.members (id, name, handle, status, star_x, star_y)
    values (me, left(coalesce(nullif(trim(p_name), ''), 'New Agent'), 40), h, 'pending', (random() * 500 - 250)::int, (random() * 500 - 250)::int);
  update public.invites set state = 'used', used_by = me, used_at = now() where code = inv.code;
  if inv.created_by is not null then insert into public.links (a, b) values (inv.created_by, me) on conflict do nothing; end if;
  return 'pending';
end $$;

-- Admin: approve or remove a member.
create or replace function public.admin_set_status(p_member uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  if p_member = auth.uid() then raise exception 'cannot change your own status'; end if;
  if p_status = 'approved' then update public.members set status = 'approved' where id = p_member;
  elsif p_status = 'removed' then delete from public.members where id = p_member and role <> 'admin';
  else raise exception 'bad status'; end if;
end $$;

create or replace function public._toggle_react(j jsonb, emoji text, me uuid) returns jsonb language plpgsql immutable as $$
declare arr jsonb := coalesce(j -> emoji, '[]'::jsonb); m jsonb := to_jsonb(me::text);
begin
  if arr @> jsonb_build_array(m) then
    select coalesce(jsonb_agg(x), '[]'::jsonb) into arr from jsonb_array_elements(arr) x where x <> m;
  else arr := arr || jsonb_build_array(m); end if;
  return coalesce(j, '{}'::jsonb) || jsonb_build_object(emoji, arr);
end $$;

-- Reactions, comments, favorites, votes, answers and photo tags: any member who can read the row may add their own.
create or replace function public.social(p_table text, p_id text, p_op text, p_arg text default null) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); c jsonb; n int := 0;
begin
  if not public.is_member() then raise exception 'members only'; end if;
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

revoke all on function public.check_invite(text), public.redeem_invite(text, text, text), public.admin_set_status(uuid, text), public.social(text, text, text, text), public.is_member(), public.is_admin(), public.can_read_diary(text), public._toggle_react(jsonb, text, uuid) from public, anon, authenticated;
grant execute on function public.check_invite(text) to anon, authenticated;
grant execute on function public.redeem_invite(text, text, text), public.admin_set_status(uuid, text), public.social(text, text, text, text), public.is_member(), public.is_admin(), public.can_read_diary(text) to authenticated;

-- ============ storage (private bucket "media") ============
-- Paths: m/<uid>/<file>  and  diary/<uid>/<entry-id>/<file>
insert into storage.buckets (id, name, public, file_size_limit) values ('media', 'media', false, 52428800) on conflict (id) do update set public = false;
drop policy if exists ic_media_read on storage.objects;
drop policy if exists ic_media_insert on storage.objects;
drop policy if exists ic_media_delete on storage.objects;
create policy ic_media_read on storage.objects for select to authenticated using (
  bucket_id = 'media' and (
    (storage.foldername(name))[2] = auth.uid()::text
    or (public.is_member() and (storage.foldername(name))[1] = 'm')
    or ((storage.foldername(name))[1] = 'diary' and public.can_read_diary((storage.foldername(name))[3]))));
create policy ic_media_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'media' and public.is_member() and (storage.foldername(name))[1] in ('m', 'diary') and (storage.foldername(name))[2] = auth.uid()::text);
create policy ic_media_delete on storage.objects for delete to authenticated using (
  bucket_id = 'media' and ((storage.foldername(name))[2] = auth.uid()::text or public.is_admin()));
