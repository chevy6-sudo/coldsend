import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Service-role client that bypasses RLS. Use ONLY in trusted server contexts
 * (cron jobs, webhooks, tracking endpoints) — never expose to the browser.
 */
export function createAdminClient() {
  return createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
