# Supabase setup for The Inner Circle (0.2.0)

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
