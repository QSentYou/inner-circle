// Edge Function: email Fred when a new member joins. Nothing secret is in this file.
// Secrets live only in Supabase (Edge Function secrets + Vault), set by Fred/SIC:
//   RESEND_API_KEY   key from resend.com (free plan is enough)
//   NOTIFY_TO        Fred's email address
//   NOTIFY_FROM      optional sender, default "The Inner Circle <onboarding@resend.dev>" (that sender only reaches the Resend account owner's own address)
//   WEBHOOK_SECRET   random string; the same value is stored in Vault as 'notify_webhook_secret'
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are supplied automatically by the Edge Function runtime.
// Deploy with:  supabase functions deploy notify-new-member --no-verify-jwt --project-ref fvafcrphydbylxoombho
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  const secret = Deno.env.get('WEBHOOK_SECRET');
  if (!secret || req.headers.get('x-webhook-secret') !== secret) return new Response('forbidden', { status: 403 });
  const url = Deno.env.get('SUPABASE_URL')!, svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const key = Deno.env.get('RESEND_API_KEY'), to = Deno.env.get('NOTIFY_TO');
  if (!key || !to) return new Response('email not configured', { status: 503 });
  const from = Deno.env.get('NOTIFY_FROM') || 'The Inner Circle <onboarding@resend.dev>';
  const db = { apikey: svc, Authorization: 'Bearer ' + svc, 'Content-Type': 'application/json' };
  let body: { id?: number; drain?: boolean } = {};
  try { body = await req.json(); } catch (_) { /* empty body = drain */ }
  // Either one outbox row (sent by the database) or "drain" = every unsent row (manual retry).
  const q = body.id ? 'id=eq.' + Number(body.id) : 'sent_at=is.null&order=id.asc&limit=20';
  const rows: Array<{ id: number; name: string; handle: string; invite_note: string; created_at: string; sent_at: string | null }> =
    await (await fetch(url + '/rest/v1/notify_outbox?select=*&' + q, { headers: db })).json();
  let sent = 0;
  for (const r of rows) {
    if (r.sent_at) continue;
    const when = new Date(r.created_at).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }) + ' Pacific';
    const text = 'A new member joined The Inner Circle and was approved automatically.\n\nName: ' + r.name + '\nHandle: @' + r.handle + (r.invite_note ? '\nInvite note: ' + r.invite_note : '') + '\nWhen: ' + when + '\n\nYou can remove them any time in the app under Admin.\n\n© 2026 FRED. All Rights Reserved. Anon. Patriot. Soldier of Christ.';
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject: 'New member joined: ' + r.name + ' (@' + r.handle + ')', text, html: '<p>' + esc(text).replace(/\n/g, '<br>') + '</p>' }),
    });
    const patch = res.ok ? { sent_at: new Date().toISOString(), error: null } : { error: ('resend ' + res.status).slice(0, 200) };
    await fetch(url + '/rest/v1/notify_outbox?id=eq.' + r.id, { method: 'PATCH', headers: db, body: JSON.stringify(patch) });
    if (res.ok) sent++;
  }
  return new Response(JSON.stringify({ sent }), { headers: { 'Content-Type': 'application/json' } });
});
