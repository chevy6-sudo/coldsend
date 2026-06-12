-- ColdSend initial schema
-- Run via Supabase SQL editor or `supabase db push`.

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- Per-account settings (1 row per auth user).
create table if not exists public.settings (
  user_id            uuid primary key references auth.users(id) on delete cascade,
  resend_api_key     text,
  from_email         text,
  from_name          text,
  sending_domain     text,
  max_sends_per_hour integer not null default 20,
  daily_send_cap     integer not null default 100,
  business_hours_only boolean not null default true,
  business_hour_start integer not null default 9,   -- local hour 0-23
  business_hour_end   integer not null default 17,  -- local hour 0-23
  timezone           text not null default 'UTC',
  warmup_enabled     boolean not null default false,
  warmup_start_date  date,
  warmup_start_volume integer not null default 5,
  warmup_target_volume integer not null default 100,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.campaigns (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  status     text not null default 'active', -- active | paused | archived
  created_at timestamptz not null default now()
);
create index if not exists campaigns_user_id_idx on public.campaigns(user_id);

create table if not exists public.sequence_steps (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  step_order  integer not null,             -- 1-based ordering
  delay_days  integer not null default 0,   -- days after previous step
  subject     text not null default '',
  body        text not null default '',
  created_at  timestamptz not null default now(),
  unique (campaign_id, step_order)
);
create index if not exists sequence_steps_campaign_idx on public.sequence_steps(campaign_id);

create table if not exists public.leads (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references public.campaigns(id) on delete cascade,
  email         text not null,
  first_name    text,
  company       text,
  custom_fields jsonb not null default '{}'::jsonb,
  status        text not null default 'active', -- active | replied | bounced | unsubscribed | completed | paused
  current_step  integer not null default 0,     -- number of steps already sent
  ai_opener     text,
  next_send_at  timestamptz default now(),
  last_sent_at  timestamptz,
  created_at    timestamptz not null default now(),
  unique (campaign_id, email)
);
create index if not exists leads_campaign_idx on public.leads(campaign_id);
create index if not exists leads_due_idx on public.leads(status, next_send_at);

create table if not exists public.email_events (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid not null references public.leads(id) on delete cascade,
  step_id     uuid references public.sequence_steps(id) on delete set null,
  campaign_id uuid references public.campaigns(id) on delete cascade,
  event_type  text not null, -- sent | opened | clicked | replied | bounced | failed
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists email_events_lead_idx on public.email_events(lead_id);
create index if not exists email_events_campaign_idx on public.email_events(campaign_id);
create index if not exists email_events_type_idx on public.email_events(event_type);

create table if not exists public.suppression_list (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  email      text not null,
  reason     text not null default 'unsubscribed', -- unsubscribed | bounced | manual
  created_at timestamptz not null default now(),
  unique (user_id, email)
);
create index if not exists suppression_user_idx on public.suppression_list(user_id);

-- ---------------------------------------------------------------------------
-- updated_at trigger for settings
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists settings_updated_at on public.settings;
create trigger settings_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

-- Auto-create a settings row when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.settings (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.settings         enable row level security;
alter table public.campaigns        enable row level security;
alter table public.sequence_steps   enable row level security;
alter table public.leads            enable row level security;
alter table public.email_events     enable row level security;
alter table public.suppression_list enable row level security;

-- settings: owner only
drop policy if exists "settings_owner" on public.settings;
create policy "settings_owner" on public.settings
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- campaigns: owner only
drop policy if exists "campaigns_owner" on public.campaigns;
create policy "campaigns_owner" on public.campaigns
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- sequence_steps: via campaign ownership
drop policy if exists "sequence_steps_owner" on public.sequence_steps;
create policy "sequence_steps_owner" on public.sequence_steps
  for all using (
    campaign_id in (select id from public.campaigns where user_id = auth.uid())
  ) with check (
    campaign_id in (select id from public.campaigns where user_id = auth.uid())
  );

-- leads: via campaign ownership
drop policy if exists "leads_owner" on public.leads;
create policy "leads_owner" on public.leads
  for all using (
    campaign_id in (select id from public.campaigns where user_id = auth.uid())
  ) with check (
    campaign_id in (select id from public.campaigns where user_id = auth.uid())
  );

-- email_events: via lead -> campaign ownership
drop policy if exists "email_events_owner" on public.email_events;
create policy "email_events_owner" on public.email_events
  for all using (
    lead_id in (
      select l.id from public.leads l
      join public.campaigns c on c.id = l.campaign_id
      where c.user_id = auth.uid()
    )
  ) with check (
    lead_id in (
      select l.id from public.leads l
      join public.campaigns c on c.id = l.campaign_id
      where c.user_id = auth.uid()
    )
  );

-- suppression_list: owner only
drop policy if exists "suppression_owner" on public.suppression_list;
create policy "suppression_owner" on public.suppression_list
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
