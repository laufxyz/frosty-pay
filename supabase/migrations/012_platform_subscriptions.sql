alter table public.users
  add column if not exists is_active boolean not null default true;

create table if not exists platform_subscriptions (
  id           uuid        primary key default gen_random_uuid(),
  user_id      uuid        not null references users(id) on delete cascade,
  payment_id   text        not null unique,
  plan_name    text        not null,
  amount_cents integer     not null check (amount_cents > 0),
  status       text        not null default 'pending'
                           check (status in ('pending', 'active', 'cancelled')),
  period_start timestamptz,
  period_end   timestamptz,
  created_at   timestamptz not null default now()
);

create index if not exists idx_platform_subs_user_id on platform_subscriptions(user_id);
create index if not exists idx_platform_subs_status  on platform_subscriptions(status);
