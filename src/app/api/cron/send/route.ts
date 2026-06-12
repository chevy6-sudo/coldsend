import { NextResponse, type NextRequest } from "next/server";
import { runSendingCycle } from "@/lib/sending";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Triggered by Vercel Cron every 15 minutes (see vercel.json).
 * Vercel sends `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is set.
 */
export async function GET(request: NextRequest) {
  if (env.cronSecret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${env.cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const result = await runSendingCycle();
  return NextResponse.json({ ok: true, ...result });
}
