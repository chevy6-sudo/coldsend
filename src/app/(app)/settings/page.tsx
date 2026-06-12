import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import SettingsForm from "@/components/SettingsForm";
import SuppressionList from "@/components/SuppressionList";
import type { Settings, SuppressionEntry } from "@/lib/types";

export const dynamic = "force-dynamic";

const DEFAULT_SETTINGS = (userId: string): Settings => ({
  user_id: userId,
  resend_api_key: null,
  from_email: null,
  from_name: null,
  sending_domain: null,
  max_sends_per_hour: 20,
  daily_send_cap: 100,
  business_hours_only: true,
  business_hour_start: 9,
  business_hour_end: 17,
  timezone: "UTC",
  warmup_enabled: false,
  warmup_start_date: null,
  warmup_start_volume: 5,
  warmup_target_volume: 100,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

export default async function SettingsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: settings } = await supabase
    .from("settings")
    .select("*")
    .eq("user_id", user!.id)
    .maybeSingle();

  const { data: suppression } = await supabase
    .from("suppression_list")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div>
      <PageHeader title="Settings" subtitle="Configure sending, schedule and deliverability." />
      <SettingsForm settings={(settings as Settings) ?? DEFAULT_SETTINGS(user!.id)} />

      <div className="mt-10 max-w-2xl">
        <h2 className="text-sm font-medium text-muted mb-3">Suppression list</h2>
        <SuppressionList entries={(suppression ?? []) as SuppressionEntry[]} />
      </div>
    </div>
  );
}
