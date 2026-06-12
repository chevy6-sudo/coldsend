/**
 * Centralised env access. Values are read lazily so the app still builds with
 * placeholder values; runtime features that need a given key fail gracefully.
 */

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  defaultFromEmail: process.env.RESEND_FROM_EMAIL ?? "",
  defaultFromName: process.env.RESEND_FROM_NAME ?? "ColdSend",
  cronSecret: process.env.CRON_SECRET ?? "",
  trackingSecret: process.env.TRACKING_SECRET ?? "coldsend-dev-secret",
  appUrl:
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"),
};

export function getAppUrl(): string {
  return env.appUrl.replace(/\/$/, "");
}
