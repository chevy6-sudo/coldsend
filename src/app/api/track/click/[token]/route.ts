import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decodeToken } from "@/lib/tracking";
import { getAppUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  const dest = request.nextUrl.searchParams.get("u");
  const target = dest && /^https?:\/\//i.test(dest) ? dest : getAppUrl();

  const payload = decodeToken<{ l: string; s: string }>(params.token);
  if (payload?.l) {
    try {
      const db = createAdminClient();
      const { data: lead } = await db
        .from("leads")
        .select("campaign_id")
        .eq("id", payload.l)
        .single();
      await db.from("email_events").insert({
        lead_id: payload.l,
        step_id: payload.s ?? null,
        campaign_id: lead?.campaign_id ?? null,
        event_type: "clicked",
        metadata: { url: target },
      });
    } catch {
      // Don't block the redirect.
    }
  }

  return NextResponse.redirect(target, 302);
}
