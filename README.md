# The Inner Circle

Private, invite-only social site for family and friends. Version 0.3.2.

## Status (0.3.2)
- Connected build: members-only data in Supabase (Postgres + row-level security + private storage).
- Until `supabase.anonKey` is set in `js/config.js`, the site falls back to demo mode (data in this browser only).
- Setup steps and the security model: see `supabase/README.md`.
- 0.3.x features (circles, Game Night, friends of friends, cover names, pixel avatars, stats) switch on after the matching migrations run; until then they show "coming soon" or fall back to the older behaviour.

No analytics or trackers. YouTube embeds load only on tap (youtube-nocookie).

© 2026 FRED. All Rights Reserved. — Anon. Patriot. Soldier of Christ.
