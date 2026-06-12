import { createAdminClient } from "@/lib/supabase/admin";
import { generateOpener } from "@/lib/anthropic";
import { sendEmail } from "@/lib/mailer";
import { renderTemplate } from "@/lib/template";
import { trackingPixelTag, wrapLinks, unsubscribeUrl } from "@/lib/tracking";
import { env } from "@/lib/env";
import type { Lead, SequenceStep, Settings } from "@/lib/types";

type Db = ReturnType<typeof createAdminClient>;

export interface CycleResult {
  processedUsers: number;
  attempted: number;
  sent: number;
  failed: number;
  skipped: number;
  details: string[];
}

/** Current hour (0-23) in a given IANA timezone. */
function hourInTimezone(tz: string, now = new Date()): number {
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hour: "numeric",
      hour12: false,
    });
    return parseInt(fmt.format(now), 10) % 24;
  } catch {
    return now.getUTCHours();
  }
}

/** YYYY-MM-DD in a given timezone, used for daily caps. */
function dayInTimezone(tz: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

/** Linear warm-up volume between start and target over 14 days. */
function warmupDailyVolume(s: Settings): number {
  if (!s.warmup_enabled || !s.warmup_start_date) return s.daily_send_cap;
  const start = new Date(s.warmup_start_date + "T00:00:00Z").getTime();
  const days = Math.floor((Date.now() - start) / (1000 * 60 * 60 * 24));
  const span = 14;
  if (days >= span) return s.warmup_target_volume;
  if (days < 0) return s.warmup_start_volume;
  const ratio = days / span;
  const vol = Math.round(
    s.warmup_start_volume + (s.warmup_target_volume - s.warmup_start_volume) * ratio
  );
  return Math.min(vol, s.daily_send_cap);
}

async function countSent(db: Db, userId: string, sinceIso: string): Promise<number> {
  const { data: campaigns } = await db
    .from("campaigns")
    .select("id")
    .eq("user_id", userId);
  const ids = (campaigns ?? []).map((c) => c.id);
  if (ids.length === 0) return 0;
  const { count } = await db
    .from("email_events")
    .select("id", { count: "exact", head: true })
    .in("campaign_id", ids)
    .eq("event_type", "sent")
    .gte("created_at", sinceIso);
  return count ?? 0;
}

export async function runSendingCycle(): Promise<CycleResult> {
  const db = createAdminClient();
  const result: CycleResult = {
    processedUsers: 0,
    attempted: 0,
    sent: 0,
    failed: 0,
    skipped: 0,
    details: [],
  };

  const { data: settingsRows, error } = await db.from("settings").select("*");
  if (error) {
    result.details.push(`settings query failed: ${error.message}`);
    return result;
  }

  const now = new Date();
  const nowIso = now.toISOString();

  for (const settings of (settingsRows ?? []) as Settings[]) {
    result.processedUsers += 1;
    const userId = settings.user_id;

    // Business hours gate.
    if (settings.business_hours_only) {
      const hr = hourInTimezone(settings.timezone, now);
      if (hr < settings.business_hour_start || hr >= settings.business_hour_end) {
        result.details.push(`user ${userId}: outside business hours (${hr}:00 ${settings.timezone})`);
        continue;
      }
    }

    // Rate / volume budget.
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const startOfDay = `${dayInTimezone(settings.timezone, now)}T00:00:00Z`;
    const sentLastHour = await countSent(db, userId, oneHourAgo);
    const sentToday = await countSent(db, userId, startOfDay);

    const hourlyRemaining = Math.max(0, settings.max_sends_per_hour - sentLastHour);
    const dailyBudget = warmupDailyVolume(settings);
    const dailyRemaining = Math.max(0, dailyBudget - sentToday);
    let budget = Math.min(hourlyRemaining, dailyRemaining);

    if (budget <= 0) {
      result.details.push(`user ${userId}: budget exhausted (hour ${hourlyRemaining}, day ${dailyRemaining})`);
      continue;
    }

    // Active campaigns for this user.
    const { data: campaigns } = await db
      .from("campaigns")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active");
    const campaignIds = (campaigns ?? []).map((c) => c.id);
    if (campaignIds.length === 0) continue;

    // Suppression set.
    const { data: suppressed } = await db
      .from("suppression_list")
      .select("email")
      .eq("user_id", userId);
    const suppressedSet = new Set((suppressed ?? []).map((r) => r.email.toLowerCase()));

    // Due leads.
    const { data: dueLeads } = await db
      .from("leads")
      .select("*")
      .in("campaign_id", campaignIds)
      .eq("status", "active")
      .lte("next_send_at", nowIso)
      .order("next_send_at", { ascending: true })
      .limit(budget);

    for (const lead of (dueLeads ?? []) as Lead[]) {
      if (budget <= 0) break;
      result.attempted += 1;

      if (suppressedSet.has(lead.email.toLowerCase())) {
        await db.from("leads").update({ status: "unsubscribed" }).eq("id", lead.id);
        result.skipped += 1;
        continue;
      }

      // Steps for this lead's campaign.
      const { data: steps } = await db
        .from("sequence_steps")
        .select("*")
        .eq("campaign_id", lead.campaign_id)
        .order("step_order", { ascending: true });
      const stepList = (steps ?? []) as SequenceStep[];
      const nextStep = stepList.find((s) => s.step_order === lead.current_step + 1);

      if (!nextStep) {
        await db.from("leads").update({ status: "completed", next_send_at: null }).eq("id", lead.id);
        result.skipped += 1;
        continue;
      }

      // Account settings: from + key.
      const fromEmail = settings.from_email || env.defaultFromEmail;
      const fromName = settings.from_name || env.defaultFromName;
      const apiKey = settings.resend_api_key || env.resendApiKey;
      if (!fromEmail || !apiKey) {
        result.details.push(`user ${userId}: missing from_email/resend key — skipping`);
        break;
      }

      // AI opener (cached on lead).
      let opener = lead.ai_opener;
      if (!opener) {
        opener = await generateOpener(lead);
        await db.from("leads").update({ ai_opener: opener }).eq("id", lead.id);
      }

      const leadForRender = { ...lead, ai_opener: opener };
      const subject = renderTemplate(nextStep.subject, leadForRender);
      let body = renderTemplate(nextStep.body, leadForRender);
      // Convert newlines to <br> if body looks like plain text.
      if (!/<[a-z][\s\S]*>/i.test(body)) body = body.replace(/\n/g, "<br>");

      const unsub = unsubscribeUrl(lead.id, userId, lead.email);
      body = wrapLinks(body, lead.id, nextStep.id);
      const html = `<div>${body}</div>${trackingPixelTag(lead.id, nextStep.id)}
        <p style="margin-top:24px;font-size:12px;color:#888">
          <a href="${unsub}" style="color:#888">Unsubscribe</a>
        </p>`;

      const sendRes = await sendEmail({
        apiKey,
        from: `${fromName} <${fromEmail}>`,
        to: lead.email,
        subject,
        html,
        headers: { "List-Unsubscribe": `<${unsub}>` },
      });

      if (sendRes.ok) {
        await db.from("email_events").insert({
          lead_id: lead.id,
          step_id: nextStep.id,
          campaign_id: lead.campaign_id,
          event_type: "sent",
          metadata: { resend_id: sendRes.id ?? null },
        });

        const newStep = lead.current_step + 1;
        const following = stepList.find((s) => s.step_order === newStep + 1);
        const nextSendAt = following
          ? new Date(now.getTime() + following.delay_days * 24 * 60 * 60 * 1000).toISOString()
          : null;
        await db
          .from("leads")
          .update({
            current_step: newStep,
            last_sent_at: nowIso,
            next_send_at: nextSendAt,
            status: following ? "active" : "completed",
          })
          .eq("id", lead.id);

        result.sent += 1;
        budget -= 1;
      } else {
        await db.from("email_events").insert({
          lead_id: lead.id,
          step_id: nextStep.id,
          campaign_id: lead.campaign_id,
          event_type: "failed",
          metadata: { error: sendRes.error ?? "unknown" },
        });
        result.failed += 1;
      }
    }
  }

  return result;
}
