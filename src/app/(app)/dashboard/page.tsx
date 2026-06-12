import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { computeStats } from "@/lib/stats";
import { PageHeader, StatCard, EmptyState } from "@/components/ui";
import type { Campaign } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: campaigns } = await supabase
    .from("campaigns")
    .select("*")
    .order("created_at", { ascending: false });
  const campaignList = (campaigns ?? []) as Campaign[];
  const campaignIds = campaignList.map((c) => c.id);

  const { data: leads } = await supabase
    .from("leads")
    .select("id, campaign_id")
    .in("campaign_id", campaignIds.length ? campaignIds : ["00000000-0000-0000-0000-000000000000"]);

  const { data: events } = await supabase
    .from("email_events")
    .select("event_type, lead_id, campaign_id")
    .in("campaign_id", campaignIds.length ? campaignIds : ["00000000-0000-0000-0000-000000000000"]);

  const leadRows = leads ?? [];
  const eventRows = events ?? [];
  const overall = computeStats(leadRows.length, eventRows);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Signed in as ${user?.email ?? ""}`}
        action={
          <Link href="/campaigns" className="btn-primary">
            New campaign
          </Link>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
        <StatCard label="Leads" value={overall.leads} />
        <StatCard label="Sent" value={overall.sent} />
        <StatCard label="Opened" value={overall.opened} sub={`${overall.openRate}% open rate`} />
        <StatCard label="Clicked" value={overall.clicked} sub={`${overall.clickRate}% click rate`} />
        <StatCard label="Replied" value={overall.replied} sub={`${overall.replyRate}% reply rate`} />
      </div>

      <h2 className="text-sm font-medium text-muted mb-3">Campaigns</h2>

      {campaignList.length === 0 ? (
        <EmptyState
          title="No campaigns yet"
          description="Create your first campaign, upload some leads and build a sequence to start sending."
          action={
            <Link href="/campaigns" className="btn-primary">
              Create a campaign
            </Link>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted border-b border-border">
                <th className="font-medium px-4 py-3">Campaign</th>
                <th className="font-medium px-4 py-3">Leads</th>
                <th className="font-medium px-4 py-3">Sent</th>
                <th className="font-medium px-4 py-3">Opened</th>
                <th className="font-medium px-4 py-3">Replied</th>
                <th className="font-medium px-4 py-3">Reply rate</th>
              </tr>
            </thead>
            <tbody>
              {campaignList.map((c) => {
                const cLeads = leadRows.filter((l) => l.campaign_id === c.id);
                const cEvents = eventRows.filter((e) => e.campaign_id === c.id);
                const s = computeStats(cLeads.length, cEvents);
                return (
                  <tr key={c.id} className="border-b border-border last:border-0 hover:bg-background/40">
                    <td className="px-4 py-3">
                      <Link href={`/campaigns/${c.id}`} className="font-medium hover:underline">
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{s.leads}</td>
                    <td className="px-4 py-3 tabular-nums">{s.sent}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.opened} <span className="text-muted">({s.openRate}%)</span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{s.replied}</td>
                    <td className="px-4 py-3 tabular-nums">{s.replyRate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
