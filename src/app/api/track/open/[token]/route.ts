import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decodeToken } from "@/lib/tracking";

export const dynamic = "force-dynamic";

// 1x1 transparent GIF.
const PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

function pixelResponse() {
  return new Response(PIXEL, {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
    },
  });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { token: string } }
) {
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
        event_type: "opened",
      });
    } catch {
      // Never block the pixel from rendering.
    }
  }
  return pixelResponse();
}
