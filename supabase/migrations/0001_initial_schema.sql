create extension if not exists pgcrypto;

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create type app_role as enum ('buyer', 'seller', 'admin');
create type profile_status as enum ('active', 'pending', 'suspended');
create type verification_status as enum ('pending', 'verified', 'suspended');
create type product_category as enum ('bovins', 'ovins', 'caprins', 'volailles');
create type sale_mode as enum ('unit', 'lot');
create type product_status as enum ('draft', 'published', 'paused', 'sold');
create type buyer_type as enum ('ceremonie', 'professionnel');
create type payment_mode as enum ('installment', 'full');
create type order_status as enum (
  'reservation_pending',
  'deposit_paid',
  'partially_paid',
  'fully_paid',
  'completed',
  'cancelled'
);
create type escrow_status as enum (
  'awaiting_deposit',
  'funds_blocked',
  'awaiting_release',
  'released',
  'disputed',
  'refunded'
);
create type milestone_status as enum ('pending', 'paid', 'locked', 'cancelled');
create type payment_status as enum ('initiated', 'succeeded', 'failed', 'refunded');
create type dispute_status as enum ('open', 'in_review', 'resolved', 'rejected');
create type escrow_decision as enum ('hold', 'release', 'partial_release', 'refund');

create table if not exists app_users (
  id uuid primary key default gen_random_uuid(),
  role app_role not null,
  full_name text not null,
  phone text not null unique,
  email text unique,
  status profile_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists buyer_profiles (
  user_id uuid primary key references app_users(id) on delete cascade,
  preferred_buyer_type buyer_type,
  city text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists seller_profiles (
  user_id uuid primary key references app_users(id) on delete cascade,
  display_name text not null,
  verification_status verification_status not null default 'pending',
  city text,
  area text,
  description text,
  verified_at timestamptz,
  suspended_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references app_users(id) on delete restrict,
  slug text not null unique,
  title text not null,
  category product_category not null,
  species text not null,
  location_label text not null,
  sale_mode sale_mode not null,
  quantity_label text not null,
  age_estimate text,
  weight_estimate text,
  price_fcfa bigint not null check (price_fcfa > 0),
  deposit_amount_fcfa bigint not null check (deposit_amount_fcfa > 0),
  payment_eligible boolean not null default false,
  status product_status not null default 'draft',
  summary text not null,
  description text not null,
  available_from date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists product_photos (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete restrict,
  buyer_id uuid not null references app_users(id) on delete restrict,
  seller_id uuid not null references app_users(id) on delete restrict,
  buyer_type buyer_type not null,
  payment_mode payment_mode not null,
  order_status order_status not null default 'reservation_pending',
  escrow_status escrow_status not null default 'awaiting_deposit',
  total_amount_fcfa bigint not null check (total_amount_fcfa > 0),
  deposit_amount_fcfa bigint not null check (deposit_amount_fcfa > 0),
  event_date date,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists order_milestones (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  label text not null,
  amount_fcfa bigint not null check (amount_fcfa > 0),
  due_at date,
  due_label text,
  status milestone_status not null default 'pending',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  milestone_id uuid references order_milestones(id) on delete set null,
  amount_fcfa bigint not null check (amount_fcfa > 0),
  provider text,
  provider_reference text,
  status payment_status not null default 'initiated',
  paid_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists escrow_releases (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  decision escrow_decision not null,
  amount_fcfa bigint check (amount_fcfa is null or amount_fcfa >= 0),
  decided_by uuid references app_users(id) on delete set null,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists disputes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  opened_by uuid not null references app_users(id) on delete restrict,
  status dispute_status not null default 'open',
  reason text not null,
  resolution_note text,
  resolved_by uuid references app_users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  resolved_at timestamptz
);

create index if not exists idx_products_seller_id on products(seller_id);
create index if not exists idx_products_status_category on products(status, category);
create index if not exists idx_product_photos_product_id on product_photos(product_id);
create index if not exists idx_orders_buyer_id on orders(buyer_id);
create index if not exists idx_orders_seller_id on orders(seller_id);
create index if not exists idx_orders_status on orders(order_status, escrow_status);
create index if not exists idx_order_milestones_order_id on order_milestones(order_id);
create index if not exists idx_payments_order_id on payments(order_id);
create index if not exists idx_disputes_order_id on disputes(order_id);

create trigger trg_app_users_updated_at
before update on app_users
for each row
execute function set_updated_at();

create trigger trg_buyer_profiles_updated_at
before update on buyer_profiles
for each row
execute function set_updated_at();

create trigger trg_seller_profiles_updated_at
before update on seller_profiles
for each row
execute function set_updated_at();

create trigger trg_products_updated_at
before update on products
for each row
execute function set_updated_at();

create trigger trg_orders_updated_at
before update on orders
for each row
execute function set_updated_at();

create trigger trg_order_milestones_updated_at
before update on order_milestones
for each row
execute function set_updated_at();

