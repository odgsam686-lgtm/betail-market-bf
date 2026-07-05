create type payment_method_type as enum ('orange_money', 'moov_money', 'bank_account');
create type withdrawal_request_status as enum ('pending', 'processed', 'rejected');

create table if not exists seller_payment_methods (
  id uuid primary key default gen_random_uuid(),
  seller_user_id uuid not null references app_users(id) on delete cascade,
  method_type payment_method_type not null,
  account_label text,
  account_value text not null,
  is_primary boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (seller_user_id, method_type)
);

create table if not exists seller_notification_preferences (
  seller_user_id uuid primary key references app_users(id) on delete cascade,
  order_notifications_enabled boolean not null default true,
  payment_notifications_enabled boolean not null default true,
  delivery_notifications_enabled boolean not null default true,
  message_notifications_enabled boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  seller_user_id uuid not null references app_users(id) on delete cascade,
  amount_fcfa bigint not null check (amount_fcfa > 0),
  payout_method_type payment_method_type,
  payout_target text,
  status withdrawal_request_status not null default 'pending',
  note text,
  requested_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_seller_payment_methods_user_id
on seller_payment_methods(seller_user_id);

create index if not exists idx_withdrawal_requests_seller_user_id
on withdrawal_requests(seller_user_id, status, requested_at desc);

create trigger trg_seller_payment_methods_updated_at
before update on seller_payment_methods
for each row
execute function set_updated_at();

create trigger trg_seller_notification_preferences_updated_at
before update on seller_notification_preferences
for each row
execute function set_updated_at();

create trigger trg_withdrawal_requests_updated_at
before update on withdrawal_requests
for each row
execute function set_updated_at();
