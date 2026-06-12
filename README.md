# ColdSend

A stripped-down cold email pipeline for solo developers and indie hackers.
CSV in → AI-personalised sequences out, with auto follow-ups, open/click
tracking, and deliverability basics — without the Instantly/Lemlist price tag.

Built with **Next.js 14 (App Router)**, **Supabase** (Postgres + Auth),
**Resend** (sending), **Anthropic claude-sonnet-4-5** (personalisation), and
**Vercel Cron** (scheduled sends).

## Features

- **Auth** — email/password + Google OAuth via Supabase Auth.
- **CSV upload** — parse, validate emails, dedupe, store leads with custom fields.
- **Sequence builder** — multi-step sequences with per-step delay, subject & body
  placeholders (`{{first_name}}`, `{{company}}`, `{{ai_opener}}`, custom fields).
- **AI personalisation** — Claude writes a 1–2 sentence opener per lead.
- **Sending engine** — Vercel Cron (every 15 min) sends due emails via Resend
  and logs status per lead per step.
- **Open/click tracking** — 1×1 pixel for opens, redirect wrapping for clicks.
- **Auto follow-ups** — next step queues after the configured delay; the sequence
  stops automatically when a lead replies (inbound webhook or manual toggle),
  bounces, or unsubscribes.
- **Dashboard** — per-campaign sent/opened/clicked/replied + reply rate, and a
  per-lead timeline.
- **Deliverability** — per-account hourly rate limit, daily cap, 2-week warm-up
  ramp, business-hours-only sending, auto unsubscribe link + suppression list.
- **Settings** — own Resend key/domain, schedule, timezone, rate limits, warm-up.

## Quick start (local)

```bash
npm install
cp .env.example .env.local   # fill in the values below
npm run dev
```

### 1. Supabase

1. Create a project at https://supabase.com.
2. In **SQL Editor**, run the contents of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   (or `supabase db push` with the CLI). This creates all tables, RLS policies,
   and the trigger that auto-creates a `settings` row per user.
3. Copy the **Project URL**, **anon key**, and **service role key** into
   `.env.local`.
4. (Optional) Enable **Google** under Authentication → Providers and add the
   redirect URL `https://YOUR_DOMAIN/auth/callback`.

### 2. Resend

1. Create an account at https://resend.com and verify your sending domain.
2. Add the API key + from address to `.env.local` (or per-user in **Settings**).
3. (Optional) Point a Resend **webhook** / inbound route at
   `/api/webhooks/resend` to auto-detect replies and bounces.

### 3. Anthropic

Add `ANTHROPIC_API_KEY`. Without it the app falls back to a generic opener so the
pipeline still runs.

### 4. App secrets

Set `NEXT_PUBLIC_APP_URL`, a long random `TRACKING_SECRET`, and a `CRON_SECRET`.

## Deploy to Vercel

```bash
vercel link
# add every var from .env.example in the Vercel dashboard (Project → Settings → Environment Variables)
vercel --prod
```

`vercel.json` registers the cron job:

```json
{ "crons": [{ "path": "/api/cron/send", "schedule": "*/15 * * * *" }] }
```

Vercel calls `/api/cron/send` every 15 minutes with
`Authorization: Bearer $CRON_SECRET`. The route processes every account's due
leads, respecting rate limits, warm-up, business hours, and suppression.

## Database schema

See [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql):
`settings`, `campaigns`, `sequence_steps`, `leads`, `email_events`,
`suppression_list`. All tables have RLS so users only see their own data; the
cron job and tracking/webhook endpoints use the service-role key.

## How sending works

1. CSV import creates `leads` with `current_step = 0` and `next_send_at = now`.
2. The cron job picks due leads (`status = active`, `next_send_at <= now`) within
   the account's hourly/daily/warm-up budget and business hours.
3. For each lead it generates (and caches) an AI opener, renders the step
   template, wraps links + adds a tracking pixel and unsubscribe footer, sends
   via Resend, and logs a `sent` event.
4. It advances `current_step` and schedules `next_send_at` using the next step's
   `delay_days`. When a lead replies/bounces/unsubscribes the sequence stops.
