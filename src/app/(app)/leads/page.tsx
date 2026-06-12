import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, EmptyState, StatusBadge } from "@/components/ui";
import LeadActions from "@/components/LeadActions";
import type { Lead, LeadStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

interface LeadWithCampaign extends Lead {
  campaigns: { name: string } | null;
}

export default async function LeadsPage() {
  const supabase = createClient();

  const { data: leads } = await supabase
    .from("leads")
    .select("*, campaigns(name)")
    .order("created_at", { ascending: false })
    .limit(500);

  const list = (leads ?? []) as LeadWithCampaign[];

  return (
    <div>
      <PageHeader
        title="Leads"
        subtitle="All leads across your campaigns."
      />

      {list.length === 0 ? (
        <EmptyState
          title="No leads yet"
          description="Upload a CSV inside a campaign to add leads."
          action={
            <Link href="/campaigns" className="btn-primary">
              Go to campaigns
            </Link>
          }
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-muted border-b border-border">
                <th className="font-medium px-4 py-3">Email</th>
                <th className="font-medium px-4 py-3">Name</th>
                <th className="font-medium px-4 py-3">Company</th>
                <th className="font-medium px-4 py-3">Campaign</th>
                <th className="font-medium px-4 py-3">Status</th>
                <th className="font-medium px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0 hover:bg-background/40">
                  <td className="px-4 py-3">
                    <Link href={`/leads/${l.id}`} className="hover:underline">
                      {l.email}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{l.first_name || "—"}</td>
                  <td className="px-4 py-3">{l.company || "—"}</td>
                  <td className="px-4 py-3 text-muted">{l.campaigns?.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={l.status} />
                  </td>
                  <td className="px-4 py-3">
                    <LeadActions leadId={l.id} status={l.status as LeadStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
