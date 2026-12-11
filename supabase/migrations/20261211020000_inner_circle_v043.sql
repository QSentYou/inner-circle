-- The Inner Circle 0.4.3: simpler invites for every member, trusted inviters, pending approval queue.
-- Run once in the Supabase SQL Editor AFTER v041. Safe to re-run. The site works without it (old admin-only invites).
--
-- What it does
--  * members.trusted_inviter (admin sets it; e.g. Legend) and members.can_invite (admin can switch invites off for someone).
--    Neither column is client-writable: the column UPDATE grants on members are unchanged, so only the definer functions below change them.
--  * member_invite(note): any approved member with can_invite makes a single-use code (max 10 active per member).
--  * redeem_invite(): people invited by the admin or a trusted inviter are approved at once (as today); anyone else's invitees join as 'pending'.
--  * pending_members() / review_pending(): the admin and trusted inviters see and approve/deny the waiting list. Deny only ever deletes a
--    PENDING row; trusted inviters cannot remove approved members or change roles (admin_set_status stays admin-only).
--  * admin_set_inviter(): admin grants/revokes trust and invite rights.
--  * invite_caps(): tells the site what this user can do (the site uses it to detect that this migration is applied).
--  * Pending people still read nothing: every content policy already requires is_member() (status = 'approved'). A check at the end
--    lists any public-table SELECT policy that does not, so it can be fixed before use.

alter table public.members add column if not exists trusted_inviter boolean not null default false;
alter table public.members add column if not exists can_invite boolean not null default true;
alter table public.invites add column if not exists envelope boolean not null default false;

create or replace function public.is_trusted() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where id = auth.uid() and status = 'approved' and (role = 'admin' or trusted_inviter));
$$;
revoke all on function public.is_trusted() from public, anon;
grant execute on function public.is_trusted() to authenticated;

create or replace function public.invite_caps() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('v', 43, 'member', status = 'approved', 'admin', role = 'admin' and status = 'approved',
    'trusted', status = 'approved' and (role = 'admin' or trusted_inviter), 'can_invite', status = 'approved' and (role = 'admin' or can_invite))
    from public.members where id = auth.uid()), jsonb_build_object('v', 43, 'member', false));
$$;
revoke all on function public.invite_caps() from public, anon;
grant execute on function public.invite_caps() to authenticated;

-- Members read (and revoke) only the codes they made themselves. The admin policies from v020 stay.
drop policy if exists invites_own_read on public.invites;
create policy invites_own_read on public.invites for select to authenticated using (public.is_member() and created_by = auth.uid());
drop policy if exists invites_own_revoke on public.invites;
create policy invites_own_revoke on public.invites for update to authenticated using (public.is_member() and created_by = auth.uid() and state = 'active') with check (state = 'revoked');

create or replace function public._invite_code() returns text language plpgsql volatile set search_path = public as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex'); c text := ''; i int;
begin
  foreach i in array array[0,1,2,3,10,11,12,13] loop c := c || substr(a, (get_byte(b, i) % 32) + 1, 1); if i = 3 then c := c || '-'; end if; end loop;
  return c;
end $$;
revoke all on function public._invite_code() from public, anon, authenticated;

create or replace function public.member_invite(p_note text default '') returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); k text;
begin
  if not exists (select 1 from public.members where id = me and status = 'approved' and (role = 'admin' or can_invite)) then raise exception 'invites are switched off for you'; end if;
  if (select count(*) from public.invites where created_by = me and state = 'active') >= 10 then raise exception 'you already have 10 unused codes; revoke one first'; end if;
  loop k := public._invite_code(); exit when not exists (select 1 from public.invites where code = k); end loop;
  insert into public.invites (code, note, created_by) values (k, left(coalesce(p_note, ''), 40), me);
  return k;
end $$;
revoke all on function public.member_invite(text) from public, anon;
grant execute on function public.member_invite(text) to authenticated;

-- Redeem: approved at once if the code came from the admin or a trusted inviter (checked now, so revoking trust takes effect), else pending.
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
  if not exists (select 1 from public.members where role = 'admin' and status = 'approved') then ns := 'pending'; -- first-admin bootstrap
  elsif exists (select 1 from public.members where id = inv.created_by and status = 'approved' and (role = 'admin' or trusted_inviter)) then ns := 'approved';
  else ns := 'pending'; end if;
  insert into public.members (id, name, handle, status, star_x, star_y)
    values (me, nm, h, ns, (random() * 500 - 250)::int, (random() * 500 - 250)::int);
  update public.invites set state = 'used', used_by = me, used_at = now() where code = inv.code;
  if inv.created_by is not null then insert into public.links (a, b) values (inv.created_by, me) on conflict do nothing; end if;
  if ns = 'approved' then perform public._notify_join(me, nm, h, inv.note);
  else insert into public.notify_outbox (kind, member, name, handle, invite_note) values ('pending_member', me, nm, h, left(coalesce(inv.note, ''), 40)); end if;
  return ns;
end $$;
revoke all on function public.redeem_invite(text, text, text) from public, anon;
grant execute on function public.redeem_invite(text, text, text) to authenticated;

-- Waiting list for the admin and trusted inviters only. Shows handle (cover name) and who invited them; no member content.
create or replace function public.pending_members() returns table (id uuid, name text, handle text, invited_by uuid, invited_by_handle text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, m.name, m.handle, i.created_by, c.handle, m.created_at
  from public.members m
  left join lateral (select created_by from public.invites where used_by = m.id order by used_at desc limit 1) i on true
  left join public.members c on c.id = i.created_by
  where public.is_trusted() and m.status = 'pending'
  order by m.created_at;
$$;
revoke all on function public.pending_members() from public, anon;
grant execute on function public.pending_members() to authenticated;

create or replace function public.review_pending(p_member uuid, p_ok boolean) returns void
language plpgsql security definer set search_path = public as $$
declare m public.members%rowtype;
begin
  if not public.is_trusted() then raise exception 'only Fred or a trusted inviter can approve'; end if;
  select * into m from public.members where id = p_member and status = 'pending' and role = 'member' for update;
  if not found then raise exception 'that person is not waiting for approval'; end if;
  if p_ok then
    update public.members set status = 'approved' where id = p_member;
    perform public._notify_join(m.id, m.name, m.handle, '');
  else
    delete from public.members where id = p_member and status = 'pending' and role = 'member';
  end if;
end $$;
revoke all on function public.review_pending(uuid, boolean) from public, anon;
grant execute on function public.review_pending(uuid, boolean) to authenticated;

create or replace function public.admin_set_inviter(p_member uuid, p_trusted boolean, p_can_invite boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  update public.members set trusted_inviter = coalesce(p_trusted, trusted_inviter), can_invite = coalesce(p_can_invite, can_invite)
    where id = p_member and role = 'member';
  if p_can_invite is false then update public.invites set state = 'revoked' where created_by = p_member and state = 'active'; end if;
end $$;
revoke all on function public.admin_set_inviter(uuid, boolean, boolean) from public, anon;
grant execute on function public.admin_set_inviter(uuid, boolean, boolean) to authenticated;

-- Admin view of who is trusted / allowed to invite (approved members only).
create or replace function public.inviter_flags() returns table (id uuid, trusted_inviter boolean, can_invite boolean)
language sql stable security definer set search_path = public as $$
  select id, trusted_inviter, can_invite from public.members where public.is_admin() and status = 'approved';
$$;
revoke all on function public.inviter_flags() from public, anon;
grant execute on function public.inviter_flags() to authenticated;

-- Check: every SELECT policy on a public table should gate on approved membership (or the caller's own row).
do $chk$ declare r record; begin
  for r in select tablename, policyname, qual from pg_policies where schemaname = 'public' and cmd in ('SELECT', 'ALL')
    and coalesce(qual, '') !~ '(is_member|is_admin|in_circle|is_trusted|can_see_real)' loop
    raise notice 'REVIEW: policy %.% does not call is_member(): %', r.tablename, r.policyname, left(r.qual, 160);
  end loop;
end $chk$;
