import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { computeStats } from "@/lib/stats";
import { PageHeader, EmptyState, StatusBadge } from "@/components/ui";
import NewCampaignForm from "@/components/NewCampaignForm";
import type { Campaign } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const supabase = createClient();

  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("*")
    .order("created_at", { ascending: false });
  const list = (campaigns ?? []) as Campaign[];
  const ids = list.map((c) => c.id);

  const fallback = ["00000000-0000-0000-0000-000000000000"];
  const { data: leads } = await supabase
    .from("leads")
    .select("id, campaign_id")
    .in("campaign_id", ids.length ? ids : fallback);
  const { data: events } = await supabase
    .from("email_events")
    .select("event_type, lead_id, campaign_id")
    .in("campaign_id", ids.length ? ids : fallback);

  return (
    <div>
      <PageHeader
        title="Campaigns"
        subtitle="Each campaign holds its own leads and email sequence."
        action={<NewCampaignForm />}
      />

      {list.length === 0 ? (
        <EmptyState
          title="No campaigns yet"
          description="A campaign is a sequence + a list of leads. Create one to get started."
          action={<NewCampaignForm />}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((c) => {
            const cLeads = (leads ?? []).filter((l) => l.campaign_id === c.id);
            const cEvents = (events ?? []).filter((e) => e.campaign_id === c.id);
            const s = computeStats(cLeads.length, cEvents);
            return (
              <Link key={c.id} href={`/campaigns/${c.id}`} className="card p-5 hover:border-accent/60 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium truncate">{c.name}</h3>
                  <StatusBadge status={c.status} />
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-lg font-semibold tabular-nums">{s.leads}</p>
                    <p className="text-xs text-muted">leads</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold tabular-nums">{s.sent}</p>
                    <p className="text-xs text-muted">sent</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold tabular-nums">{s.replyRate}%</p>
                    <p className="text-xs text-muted">reply</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
