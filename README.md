# The Inner Circle

Private, invite-only social site for family and friends. Version 0.4.5.

## Status (0.3.3)
- Connected build: members-only data in Supabase (Postgres + row-level security + private storage).
- Until `supabase.anonKey` is set in `js/config.js`, the site falls back to demo mode (data in this browser only).
- Setup steps and the security model: see `supabase/README.md`.
- 0.3.3 adds: a clear sound on/off switch, a town hub with clickable pixel avatars and player cards, Luna GameNight lobby sharing, auto-approval of invite redeemers with an email to the admin (setup in supabase/EMAIL_SETUP.md), and a fix for the star chart "permission denied for table members" error (migration v033).
- 0.3.x features (circles, Game Night, friends of friends, cover names, pixel avatars, stats) switch on after the matching migrations run; until then they show "coming soon" or fall back to the older behaviour.

No analytics or trackers. YouTube embeds load only on tap (youtube-nocookie).

© 2026 FRED. All Rights Reserved. — Anon. Patriot. Soldier of Christ.
