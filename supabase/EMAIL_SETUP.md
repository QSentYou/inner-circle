# Email Fred when a new member joins (0.3.3)

New members are approved automatically when they redeem a single-use invite. The database records each join in a private table
(`notify_outbox`, no client access) and, once the steps below are done, pings an Edge Function that sends the email.
Until then joins are still recorded; nothing is lost and nobody is blocked.

No key is stored in this repo or the site. Fred (or SIC with Fred's approval) must provide:
1. A Resend account (free) and an API key. Without a verified domain, Resend only delivers to the account owner's own email, so create it with the address that should get the alerts.
2. The address that receives the alert (NOTIFY_TO).

Steps (SIC, Supabase dashboard or CLI; nothing here goes in git):
1. Run `migrations/20261210030000_inner_circle_v033.sql` in the SQL Editor.
2. Pick a long random string. Edge Functions > Secrets: set `RESEND_API_KEY`, `NOTIFY_TO`, `WEBHOOK_SECRET` (the random string) and optionally `NOTIFY_FROM`.
3. Database > Extensions: enable `pg_net`. Project Settings > Vault: add a secret named `notify_webhook_secret` with the same random string.
4. Deploy: `supabase functions deploy notify-new-member --no-verify-jwt --project-ref fvafcrphydbylxoombho` (needs the Supabase CLI logged in).
5. Test: POST `{"drain":true}` to the function URL with header `x-webhook-secret`. It sends any joins that are still unsent.
   Check `select id, name, sent_at, error from public.notify_outbox order by id desc;`.
