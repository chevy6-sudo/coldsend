import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type Db = ReturnType<typeof createAdminClient>;

function extractEmail(value: unknown): string | null {
  if (!value) return null;
  const str = Array.isArray(value) ? value[0] : value;
  if (typeof str !== "string") return null;
  const match = str.match(/[^\s@<]+@[^\s@>]+/);
  return match ? match[0].toLowerCase() : null;
}

async function findActiveLeadByEmail(db: Db, email: string) {
  const { data } = await db
    .from("leads")
    .select("id, campaign_id, status, leads_campaign:campaigns!inner(user_id)")
    .eq("email", email)
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}

/**
 * Resend webhook. Handles:
 *  - inbound replies  -> mark lead replied + stop sequence
 *  - email.bounced    -> mark lead bounced + suppress
 * MVP also supports a "mark as replied" action via the dashboard (server action).
 */
export async function POST(request: NextRequest) {
  let payload: Record<string, unknown>;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const db = createAdminClient();
  const type = String(payload.type ?? payload.event ?? "").toLowerCase();
  const data = (payload.data ?? payload) as Record<string, unknown>;

  // Inbound reply: Resend inbound emails carry a `from` field.
  const isInbound =
    type.includes("inbound") || type === "email.received" || ("from" in data && "subject" in data);

  if (isInbound) {
    const from = extractEmail(data.from);
    if (from) {
      const lead = await findActiveLeadByEmail(db, from);
      if (lead) {
        await db.from("email_events").insert({
          lead_id: lead.id,
          campaign_id: lead.campaign_id,
          event_type: "replied",
          metadata: { source: "resend_inbound" },
        });
        await db
          .from("leads")
          .update({ status: "replied", next_send_at: null })
          .eq("id", lead.id);
      }
    }
    return NextResponse.json({ ok: true });
  }

  if (type === "email.bounced" || type.includes("bounce")) {
    const to = extractEmail(data.to);
    if (to) {
      const lead = await findActiveLeadByEmail(db, to);
      if (lead) {
        const userId = (lead as { leads_campaign?: { user_id?: string } }).leads_campaign?.user_id;
        await db.from("email_events").insert({
          lead_id: lead.id,
          campaign_id: lead.campaign_id,
          event_type: "bounced",
          metadata: { source: "resend" },
        });
        await db
          .from("leads")
          .update({ status: "bounced", next_send_at: null })
          .eq("id", lead.id);
        if (userId) {
          await db
            .from("suppression_list")
            .upsert(
              { user_id: userId, email: to, reason: "bounced" },
              { onConflict: "user_id,email" }
            );
        }
      }
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true, ignored: type });
}
