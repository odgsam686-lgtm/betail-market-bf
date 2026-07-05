alter table app_users
add column if not exists session_version integer not null default 1;

alter table app_users
add column if not exists phone_verified_at timestamptz;

create type seller_account_request_type as enum ('account_deletion');
create type seller_account_request_status as enum ('open', 'processed', 'rejected');

create table if not exists seller_account_requests (
  id uuid primary key default gen_random_uuid(),
  seller_user_id uuid not null references app_users(id) on delete cascade,
  request_type seller_account_request_type not null default 'account_deletion',
  status seller_account_request_status not null default 'open',
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_seller_account_requests_seller_id
on seller_account_requests(seller_user_id, status, created_at desc);

create trigger trg_seller_account_requests_updated_at
before update on seller_account_requests
for each row
execute function set_updated_at();
