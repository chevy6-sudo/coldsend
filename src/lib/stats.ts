import type { CampaignStats, EmailEvent } from "@/lib/types";

export function computeStats(
  leadCount: number,
  events: Pick<EmailEvent, "event_type" | "lead_id">[]
): CampaignStats {
  // Count unique leads per event type for rate calculations.
  const uniq = (type: string) =>
    new Set(events.filter((e) => e.event_type === type).map((e) => e.lead_id)).size;

  const sent = uniq("sent");
  const opened = uniq("opened");
  const clicked = uniq("clicked");
  const replied = uniq("replied");
  const bounced = uniq("bounced");

  const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);

  return {
    leads: leadCount,
    sent,
    opened,
    clicked,
    replied,
    bounced,
    openRate: pct(opened, sent),
    clickRate: pct(clicked, sent),
    replyRate: pct(replied, sent),
  };
}
