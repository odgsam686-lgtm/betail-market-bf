create table if not exists public.keepalive_probe (
  id bigserial primary key,
  label text not null default 'ok',
  created_at timestamptz not null default timezone('utc', now())
);

insert into public.keepalive_probe (label)
select 'ok'
where not exists (
  select 1 from public.keepalive_probe
);

grant usage on schema public to anon;
grant select on public.keepalive_probe to anon;
