# Supabase setup for The Inner Circle (0.3.3)

Project: fvafcrphydbylxoombho (Free plan). Nothing secret lives in this repo.

## One-time steps (dashboard)
1. **SQL Editor → New query →** paste all of `migrations/20261209000000_inner_circle_v020.sql` → **Run**. (Safe to run again.)
2. **Authentication → Sign In / Providers → Email:** keep Email enabled, turn **"Confirm email" OFF**.
   The built-in mail sender on the Free plan only delivers to project team members, so friends could never confirm.
   Leaving it off is safe here: a new account can read nothing until it redeems a single-use invite and Fred approves it.
3. **Project Settings → API Keys:** copy the **anon / publishable** key (starts with `eyJ` or `sb_publishable_`) and put it in `js/config.js` → `supabase.anonKey`.
   Never use the service_role / secret key or the database password in the site.
4. **First admin** — run `bootstrap_admin.sql` STEP 1, give Fred the code it returns, let Fred create his account with it on the site, then run STEP 2 with Fred's email.

## What the database enforces
- Anonymous visitors: can only ask whether an invite code is valid (`check_invite`).
- Signed-in but not yet approved: can see only their own member row.
- Approved members: read members, posts, photos, chat, questions, albums; write only their own rows.
  Reactions, comments, favorites, votes, answers and photo tags go through the `social()` function, which adds only the caller's own entry.
- Diary: private → owner only; chosen → owner + listed members; all → approved members. Drafts → owner only. Diary files in storage follow the same rule.
- Invites: single-use, redeemed atomically by `redeem_invite()` (row lock); only the admin can create, list or revoke; used codes cannot be revoked or reused.
- Admin approve/remove via `admin_set_status()`; members cannot change their own role or status (column privileges).
- Storage bucket `media` is private; files are opened with 1-hour signed links.

## 0.3.x migrations (run in order, each in SQL Editor > New query > Run; all safe to re-run)
1. `migrations/20261210000000_inner_circle_v030.sql`: circles, Game Night, Bramble League saves.
2. `migrations/20261210010000_inner_circle_v031.sql`: friends of friends (share-list toggle, introductions approved by the middle friend), friend requests, direct messages, circle types. Circle or group membership never bypasses the introduction rule.
3. `migrations/20261210020000_inner_circle_v032.sql`: friends-of-friends privacy for content (posts, photos, chat, questions, journal entries and storage files only from people you are connected to), cover names (real display name, bio, status, profile photo and social links are returned only by `member_directory()` to connected members, the admin and the member themself; direct select of those columns is revoked), pixel avatars with server-checked unlocks, and per-game player stats written only by the server when a game ends. Avatars and stats are visible only to connected members.

4. migrations/20261210030000_inner_circle_v033.sql: fixes the "permission denied for table members" error (gives the owner of member_directory() and the other definer functions read access, then recreates member_directory() and self-checks). Also adds auto-approval: redeem_invite() approves a new member straight away when an approved admin already exists (otherwise they stay pending, so the first-admin bootstrap still works), and records a row in notify_outbox for the email. Its last statement is a read-only diagnostic that lists function owners.
5. migrations/20261210040000_inner_circle_v034.sql: Luna GameNight sessions (luna_sessions table, RLS: host, or someone who passes can_reach(host), optionally limited to one circle; luna_post and luna_close functions; max 3 open per host; expire after 6 hours).
6. migrations/20261210050000_inner_circle_v035.sql: avatar hardening for player cards and the town. avatar_unlocks answers only for the caller, and avatar_save validates the whole spec.
7. Email on new members: follow EMAIL_SETUP.md (Edge Function notify-new-member, secrets live in Supabase, never in this repo).

"Connected" means: yourself, a direct friend, or someone a mutual friend introduced (approved introduction).
