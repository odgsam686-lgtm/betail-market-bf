create table if not exists user_notification_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  notification_key text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, notification_key)
);

create index if not exists idx_user_notification_states_user
on user_notification_states(user_id, updated_at desc);

create trigger trg_user_notification_states_updated_at
before update on user_notification_states
for each row
execute function set_updated_at();
