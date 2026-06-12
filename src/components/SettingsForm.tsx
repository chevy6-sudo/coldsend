"use client";

import { useFormState, useFormStatus } from "react-dom";
import { saveSettings } from "@/lib/actions";
import type { Settings, FormState } from "@/lib/types";

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
];

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Saving…" : "Save settings"}
    </button>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-5">
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-muted mb-4">{description}</p>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

export default function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action] = useFormState<FormState, FormData>(
    async (_prev, fd) => saveSettings(fd),
    null
  );

  return (
    <form action={action} className="space-y-6 max-w-2xl">
      <Section
        title="Sending domain & Resend"
        description="Connect your own Resend API key and verified sending domain. Leave the key blank to use the platform default (for testing)."
      >
        <div>
          <label className="label" htmlFor="resend_api_key">Resend API key</label>
          <input
            id="resend_api_key"
            name="resend_api_key"
            type="password"
            className="input"
            defaultValue={settings.resend_api_key ?? ""}
            placeholder="re_..."
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="from_name">From name</label>
            <input id="from_name" name="from_name" className="input" defaultValue={settings.from_name ?? ""} placeholder="Jane from Acme" />
          </div>
          <div>
            <label className="label" htmlFor="from_email">From email</label>
            <input id="from_email" name="from_email" type="email" className="input" defaultValue={settings.from_email ?? ""} placeholder="jane@yourdomain.com" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="sending_domain">Sending domain</label>
          <input id="sending_domain" name="sending_domain" className="input" defaultValue={settings.sending_domain ?? ""} placeholder="yourdomain.com" />
        </div>
      </Section>

      <Section
        title="Schedule"
        description="Control when ColdSend is allowed to send. The cron job runs every 15 minutes and respects these windows."
      >
        <div>
          <label className="label" htmlFor="timezone">Timezone</label>
          <select id="timezone" name="timezone" className="input" defaultValue={settings.timezone}>
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="business_hours_only" defaultChecked={settings.business_hours_only} className="accent-[var(--accent)]" />
          Only send during business hours
        </label>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="business_hour_start">Start hour (0–23)</label>
            <input id="business_hour_start" name="business_hour_start" type="number" min={0} max={23} className="input" defaultValue={settings.business_hour_start} />
          </div>
          <div>
            <label className="label" htmlFor="business_hour_end">End hour (0–23)</label>
            <input id="business_hour_end" name="business_hour_end" type="number" min={0} max={23} className="input" defaultValue={settings.business_hour_end} />
          </div>
        </div>
      </Section>

      <Section
        title="Deliverability"
        description="Rate limits protect your domain reputation. Warm-up gradually increases your daily volume over 2 weeks."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="max_sends_per_hour">Max sends / hour</label>
            <input id="max_sends_per_hour" name="max_sends_per_hour" type="number" min={1} className="input" defaultValue={settings.max_sends_per_hour} />
          </div>
          <div>
            <label className="label" htmlFor="daily_send_cap">Daily send cap</label>
            <input id="daily_send_cap" name="daily_send_cap" type="number" min={1} className="input" defaultValue={settings.daily_send_cap} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="warmup_enabled" defaultChecked={settings.warmup_enabled} className="accent-[var(--accent)]" />
          Enable warm-up mode
        </label>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="label" htmlFor="warmup_start_date">Warm-up start date</label>
            <input id="warmup_start_date" name="warmup_start_date" type="date" className="input" defaultValue={settings.warmup_start_date ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="warmup_start_volume">Start volume</label>
            <input id="warmup_start_volume" name="warmup_start_volume" type="number" min={1} className="input" defaultValue={settings.warmup_start_volume} />
          </div>
          <div>
            <label className="label" htmlFor="warmup_target_volume">Target volume</label>
            <input id="warmup_target_volume" name="warmup_target_volume" type="number" min={1} className="input" defaultValue={settings.warmup_target_volume} />
          </div>
        </div>
      </Section>

      <div className="flex items-center gap-3">
        <Save />
        {state?.ok && state.message && <span className="text-sm text-emerald-400">{state.message}</span>}
        {state?.error && <span className="text-sm text-red-400">{state.error}</span>}
      </div>
    </form>
  );
}
