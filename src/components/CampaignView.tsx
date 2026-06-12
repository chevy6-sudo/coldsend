"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import SequenceBuilder from "@/components/SequenceBuilder";
import CsvUpload from "@/components/CsvUpload";
import LeadActions from "@/components/LeadActions";
import { StatCard, StatusBadge } from "@/components/ui";
import { updateCampaignStatus, deleteCampaign } from "@/lib/actions";
import type { Campaign, SequenceStep, Lead, CampaignStats } from "@/lib/types";

type Tab = "overview" | "sequence" | "leads";

export default function CampaignView({
  campaign,
  steps,
  leads,
  stats,
}: {
  campaign: Campaign;
  steps: SequenceStep[];
  leads: Lead[];
  stats: CampaignStats;
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const [pending, startTransition] = useTransition();

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "sequence", label: `Sequence (${steps.length})` },
    { id: "leads", label: `Leads (${leads.length})` },
  ];

  return (
    <div>
      <Link href="/campaigns" className="text-sm text-muted hover:text-foreground inline-flex items-center gap-1 mb-4">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        Campaigns
      </Link>

      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold tracking-tight">{campaign.name}</h1>
          <StatusBadge status={campaign.status} />
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn-ghost"
            disabled={pending}
            onClick={() =>
              startTransition(() =>
                void updateCampaignStatus(
                  campaign.id,
                  campaign.status === "active" ? "paused" : "active"
                )
              )
            }
          >
            {campaign.status === "active" ? "Pause" : "Activate"}
          </button>
          <button
            className="btn-danger"
            disabled={pending}
            onClick={() => {
              if (confirm("Delete this campaign and all its leads?"))
                startTransition(() => void deleteCampaign(campaign.id));
            }}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="flex gap-1 border-b border-border mb-6">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm -mb-px border-b-2 transition-colors ${
              tab === t.id
                ? "border-accent text-foreground"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <StatCard label="Leads" value={stats.leads} />
          <StatCard label="Sent" value={stats.sent} />
          <StatCard label="Opened" value={stats.opened} sub={`${stats.openRate}%`} />
          <StatCard label="Clicked" value={stats.clicked} sub={`${stats.clickRate}%`} />
          <StatCard label="Replied" value={stats.replied} sub={`${stats.replyRate}%`} />
        </div>
      )}

      {tab === "sequence" && <SequenceBuilder campaignId={campaign.id} initialSteps={steps} />}

      {tab === "leads" && (
        <div className="space-y-6">
          <CsvUpload campaignId={campaign.id} />
          {leads.length === 0 ? (
            <div className="card p-8 text-center text-sm text-muted">
              No leads yet. Import a CSV above to get started.
            </div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted border-b border-border">
                    <th className="font-medium px-4 py-3">Email</th>
                    <th className="font-medium px-4 py-3">Name</th>
                    <th className="font-medium px-4 py-3">Company</th>
                    <th className="font-medium px-4 py-3">Step</th>
                    <th className="font-medium px-4 py-3">Status</th>
                    <th className="font-medium px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l.id} className="border-b border-border last:border-0 hover:bg-background/40">
                      <td className="px-4 py-3">
                        <Link href={`/leads/${l.id}`} className="hover:underline">
                          {l.email}
                        </Link>
                      </td>
                      <td className="px-4 py-3">{l.first_name || "—"}</td>
                      <td className="px-4 py-3">{l.company || "—"}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {l.current_step}/{steps.length}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={l.status} />
                      </td>
                      <td className="px-4 py-3">
                        <LeadActions leadId={l.id} status={l.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
