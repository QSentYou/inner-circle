-- Inner Circle v050b hotfix (runs after v050, before v051; safe to run twice).
-- v048/v049 created tables with RLS policies but no table grants, so PostgREST answered
-- "permission denied for table family_profiles". These grants match the existing policies;
-- RLS still gates every row. A scan of v020-v050 found no other table missing grants
-- (notify_outbox is internal-only on purpose: no policies, no grants).
grant select, insert, update, delete on public.family_profiles to authenticated;
grant select, insert, delete on public.family_posts to authenticated;
grant select, insert, update, delete on public.karaoke_songs to authenticated;
grant select on public.saga_raids to authenticated;
grant select on public.saga_rewards to authenticated;
grant select, insert, update, delete on public.room_decor to authenticated;
notify pgrst, 'reload schema';
