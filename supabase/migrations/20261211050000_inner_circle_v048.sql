-- The Inner Circle 0.4.8. NOT applied. SIC applies this once in the Supabase SQL Editor.
-- Adds: Pets & Kids (profiles, posts, privacy), Idle Karaoke songs, Shardbound drop-in raids + rewards,
-- private "vault" storage bucket (signed URLs only), and the new avatar fields (eyewear, patterns, fit, accent colour).
-- Until it runs, the site says "This switches on after the 0.4.8 database update." and nothing else changes.
-- Every new table has row-level security. No location data is stored anywhere.

-- ================= helpers =================
create or replace function public._uuid_or_null(t text) returns uuid language sql immutable as $$
  select case when t ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then t::uuid else null end $$;

-- ================= Pets & Kids =================
create table if not exists public.family_profiles (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('pet', 'kid')),
  name text not null check (char_length(name) between 1 and 40),
  species text check (species is null or char_length(species) <= 24),
  born date,
  owners uuid[] not null check (cardinality(owners) between 1 and 8),
  vis text not null default 'squad' check (vis in ('owners', 'squad', 'circle')),
  notes jsonb not null default '{}'::jsonb check (pg_column_size(notes) < 4000),
  created_by uuid not null default auth.uid() references public.members(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.family_profiles enable row level security;

create table if not exists public.family_posts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.family_profiles(id) on delete cascade,
  author uuid not null default auth.uid() references public.members(id) on delete cascade,
  body text check (body is null or char_length(body) <= 600),
  photo_path text check (photo_path is null or photo_path like 'fam/%'),
  milestone text check (milestone is null or char_length(milestone) <= 40),
  vis text not null default 'squad' check (vis in ('owners', 'squad', 'circle')),
  height_cm numeric(5,1) check (height_cm is null or height_cm between 0 and 250),
  weight_kg numeric(5,1) check (weight_kg is null or weight_kg between 0 and 200),
  created_at timestamptz not null default now()
);
create index if not exists family_posts_profile on public.family_posts (profile_id, created_at desc);
alter table public.family_posts enable row level security;

-- can the caller see something owned by these owners at this level?
create or replace function public.fam_vis_ok(p_owners uuid[], p_vis text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member() and (
    auth.uid() = any(p_owners)
    or p_vis = 'circle'
    or (p_vis = 'squad' and exists (select 1 from public.squadmates s where s.owner = any(p_owners) and s.mate = auth.uid()))
  ) $$;
create or replace function public.fam_is_owner(p_profile uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (select 1 from public.family_profiles f where f.id = p_profile and auth.uid() = any(f.owners)) $$;
create or replace function public.fam_can_see(p_profile uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.family_profiles f where f.id = p_profile and public.fam_vis_ok(f.owners, f.vis)) $$;
create or replace function public.fam_post_ok(p_profile uuid, p_vis text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.family_profiles f where f.id = p_profile and public.fam_vis_ok(f.owners, f.vis) and public.fam_vis_ok(f.owners, p_vis)) $$;
create or replace function public.fam_owners_ok(p_owners uuid[]) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() = any(p_owners) and not exists (select 1 from unnest(p_owners) o where not exists (select 1 from public.members m where m.id = o and m.status = 'approved')) $$;
revoke all on function public.fam_vis_ok(uuid[], text), public.fam_is_owner(uuid), public.fam_can_see(uuid), public.fam_post_ok(uuid, text), public.fam_owners_ok(uuid[]) from public, anon;
grant execute on function public.fam_vis_ok(uuid[], text), public.fam_is_owner(uuid), public.fam_can_see(uuid), public.fam_post_ok(uuid, text), public.fam_owners_ok(uuid[]) to authenticated;

drop policy if exists fam_read on public.family_profiles;
drop policy if exists fam_insert on public.family_profiles;
drop policy if exists fam_update on public.family_profiles;
drop policy if exists fam_delete on public.family_profiles;
create policy fam_read on public.family_profiles for select to authenticated using (public.fam_vis_ok(owners, vis));
create policy fam_insert on public.family_profiles for insert to authenticated with check (public.is_member() and created_by = auth.uid() and public.fam_owners_ok(owners));
create policy fam_update on public.family_profiles for update to authenticated using (public.is_member() and auth.uid() = any(owners)) with check (public.fam_owners_ok(owners));
create policy fam_delete on public.family_profiles for delete to authenticated using (public.is_member() and (created_by = auth.uid() or auth.uid() = any(owners)));

drop policy if exists famp_read on public.family_posts;
drop policy if exists famp_insert on public.family_posts;
drop policy if exists famp_delete on public.family_posts;
create policy famp_read on public.family_posts for select to authenticated using (public.fam_post_ok(profile_id, vis));
create policy famp_insert on public.family_posts for insert to authenticated with check (author = auth.uid() and public.fam_is_owner(profile_id) and (photo_path is null or photo_path like 'fam/' || profile_id::text || '/%'));
create policy famp_delete on public.family_posts for delete to authenticated using (author = auth.uid() or public.fam_is_owner(profile_id));

-- ================= Idle Karaoke =================
create table if not exists public.karaoke_songs (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references public.members(id) on delete cascade,
  vis text not null default 'circle' check (vis in ('squad', 'circle')),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.karaoke_songs enable row level security;
create or replace function public.kar_can_see(p_song uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (select 1 from public.karaoke_songs k where k.id = p_song and (k.vis = 'circle' or k.created_by = auth.uid()
    or exists (select 1 from public.squadmates s where s.owner = k.created_by and s.mate = auth.uid()))) $$;
revoke all on function public.kar_can_see(uuid) from public, anon;
grant execute on function public.kar_can_see(uuid) to authenticated;
drop policy if exists kar_read on public.karaoke_songs;
drop policy if exists kar_insert on public.karaoke_songs;
drop policy if exists kar_update on public.karaoke_songs;
drop policy if exists kar_delete on public.karaoke_songs;
create policy kar_read on public.karaoke_songs for select to authenticated using (public.kar_can_see(id));
create policy kar_insert on public.karaoke_songs for insert to authenticated with check (public.is_member() and created_by = auth.uid());
-- singers who can see a song can claim parts and save their take (the part list lives in data)
create policy kar_update on public.karaoke_songs for update to authenticated using (public.kar_can_see(id)) with check (public.is_member());
create policy kar_delete on public.karaoke_songs for delete to authenticated using (created_by = auth.uid() or public.is_admin());

-- ================= Shardbound Saga: drop-in raids (no turns, nobody waits) + rewards =================
create table if not exists public.saga_raids (
  id uuid primary key default gen_random_uuid(),
  boss text not null check (boss ~ '^[a-z]{2,20}$'),
  max_hp int not null check (max_hp between 100 and 100000),
  hp int not null,
  party uuid[] not null default '{}' check (cardinality(party) <= 6),
  dmg jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
alter table public.saga_raids enable row level security;
create table if not exists public.saga_rewards (
  member uuid not null references public.members(id) on delete cascade,
  reward text not null check (reward ~ '^[a-z]{2,24}$'),
  got_at timestamptz not null default now(),
  primary key (member, reward)
);
alter table public.saga_rewards enable row level security;
drop policy if exists raid_read on public.saga_raids;
drop policy if exists rew_read on public.saga_rewards;
create policy raid_read on public.saga_raids for select to authenticated using (public.is_member());
create policy rew_read on public.saga_rewards for select to authenticated using (public.is_member());
-- writes only through these functions
create or replace function public.saga_raid_open(p_boss text, p_hp int) returns uuid
language plpgsql security definer set search_path = public as $$
declare r uuid;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  select id into r from public.saga_raids where boss = p_boss and ended_at is null and cardinality(party) < 6 order by created_at desc limit 1;
  if r is null then insert into public.saga_raids (boss, max_hp, hp) values (p_boss, greatest(100, least(p_hp, 100000)), greatest(100, least(p_hp, 100000))) returning id into r; end if;
  return r;
end $$;
create or replace function public.saga_hit(p_raid uuid, p_dmg int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare x public.saga_raids; d int := greatest(0, least(p_dmg, 120)); me uuid := auth.uid();
begin
  if not public.is_member() then raise exception 'members only'; end if;
  select * into x from public.saga_raids where id = p_raid for update;
  if x.id is null or x.ended_at is not null then raise exception 'raid over'; end if;
  if not (me = any(x.party)) then
    if cardinality(x.party) >= 6 then raise exception 'party full'; end if;
    x.party := x.party || me;
  end if;
  x.hp := greatest(0, x.hp - d);
  x.dmg := jsonb_set(x.dmg, array[me::text], to_jsonb(coalesce((x.dmg ->> me::text)::int, 0) + d));
  update public.saga_raids set party = x.party, hp = x.hp, dmg = x.dmg, ended_at = case when x.hp = 0 then now() else null end where id = p_raid;
  if x.hp = 0 then
    insert into public.saga_rewards (member, reward) select unnest(x.party), 'slayer' || x.boss on conflict do nothing;
    insert into public.saga_rewards (member, reward) select unnest(x.party), case x.boss when 'flameking' then 'crown' when 'voidserpent' then 'wings' else 'goldchain' end on conflict do nothing;
  end if;
  return jsonb_build_object('hp', x.hp, 'party', to_jsonb(x.party), 'dmg', x.dmg);
end $$;
revoke all on function public.saga_raid_open(text, int), public.saga_hit(uuid, int) from public, anon;
grant execute on function public.saga_raid_open(text, int), public.saga_hit(uuid, int) to authenticated;

-- ================= private storage bucket "vault" (pet/kid photos + karaoke audio) =================
insert into storage.buckets (id, name, public, file_size_limit) values ('vault', 'vault', false, 52428800)
  on conflict (id) do update set public = false;
drop policy if exists ic_vault_read on storage.objects;
drop policy if exists ic_vault_insert on storage.objects;
drop policy if exists ic_vault_update on storage.objects;
drop policy if exists ic_vault_delete on storage.objects;
create policy ic_vault_read on storage.objects for select to authenticated using (
  bucket_id = 'vault' and (
    (split_part(name, '/', 1) = 'fam' and public.fam_can_see(public._uuid_or_null(split_part(name, '/', 2))))
    or (split_part(name, '/', 1) = 'kar' and public.kar_can_see(public._uuid_or_null(split_part(name, '/', 2))))));
create policy ic_vault_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'vault' and (
    (split_part(name, '/', 1) = 'fam' and public.fam_is_owner(public._uuid_or_null(split_part(name, '/', 2))))
    or (split_part(name, '/', 1) = 'kar' and public.kar_can_see(public._uuid_or_null(split_part(name, '/', 2))))));
create policy ic_vault_update on storage.objects for update to authenticated using (bucket_id = 'vault' and owner = auth.uid());
create policy ic_vault_delete on storage.objects for delete to authenticated using (bucket_id = 'vault' and owner = auth.uid());

-- ================= avatar: eyewear, patterns, fit, accent colour, 10 new outfits =================
create or replace function public.avatar_save(p_spec jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare u text[]; k text; v jsonb;
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if p_spec is null or jsonb_typeof(p_spec) <> 'object' then raise exception 'bad avatar'; end if;
  for k, v in select * from jsonb_each(p_spec) loop
    if k not in ('skin', 'hair', 'hc', 'shirt', 'item', 'hat', 'extra', 'eyes', 'beard', 'fit', 'glasses', 'tint', 'gc', 'sc', 'pat', 'cut', 'title') then raise exception 'bad avatar field'; end if;
    if k in ('skin', 'hc', 'shirt', 'gc', 'sc') and (jsonb_typeof(v) <> 'number' or (v #>> '{}') !~ '^[0-9]{1,2}$') then raise exception 'bad avatar number'; end if;
    if k = 'hair' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('short', 'long', 'spiky', 'bun', 'mohawk', 'bald', 'afro', 'curly', 'ponytail', 'sidepart', 'braids')) then raise exception 'bad hair'; end if;
    if k = 'eyes' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('dot', 'wide', 'sharp', 'glow', 'shades', 'scar')) then raise exception 'bad eyes'; end if;
    if k = 'beard' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('none', 'stubble', 'mustache', 'goatee', 'beard')) then raise exception 'bad beard'; end if;
    if k = 'fit' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('tee', 'jacket', 'hoodie', 'suit', 'tactical', 'armor', 'bomber', 'flannel', 'varsity', 'trench', 'sweater', 'denim', 'track', 'overalls', 'polo', 'tank')) then raise exception 'bad outfit'; end if;
    if k = 'glasses' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('none', 'aviator', 'wayfarer', 'round', 'cateye', 'clubmaster', 'rect', 'oval', 'square', 'sport', 'shield')) then raise exception 'bad glasses'; end if;
    if k = 'tint' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('clear', 'smoke', 'amber', 'rose', 'ocean', 'emerald', 'mirror', 'sunset')) then raise exception 'bad tint'; end if;
    if k = 'pat' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('none', 'stripes', 'pinstripe', 'plaid', 'camo', 'dots', 'chevron', 'colorblock')) then raise exception 'bad pattern'; end if;
    if k = 'cut' and (jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('regular', 'slim', 'loose')) then raise exception 'bad fit'; end if;
    if k in ('item', 'hat', 'extra', 'title') and (jsonb_typeof(v) <> 'string' or (v #>> '{}') !~ '^[a-z]{2,24}$') then raise exception 'bad item'; end if;
  end loop;
  -- game unlocks stay as before; the 0.4.6 gear is free; Shardbound raid rewards unlock their titles and gear
  u := public._avatar_unlocks(auth.uid()) || array['katana', 'pistol', 'rifle', 'axe', 'staff']
       || coalesce((select array_agg(reward) from public.saga_rewards where member = auth.uid()), '{}');
  if coalesce(p_spec ->> 'item', 'none') <> all(u) or coalesce(p_spec ->> 'hat', 'none') <> all(u) or coalesce(p_spec ->> 'extra', 'none') <> all(u) then raise exception 'item not unlocked yet'; end if;
  if p_spec ? 'title' and (p_spec ->> 'title') <> all(u) then raise exception 'item not unlocked yet'; end if;
  insert into public.pixel_avatars (member, spec, updated_at) values (auth.uid(), p_spec, now())
    on conflict (member) do update set spec = excluded.spec, updated_at = now();
end $$;
revoke all on function public.avatar_save(jsonb) from public, anon;
grant execute on function public.avatar_save(jsonb) to authenticated;

-- realtime for raids so drop-in players see the boss bar move
do $$ begin
  begin alter publication supabase_realtime add table public.saga_raids; exception when others then null; end;
end $$;
