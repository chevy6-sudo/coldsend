export type FormState = { error?: string; ok?: boolean; message?: string } | null;

export type CampaignStatus = "active" | "paused" | "archived";

export type LeadStatus =
  | "active"
  | "replied"
  | "bounced"
  | "unsubscribed"
  | "completed"
  | "paused";

export type EventType =
  | "sent"
  | "opened"
  | "clicked"
  | "replied"
  | "bounced"
  | "failed";

export interface Settings {
  user_id: string;
  resend_api_key: string | null;
  from_email: string | null;
  from_name: string | null;
  sending_domain: string | null;
  max_sends_per_hour: number;
  daily_send_cap: number;
  business_hours_only: boolean;
  business_hour_start: number;
  business_hour_end: number;
  timezone: string;
  warmup_enabled: boolean;
  warmup_start_date: string | null;
  warmup_start_volume: number;
  warmup_target_volume: number;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: string;
  user_id: string;
  name: string;
  status: CampaignStatus;
  created_at: string;
}

export interface SequenceStep {
  id: string;
  campaign_id: string;
  step_order: number;
  delay_days: number;
  subject: string;
  body: string;
  created_at: string;
}

export interface Lead {
  id: string;
  campaign_id: string;
  email: string;
  first_name: string | null;
  company: string | null;
  custom_fields: Record<string, string>;
  status: LeadStatus;
  current_step: number;
  ai_opener: string | null;
  next_send_at: string | null;
  last_sent_at: string | null;
  created_at: string;
}

export interface EmailEvent {
  id: string;
  lead_id: string;
  step_id: string | null;
  campaign_id: string | null;
  event_type: EventType;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SuppressionEntry {
  id: string;
  user_id: string;
  email: string;
  reason: string;
  created_at: string;
}

export interface CampaignStats {
  leads: number;
  sent: number;
  opened: number;
  clicked: number;
  replied: number;
  bounced: number;
  openRate: number;
  clickRate: number;
  replyRate: number;
}
