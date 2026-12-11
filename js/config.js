// The Inner Circle — site config. Edit these values; no code changes needed.
window.IC_CONFIG = {
  name: "The Inner Circle",
  version: "0.4.9",
  // "supabase" = real members-only backend. Falls back to "demo" (this browser only) until anonKey is filled in.
  backend: "supabase",
  // Public values only. Paste the project's anon / publishable key here. NEVER the service_role key or DB password.
  supabase: { url: "https://fvafcrphydbylxoombho.supabase.co", anonKey: "sb_publishable_ScHB5kaUGqfJC38IzWQeaA_fN_mYwHW" },
  // Automatic song ID (Idle Karaoke). Paste the AcoustID APPLICATION API key here (from https://acoustid.org/new-application).
  // It is a public client key meant to ship inside apps. Leave empty to keep typing/confirming the title instead.
  acoustidKey: "mcBmysy8rR",
  demoInviteCode: "CIRCLE-007",
  // Voice on Discord: paste a private server invite (https://discord.gg/...) and/or a widget URL.
  discord: { inviteUrl: "", widgetUrl: "" }
};
