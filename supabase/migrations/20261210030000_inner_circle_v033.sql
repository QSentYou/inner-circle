-- The Inner Circle 0.3.3 -- (1) repair the member list, (2) auto-approve on invite redeem, (3) email-Fred outbox.
-- Run AFTER v020, v030, v031 and v032. Paste into Supabase Dashboard > SQL Editor > New query > Run. Safe to re-run. No secrets.
-- It is read-then-fix: the notices in the Messages/Results pane tell SIC what it found.

-- ============ 1. member list repair (cover names stay exactly as in 0.3.2) ============
-- Nothing here grants SELECT on name, bio, mood, avatar or socials to any client role.
-- Re-create the directory function so that it is owned by the role that runs this script (the owner of public.members),
-- and make sure every owner of a SECURITY DEFINER function in public can read the tables those functions use.
-- A definer function runs with its OWNER's rights; if an older run left a different owner, "permission denied for table members" follows.
do $do$
declare tbl_owner name; r record; n int;
begin
  select pg_get_userbyid(c.relowner) into tbl_owner from pg_class c where c.oid = 'public.members'::regclass;
  raise notice 'public.members owner: %, running as: %', tbl_owner, current_user;
  -- (a) every SECURITY DEFINER function runs with its owner's rights: make sure those owners can read the tables.
  for r in
    select distinct pg_get_userbyid(p.proowner) as o from pg_proc p join pg_namespace s on s.oid = p.pronamespace
    where s.nspname = 'public' and p.prosecdef and pg_get_userbyid(p.proowner) not in (tbl_owner, 'authenticated', 'anon', 'authenticator', 'service_role', 'public')
  loop
    raise notice 'definer functions owned by %: granting read on the public tables to that owner', r.o;
    execute format('grant select, references on all tables in schema public to %I', r.o);
  end loop;
  -- (b) re-create the directory function (same body as 0.3.2) so it is owned by the role running this script.
  begin
    drop function if exists public.member_directory();
    execute $q$
      create function public.member_directory() returns table (id uuid, name text, handle text, role text, status text, bio text, mood text, accent text, avatar text, socials jsonb, star_x int, star_y int, created_at timestamptz, share_friends boolean, keep_cover boolean, cover boolean)
      language sql stable security definer set search_path = public as $$
        select m.id, case when s.r then m.name else m.handle end, m.handle, m.role, m.status,
          case when s.r then m.bio else '' end, case when s.r then m.mood else '' end, m.accent,
          case when s.r then m.avatar else null end, case when s.r then m.socials else '{}'::jsonb end,
          m.star_x, m.star_y, m.created_at, m.share_friends, m.keep_cover, not s.r
        from public.members m
        cross join lateral (select (m.id = auth.uid() or public.is_admin() or (public.can_interact(auth.uid(), m.id) and not m.keep_cover)) as r) s
        where (public.is_member() or m.id = auth.uid()) and (m.status = 'approved' or m.id = auth.uid() or public.is_admin())
        order by m.created_at;
      $$ $q$;
    revoke all on function public.member_directory() from public, anon, authenticated;
    grant execute on function public.member_directory() to authenticated;
  exception when others then
    raise notice 'could not re-create member_directory (%). The existing one was kept; step (a) above is what fixes it.', sqlerrm;
  end;
  -- (c) self-check as the owner. Raises here if a permission problem is still present.
  select count(*) into n from public.member_directory();
  raise notice 'member_directory() runs OK (% rows with no signed-in user, as expected)', n;
end $do$;

-- read-only diagnostic: who owns what (SIC: look at this result if the app still shows a permission error)
select 'members table owner' as what, pg_get_userbyid(c.relowner)::text as owner, ''::text as detail from pg_class c where c.oid = 'public.members'::regclass
union all
select 'definer function', pg_get_userbyid(p.proowner)::text, p.proname::text from pg_proc p join pg_namespace s on s.oid = p.pronamespace
 where s.nspname = 'public' and p.prosecdef and p.proname in ('member_directory','is_member','is_admin','can_interact','can_reach','is_friend','shares_friends','can_see_friends_of')
order by 1, 3;

-- ============ 2. auto-approve on redeem + email outbox ============
-- Email to Fred needs a server-side sender. This migration only records the event in a private outbox and (if the
-- Edge Function is deployed and a Vault secret exists) pings it. Nothing here contains a key.
create table if not exists public.notify_outbox (
  id bigint generated always as identity primary key,
  kind text not null default 'new_member',
  member uuid references public.members(id) on delete set null,
  name text not null default '',
  handle text not null default '',
  invite_note text not null default '',
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  error text
);
alter table public.notify_outbox enable row level security;
revoke all on public.notify_outbox from anon, authenticated;
-- no policies and no grants: clients can never read or write it. Only the server functions below and the Edge Function (service role) can.
revoke all on sequence public.notify_outbox_id_seq from anon, authenticated;

create or replace function public._notify_join(p_member uuid, p_name text, p_handle text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare oid_ bigint; sec text;
begin
  insert into public.notify_outbox (member, name, handle, invite_note) values (p_member, left(p_name, 40), left(p_handle, 24), left(coalesce(p_note, ''), 40)) returning id into oid_;
  begin
    execute 'select decrypted_secret from vault.decrypted_secrets where name = ''notify_webhook_secret'' limit 1' into sec;
    if sec is not null then
      perform net.http_post(url := 'https://fvafcrphydbylxoombho.supabase.co/functions/v1/notify-new-member',
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', sec),
        body := jsonb_build_object('id', oid_));
    end if;
  exception when others then
    update public.notify_outbox set error = left(sqlerrm, 200) where id = oid_; -- redeem must never fail because email could not be sent
  end;
end $$;
revoke all on function public._notify_join(uuid, text, text, text) from public, anon, authenticated;

-- A new person redeems a single-use code and is approved at once (members still see each other only through the
-- friends / middle-friend rules). Exception: while no admin exists yet (first-admin bootstrap) the founder stays pending.
create or replace function public.redeem_invite(p_code text, p_name text, p_handle text) returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); inv public.invites%rowtype; h text := p_handle; st text; nm text; ns text;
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
  nm := left(coalesce(nullif(trim(p_name), ''), 'New Agent'), 40);
  ns := case when exists (select 1 from public.members where role = 'admin' and status = 'approved') then 'approved' else 'pending' end;
  insert into public.members (id, name, handle, status, star_x, star_y)
    values (me, nm, h, ns, (random() * 500 - 250)::int, (random() * 500 - 250)::int);
  update public.invites set state = 'used', used_by = me, used_at = now() where code = inv.code;
  if inv.created_by is not null then insert into public.links (a, b) values (inv.created_by, me) on conflict do nothing; end if;
  if ns = 'approved' then perform public._notify_join(me, nm, h, inv.note); end if;
  return ns;
end $$;
revoke all on function public.redeem_invite(text, text, text) from public, anon;
grant execute on function public.redeem_invite(text, text, text) to authenticated;
