-- The Inner Circle 0.3.3 -- Luna GameNight lobby board (links out; the site only shares a 6-digit lobby code).
-- Run AFTER v033. Paste into Supabase Dashboard > SQL Editor > New query > Run. Safe to re-run. No secrets.
--
-- Who sees a session: the host, and members the host is connected to (friends, or an introduction the middle friend approved: can_reach).
-- Friends of friends stay blocked until the middle friend approves. Circle membership never grants access by itself;
-- a host may further limit a session to one of their circles, and then only connected circle members see it.
create table if not exists public.luna_sessions (
  id text primary key check (char_length(id) between 3 and 60),
  host uuid not null references public.members(id) on delete cascade,
  game text not null default '' check (char_length(game) <= 40),
  code text not null check (code ~ '^[0-9]{6}$'),
  circle text references public.circles(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '6 hours'
);
create index if not exists luna_sessions_host on public.luna_sessions (host);
alter table public.luna_sessions enable row level security;
revoke all on public.luna_sessions from anon, authenticated;
grant select on public.luna_sessions to authenticated;
drop policy if exists luna_read on public.luna_sessions;
create policy luna_read on public.luna_sessions for select to authenticated using (
  public.is_member() and (
    host = auth.uid()
    or (status = 'open' and expires_at > now() and public.can_reach(host) and (circle is null or public.in_circle(circle)))));
-- No insert/update/delete grants: writes go through the two functions below.

create or replace function public.luna_post(p_id text, p_game text, p_code text, p_circle text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'members only'; end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then raise exception 'The lobby code is 6 digits.'; end if;
  if p_circle is not null and not public.in_circle(p_circle) then raise exception 'You are not in that circle.'; end if;
  if (select count(*) from public.luna_sessions where host = auth.uid() and status = 'open' and expires_at > now()) >= 3 then
    raise exception 'You already have 3 open sessions. Close one first.'; end if;
  insert into public.luna_sessions (id, host, game, code, circle) values (p_id, auth.uid(), left(trim(coalesce(p_game, '')), 40), p_code, p_circle);
end $$;

create or replace function public.luna_close(p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'members only'; end if;
  update public.luna_sessions set status = 'closed' where id = p_id and host = auth.uid();
end $$;
revoke all on function public.luna_post(text, text, text, text), public.luna_close(text) from public, anon, authenticated;
grant execute on function public.luna_post(text, text, text, text), public.luna_close(text) to authenticated;
