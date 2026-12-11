-- The Inner Circle 0.4.1
-- Only change: make sure members can delete their own "Ask the Crew" posts and admins can delete any.
-- Safe to run more than once, and safe whether or not the older migrations (v020 to v035) were run:
-- it does nothing if the asks table or the is_member()/is_admin() helpers do not exist yet.
-- Online list = Supabase Realtime presence on a public channel: no table, column or policy needed.
do $$
begin
  if to_regclass('public.asks') is not null
     and to_regprocedure('public.is_member()') is not null
     and to_regprocedure('public.is_admin()') is not null then
    execute 'grant delete on public.asks to authenticated';
    execute 'drop policy if exists asks_delete on public.asks';
    execute 'create policy asks_delete on public.asks for delete to authenticated using (public.is_member() and (author = auth.uid() or public.is_admin()))';
  end if;
end
$$;
