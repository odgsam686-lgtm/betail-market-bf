create table if not exists payment_reminder_dispatches (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  milestone_id uuid not null references order_milestones(id) on delete cascade,
  recipient_user_id uuid not null references app_users(id) on delete cascade,
  recipient_role app_role not null,
  channel text not null check (channel in ('email', 'sms', 'whatsapp')),
  stage text not null check (stage in ('three_days', 'tomorrow', 'today')),
  provider text,
  sent_to text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  unique (order_id, milestone_id, recipient_user_id, channel, stage)
);

create index if not exists idx_payment_reminder_dispatches_recipient
on payment_reminder_dispatches(recipient_user_id, created_at desc);

create index if not exists idx_payment_reminder_dispatches_milestone
on payment_reminder_dispatches(milestone_id, created_at desc);
