import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decodeToken } from "@/lib/tracking";

export const dynamic = "force-dynamic";

function page(message: string) {
  return new Response(
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Unsubscribe</title></head>
    <body style="font-family:system-ui,sans-serif;background:#0a0a0a;color:#e5e5e5;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0">
      <div style="text-align:center;max-width:420px;padding:24px">
        <h1 style="font-size:20px;margin-bottom:8px">ColdSend</h1>
        <p style="color:#a3a3a3">${message}</p>
      </div>
    </body></html>`,
    { status: 200, headers: { "Content-Type": "text/html" } }
  );
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { token: string } }
) {
  const payload = decodeToken<{ l: string; u: string; e: string }>(params.token);
  if (!payload?.e || !payload?.u) {
    return page("This unsubscribe link is invalid or expired.");
  }

  try {
    const db = createAdminClient();
    await db
      .from("suppression_list")
      .upsert(
        { user_id: payload.u, email: payload.e.toLowerCase(), reason: "unsubscribed" },
        { onConflict: "user_id,email" }
      );
    if (payload.l) {
      await db
        .from("leads")
        .update({ status: "unsubscribed", next_send_at: null })
        .eq("id", payload.l);
    }
  } catch {
    return page("Something went wrong. Please try again later.");
  }

  return page("You've been unsubscribed and won't receive further emails.");
}
