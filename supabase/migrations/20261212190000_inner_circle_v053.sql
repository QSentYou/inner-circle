-- Inner Circle 0.5.3 (v053). Run AFTER v052. Safe to run twice. No secrets.
-- Videos on the personal photo wall and the main wall: a photo row can now be a video.
--   blob  = the video file in the private media bucket (path m/<author>/<uuid>.<ext>, 50 MB cap and video/* already allowed by v052)
--   thumb = the poster frame (a JPEG in the same bucket)
--   kind  = 'image' (default) or 'video';  dur = length in whole seconds (video only)
-- Visibility is unchanged: photos_read (member + can_reach(author)) still decides who sees any row, so friends-of-friends
-- privacy, cover names and room privacy are untouched. The main-wall display toggle is the existing on_main_wall column.

alter table public.photos add column if not exists kind text not null default 'image';
alter table public.photos drop constraint if exists photos_kind_check;
alter table public.photos add constraint photos_kind_check check (kind in ('image', 'video'));
alter table public.photos add column if not exists dur int not null default 0;
alter table public.photos drop constraint if exists photos_dur_check;
alter table public.photos add constraint photos_dur_check check (dur between 0 and 3600);

-- Explicit column grants, matching photos_insert (author = auth.uid()) and photos_update (author or admin); RLS still gates every row.
grant insert (kind, dur) on public.photos to authenticated;
-- kind and dur are set at upload and never edited, so no UPDATE grant is added.

