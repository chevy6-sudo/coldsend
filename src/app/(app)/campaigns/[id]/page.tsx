import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { computeStats } from "@/lib/stats";
import CampaignView from "@/components/CampaignView";
import type { Campaign, SequenceStep, Lead } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CampaignDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const { data: campaign } = await supabase
    .from("campaigns")
    .select("*")
    .eq("id", params.id)
    .single();
  if (!campaign) notFound();

  const [{ data: steps }, { data: leads }, { data: events }] = await Promise.all([
    supabase
      .from("sequence_steps")
      .select("*")
      .eq("campaign_id", params.id)
      .order("step_order", { ascending: true }),
    supabase
      .from("leads")
      .select("*")
      .eq("campaign_id", params.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("email_events")
      .select("event_type, lead_id")
      .eq("campaign_id", params.id),
  ]);

  const leadList = (leads ?? []) as Lead[];
  const stats = computeStats(leadList.length, events ?? []);

  return (
    <CampaignView
      campaign={campaign as Campaign}
      steps={(steps ?? []) as SequenceStep[]}
      leads={leadList}
      stats={stats}
    />
  );
}
