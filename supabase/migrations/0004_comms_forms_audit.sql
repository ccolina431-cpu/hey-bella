-- Heybella — 0004: notificaciones, formularios digitales, auditoría

create table notification_templates (
  id uuid primary key default gen_random_uuid(),
  key text not null,
  channel text not null check (channel in ('whatsapp', 'email', 'sms')),
  locale text not null default 'es-ES',
  subject text,
  body text not null,
  variables jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  version int not null default 1,
  unique (key, channel, locale, version)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id),
  staff_id uuid references staff(id),
  channel text not null check (channel in ('whatsapp', 'email', 'sms')),
  template_key text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued', 'sent', 'delivered', 'failed')),
  related_appointment_id uuid references appointments(id),
  attempts int not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_status_idx on notifications (status);

create table automation_jobs (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('reminder_24h', 'reminder_2h', 'review_request', 'next_session_reminder')),
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'done', 'failed', 'cancelled')),
  related_type text,
  related_id uuid,
  attempts int not null default 0,
  last_error text,
  created_at timestamptz not null default now()
);

create index automation_jobs_due_idx on automation_jobs (scheduled_for) where status = 'pending';

create table forms (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('treatment_record', 'consent', 'questionnaire')),
  name text not null,
  version int not null default 1,
  schema jsonb not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references forms(id),
  customer_id uuid not null references customers(id),
  data jsonb not null,
  signature_data text,
  submitted_at timestamptz not null default now(),
  ip_address inet
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_entity_idx on audit_logs (entity_type, entity_id);
