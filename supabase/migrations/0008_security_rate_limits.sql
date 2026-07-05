create table if not exists security_rate_limit_buckets (
  subject_hash text primary key,
  action text not null,
  scope_hash text not null,
  identity_hash text not null,
  window_ms integer not null check (window_ms > 0),
  limit_count integer not null check (limit_count > 0),
  hits integer not null default 0 check (hits >= 0),
  reset_at timestamptz not null,
  last_seen_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_security_rate_limit_buckets_action
on security_rate_limit_buckets(action, reset_at desc);

create index if not exists idx_security_rate_limit_buckets_scope
on security_rate_limit_buckets(scope_hash, reset_at desc);

create table if not exists security_rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  subject_hash text not null,
  scope_hash text not null,
  identity_hash text not null,
  key_parts text[] not null default '{}'::text[],
  blocked boolean not null default true,
  limit_count integer not null check (limit_count > 0),
  window_ms integer not null check (window_ms > 0),
  retry_after_seconds integer not null default 0 check (retry_after_seconds >= 0),
  ip_address text,
  user_agent text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_security_rate_limit_events_action
on security_rate_limit_events(action, created_at desc);

create index if not exists idx_security_rate_limit_events_subject
on security_rate_limit_events(subject_hash, created_at desc);

create or replace function consume_rate_limit(
  p_action text,
  p_subject_hash text,
  p_scope_hash text,
  p_identity_hash text,
  p_limit_count integer,
  p_window_ms integer
)
returns table (
  allowed boolean,
  remaining integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := timezone('utc', now());
  v_hits integer;
  v_reset_at timestamptz;
begin
  if p_limit_count <= 0 or p_window_ms <= 0 then
    return query
    select false, 0, 0;
    return;
  end if;

  update security_rate_limit_buckets
  set hits = hits + 1,
      last_seen_at = v_now
  where subject_hash = p_subject_hash
    and reset_at > v_now
    and hits < p_limit_count
  returning security_rate_limit_buckets.hits, security_rate_limit_buckets.reset_at
  into v_hits, v_reset_at;

  if found then
    return query
    select
      true,
      greatest(p_limit_count - v_hits, 0),
      greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer);
    return;
  end if;

  select hits, reset_at
  into v_hits, v_reset_at
  from security_rate_limit_buckets
  where subject_hash = p_subject_hash
    and reset_at > v_now;

  if found then
    return query
    select
      false,
      0,
      greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer);
    return;
  end if;

  insert into security_rate_limit_buckets (
    subject_hash,
    action,
    scope_hash,
    identity_hash,
    window_ms,
    limit_count,
    hits,
    reset_at,
    last_seen_at
  )
  values (
    p_subject_hash,
    p_action,
    p_scope_hash,
    p_identity_hash,
    p_window_ms,
    p_limit_count,
    1,
    v_now + make_interval(secs => p_window_ms::numeric / 1000),
    v_now
  )
  on conflict (subject_hash) do update
  set action = excluded.action,
      scope_hash = excluded.scope_hash,
      identity_hash = excluded.identity_hash,
      window_ms = excluded.window_ms,
      limit_count = excluded.limit_count,
      hits = 1,
      reset_at = excluded.reset_at,
      last_seen_at = v_now
  where security_rate_limit_buckets.reset_at <= v_now
  returning security_rate_limit_buckets.hits, security_rate_limit_buckets.reset_at
  into v_hits, v_reset_at;

  if found then
    return query
    select
      true,
      greatest(p_limit_count - 1, 0),
      greatest(1, ceil(extract(epoch from (v_reset_at - v_now)))::integer);
    return;
  end if;

  select hits, reset_at
  into v_hits, v_reset_at
  from security_rate_limit_buckets
  where subject_hash = p_subject_hash
    and reset_at > v_now;

  return query
  select
    coalesce(v_hits, 0) < p_limit_count,
    greatest(p_limit_count - coalesce(v_hits, 0), 0),
    greatest(1, ceil(extract(epoch from (coalesce(v_reset_at, v_now) - v_now)))::integer);
end;
$$;

create or replace function cleanup_security_rate_limit_data(
  p_bucket_grace_hours integer default 24,
  p_event_keep_days integer default 30
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from security_rate_limit_buckets
  where reset_at < timezone('utc', now()) - make_interval(hours => greatest(p_bucket_grace_hours, 1));

  delete from security_rate_limit_events
  where created_at < timezone('utc', now()) - make_interval(days => greatest(p_event_keep_days, 1));
end;
$$;
