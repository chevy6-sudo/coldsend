"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { parseLeadsCsv } from "@/lib/csv";
import { generateOpener } from "@/lib/anthropic";
import { getAppUrl } from "@/lib/env";
import type { Lead, FormState } from "@/lib/types";

async function requireUser() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export async function signInWithPassword(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  redirect("/dashboard");
}

export async function signUpWithPassword(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const supabase = createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${getAppUrl()}/auth/callback` },
  });
  if (error) return { error: error.message };
  return { ok: true, message: "Check your email to confirm your account, then sign in." };
}

export async function signInWithGoogle(): Promise<void> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${getAppUrl()}/auth/callback?next=/dashboard` },
  });
  if (error) throw new Error(error.message);
  if (data.url) redirect(data.url);
}

export async function signOut() {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

// ---------------------------------------------------------------------------
// Campaigns
// ---------------------------------------------------------------------------
export async function createCampaign(formData: FormData): Promise<void> {
  const { supabase, user } = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const { data, error } = await supabase
    .from("campaigns")
    .insert({ name, user_id: user.id })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/campaigns");
  redirect(`/campaigns/${data.id}`);
}

export async function updateCampaignStatus(campaignId: string, status: string) {
  const { supabase } = await requireUser();
  await supabase.from("campaigns").update({ status }).eq("id", campaignId);
  revalidatePath(`/campaigns/${campaignId}`);
  revalidatePath("/campaigns");
}

export async function deleteCampaign(campaignId: string) {
  const { supabase } = await requireUser();
  await supabase.from("campaigns").delete().eq("id", campaignId);
  revalidatePath("/campaigns");
  redirect("/campaigns");
}

// ---------------------------------------------------------------------------
// Sequence steps
// ---------------------------------------------------------------------------
export async function saveSequence(
  campaignId: string,
  steps: { id?: string; step_order: number; delay_days: number; subject: string; body: string }[]
) {
  const { supabase } = await requireUser();

  // Replace-all strategy: delete removed steps, upsert the rest.
  const { data: existing } = await supabase
    .from("sequence_steps")
    .select("id")
    .eq("campaign_id", campaignId);
  const keepIds = new Set(steps.filter((s) => s.id).map((s) => s.id));
  const toDelete = (existing ?? []).filter((e) => !keepIds.has(e.id)).map((e) => e.id);
  if (toDelete.length) {
    await supabase.from("sequence_steps").delete().in("id", toDelete);
  }

  for (const step of steps) {
    const payload = {
      campaign_id: campaignId,
      step_order: step.step_order,
      delay_days: step.delay_days,
      subject: step.subject,
      body: step.body,
    };
    if (step.id) {
      await supabase.from("sequence_steps").update(payload).eq("id", step.id);
    } else {
      await supabase.from("sequence_steps").insert(payload);
    }
  }

  revalidatePath(`/campaigns/${campaignId}`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Leads / CSV
// ---------------------------------------------------------------------------
export async function importLeadsCsv(campaignId: string, csvText: string) {
  const { supabase, user } = await requireUser();

  // Ownership check.
  const { data: campaign } = await supabase
    .from("campaigns")
    .select("id")
    .eq("id", campaignId)
    .eq("user_id", user.id)
    .single();
  if (!campaign) return { error: "Campaign not found" };

  const parsed = parseLeadsCsv(csvText);

  // Suppression filter.
  const { data: suppressed } = await supabase
    .from("suppression_list")
    .select("email")
    .eq("user_id", user.id);
  const suppressedSet = new Set((suppressed ?? []).map((s) => s.email.toLowerCase()));

  const rows = parsed.valid
    .filter((l) => !suppressedSet.has(l.email))
    .map((l) => ({
      campaign_id: campaignId,
      email: l.email,
      first_name: l.first_name || null,
      company: l.company || null,
      custom_fields: l.custom_fields,
      status: "active",
      current_step: 0,
      next_send_at: new Date().toISOString(),
    }));

  let inserted = 0;
  if (rows.length) {
    // Ignore conflicts on (campaign_id, email) to dedupe against existing leads.
    const { data, error } = await supabase
      .from("leads")
      .upsert(rows, { onConflict: "campaign_id,email", ignoreDuplicates: true })
      .select("id");
    if (error) return { error: error.message };
    inserted = data?.length ?? 0;
  }

  revalidatePath(`/campaigns/${campaignId}`);
  revalidatePath("/leads");
  return {
    ok: true,
    inserted,
    invalid: parsed.invalid.length,
    duplicates: parsed.duplicates + (rows.length - inserted),
    suppressed: parsed.valid.length - rows.length,
    totalRows: parsed.totalRows,
  };
}

export async function markLeadReplied(leadId: string) {
  const { supabase } = await requireUser();
  const { data: lead } = await supabase
    .from("leads")
    .select("id, campaign_id")
    .eq("id", leadId)
    .single();
  if (!lead) return { error: "Lead not found" };
  await supabase.from("email_events").insert({
    lead_id: leadId,
    campaign_id: lead.campaign_id,
    event_type: "replied",
    metadata: { source: "manual" },
  });
  await supabase
    .from("leads")
    .update({ status: "replied", next_send_at: null })
    .eq("id", leadId);
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return { ok: true };
}

export async function setLeadStatus(leadId: string, status: string) {
  const { supabase } = await requireUser();
  const patch: Record<string, unknown> = { status };
  if (status === "active") patch.next_send_at = new Date().toISOString();
  if (status === "paused") patch.next_send_at = null;
  await supabase.from("leads").update(patch).eq("id", leadId);
  revalidatePath(`/leads/${leadId}`);
  revalidatePath("/leads");
  return { ok: true };
}

export async function deleteLead(leadId: string) {
  const { supabase } = await requireUser();
  await supabase.from("leads").delete().eq("id", leadId);
  revalidatePath("/leads");
  return { ok: true };
}

export async function regenerateOpener(leadId: string) {
  const { supabase } = await requireUser();
  const { data: lead } = await supabase
    .from("leads")
    .select("id, first_name, company, custom_fields")
    .eq("id", leadId)
    .single();
  if (!lead) return { error: "Lead not found" };
  const opener = await generateOpener(lead as Pick<Lead, "first_name" | "company" | "custom_fields">);
  await supabase.from("leads").update({ ai_opener: opener }).eq("id", leadId);
  revalidatePath(`/leads/${leadId}`);
  return { ok: true, opener };
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
export async function saveSettings(formData: FormData) {
  const { supabase, user } = await requireUser();

  const num = (k: string, d: number) => {
    const v = Number(formData.get(k));
    return Number.isFinite(v) ? v : d;
  };

  const patch = {
    user_id: user.id,
    resend_api_key: String(formData.get("resend_api_key") ?? "") || null,
    from_email: String(formData.get("from_email") ?? "") || null,
    from_name: String(formData.get("from_name") ?? "") || null,
    sending_domain: String(formData.get("sending_domain") ?? "") || null,
    timezone: String(formData.get("timezone") ?? "UTC"),
    max_sends_per_hour: num("max_sends_per_hour", 20),
    daily_send_cap: num("daily_send_cap", 100),
    business_hours_only: formData.get("business_hours_only") === "on",
    business_hour_start: num("business_hour_start", 9),
    business_hour_end: num("business_hour_end", 17),
    warmup_enabled: formData.get("warmup_enabled") === "on",
    warmup_start_date: String(formData.get("warmup_start_date") ?? "") || null,
    warmup_start_volume: num("warmup_start_volume", 5),
    warmup_target_volume: num("warmup_target_volume", 100),
  };

  const { error } = await supabase
    .from("settings")
    .upsert(patch, { onConflict: "user_id" });
  if (error) return { error: error.message };
  revalidatePath("/settings");
  return { ok: true, message: "Settings saved." };
}

export async function removeSuppression(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("suppression_list").delete().eq("id", id);
  revalidatePath("/settings");
  return { ok: true };
}
