import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BackLink, StatusBadge } from "@/components/ui";
import LeadActions from "@/components/LeadActions";
import RegenerateOpener from "@/components/RegenerateOpener";
import type { Lead, EmailEvent, EventType } from "@/lib/types";

export const dynamic = "force-dynamic";

const EVENT_LABEL: Record<EventType, string> = {
  sent: "Email sent",
  opened: "Opened",
  clicked: "Clicked a link",
  replied: "Replied",
  bounced: "Bounced",
  failed: "Send failed",
};

const EVENT_COLOR: Record<EventType, string> = {
  sent: "bg-blue-400",
  opened: "bg-violet-400",
  clicked: "bg-cyan-400",
  replied: "bg-emerald-400",
  bounced: "bg-red-400",
  failed: "bg-red-500",
};

export default async function LeadDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const { data: lead } = await supabase
    .from("leads")
    .select("*, campaigns(name, id)")
    .eq("id", params.id)
    .single();
  if (!lead) notFound();

  const { data: events } = await supabase
    .from("email_events")
    .select("*")
    .eq("lead_id", params.id)
    .order("created_at", { ascending: false });

  const typedLead = lead as Lead & { campaigns: { name: string; id: string } | null };
  const eventList = (events ?? []) as EmailEvent[];
  const customEntries = Object.entries(typedLead.custom_fields ?? {});

  return (
    <div>
      <BackLink href="/leads" label="Leads" />

      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold tracking-tight">{typedLead.email}</h1>
            <StatusBadge status={typedLead.status} />
          </div>
          <p className="text-sm text-muted mt-1">
            {typedLead.first_name || "Unknown"}
            {typedLead.company ? ` · ${typedLead.company}` : ""}
            {typedLead.campaigns ? ` · ${typedLead.campaigns.name}` : ""}
          </p>
        </div>
        <LeadActions leadId={typedLead.id} status={typedLead.status} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <h2 className="text-sm font-medium text-muted mb-3">Timeline</h2>
          {eventList.length === 0 ? (
            <div className="card p-8 text-center text-sm text-muted">
              No activity yet. Events appear here once this lead is emailed.
            </div>
          ) : (
            <div className="card p-5">
              <ol className="relative border-l border-border ml-2">
                {eventList.map((e) => (
                  <li key={e.id} className="mb-5 last:mb-0 ml-4">
                    <span
                      className={`absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full ${
                        EVENT_COLOR[e.event_type]
                      }`}
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{EVENT_LABEL[e.event_type]}</p>
                      <time className="text-xs text-muted">
                        {new Date(e.created_at).toLocaleString()}
                      </time>
                    </div>
                    {e.event_type === "failed" && typeof e.metadata?.error === "string" && (
                      <p className="text-xs text-red-400 mt-0.5">{e.metadata.error as string}</p>
                    )}
                    {e.event_type === "clicked" && typeof e.metadata?.url === "string" && (
                      <p className="text-xs text-muted mt-0.5 truncate">{e.metadata.url as string}</p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="text-sm font-medium text-muted mb-3">AI opener</h2>
            <RegenerateOpener leadId={typedLead.id} opener={typedLead.ai_opener} />
          </div>

          <div>
            <h2 className="text-sm font-medium text-muted mb-3">Details</h2>
            <div className="card p-4 space-y-2 text-sm">
              <Row label="Step" value={`${typedLead.current_step}`} />
              <Row
                label="Next send"
                value={
                  typedLead.next_send_at
                    ? new Date(typedLead.next_send_at).toLocaleString()
                    : "—"
                }
              />
              <Row
                label="Last sent"
                value={
                  typedLead.last_sent_at
                    ? new Date(typedLead.last_sent_at).toLocaleString()
                    : "—"
                }
              />
              {customEntries.length > 0 && (
                <div className="pt-2 border-t border-border">
                  <p className="text-xs text-muted mb-1.5">Custom fields</p>
                  {customEntries.map(([k, v]) => (
                    <Row key={k} label={k} value={String(v)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted">{label}</span>
      <span className="text-right truncate">{value}</span>
    </div>
  );
}
