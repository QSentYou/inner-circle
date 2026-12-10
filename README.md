# The Inner Circle

Private, invite-only social site for family and friends. Version 0.1.0 (first build).

## Status: demo mode
- Everything (members, posts, photos, diary, chat) is stored only in the visitor's browser (localStorage + IndexedDB).
- The site is publicly reachable on GitHub Pages. It is **not locked down** until a backend enforces member-only access.
- Demo invite code: see `js/config.js` (`demoInviteCode`).

## Config (js/config.js)
- `backend`: "demo" now; "supabase" once a backend is connected.
- `discord.inviteUrl` / `discord.widgetUrl`: paste the private server invite / widget URL to enable "Voice on Discord".

## Backend plan (Supabase)
All UI calls go through `IC.data` (js/data.js). Implement the same methods against Supabase:
- Auth: email magic link; sign-up allowed only by redeeming a single-use invite (Edge Function checks + burns the code).
- Tables: members, links, invites, posts, photos, albums, chat, asks, diary (owner, visibility, shared_with[], status).
- Row-level security: only approved members can read anything; diary rows readable when owner = auth.uid(), or status = 'published' and (visibility = 'all' or auth.uid() = any(shared_with)). Admin-only policies for invites and member approval.
- Storage: private bucket for photos/videos/thumbnails, served by signed URLs.
- Realtime: chat room and feed updates.

No analytics or trackers. YouTube embeds load only on tap (youtube-nocookie).

© 2026 FRED. All Rights Reserved. — Anon. Patriot. Soldier of Christ.
