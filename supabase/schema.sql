-- ============================================================
-- Frosty Pay — Supabase Schema
-- ============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================
-- USERS
-- Each row represents a business owner account.
-- ============================================================
create table users (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  full_name     text not null,
  business_name text not null,
  business_type text not null check (
    business_type in ('barbearia', 'clinica_estetica', 'consultorio_medico', 'escritorio', 'outro')
  ),
  phone         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ============================================================
-- APPOINTMENTS
-- Each row is one scheduled appointment for a client.
-- ============================================================
create table appointments (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references users(id) on delete cascade,
  client_name    text not null,
  client_phone   text not null,
  client_email   text,
  service        text not null,
  scheduled_at   timestamptz not null,
  amount_cents   integer not null check (amount_cents >= 0),
  status         text not null default 'pending' check (
    status in ('pending', 'paid', 'confirmed', 'cancelled', 'no_show')
  ),
  payment_link   text,
  payment_id     text,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index idx_appointments_user_id    on appointments(user_id);
create index idx_appointments_status     on appointments(status);
create index idx_appointments_scheduled  on appointments(scheduled_at);

-- ============================================================
-- PACKAGES
-- Service packages created by the business owner.
-- ============================================================
create table packages (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references users(id) on delete cascade,
  name          text not null,
  description   text,
  session_count integer not null check (session_count > 0),
  amount_cents  integer not null check (amount_cents >= 0),
  valid_days    integer not null default 90,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index idx_packages_user_id on packages(user_id);

-- ============================================================
-- CLIENT_PACKAGES
-- Tracks which clients purchased which packages.
-- ============================================================
create table client_packages (
  id                uuid primary key default gen_random_uuid(),
  package_id        uuid not null references packages(id) on delete restrict,
  user_id           uuid not null references users(id) on delete cascade,
  client_name       text not null,
  client_phone      text not null,
  client_email      text,
  sessions_total    integer not null,
  sessions_used     integer not null default 0,
  purchased_at      timestamptz not null default now(),
  expires_at        timestamptz not null,
  payment_id        text,
  status            text not null default 'active' check (
    status in ('active', 'exhausted', 'expired', 'cancelled')
  ),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  constraint sessions_used_lte_total check (sessions_used <= sessions_total)
);

create index idx_client_packages_user_id    on client_packages(user_id);
create index idx_client_packages_package_id on client_packages(package_id);
create index idx_client_packages_status     on client_packages(status);

-- ============================================================
-- SUBSCRIPTIONS
-- Recurring subscription plans sold to clients.
-- ============================================================
create table subscriptions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references users(id) on delete cascade,
  client_name     text not null,
  client_phone    text not null,
  client_email    text,
  plan_name       text not null,
  amount_cents    integer not null check (amount_cents >= 0),
  interval        text not null default 'monthly' check (
    interval in ('weekly', 'biweekly', 'monthly', 'quarterly')
  ),
  status          text not null default 'active' check (
    status in ('active', 'paused', 'cancelled', 'past_due')
  ),
  payment_provider_id  text,
  current_period_start timestamptz,
  current_period_end   timestamptz,
  cancelled_at         timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_subscriptions_user_id on subscriptions(user_id);
create index idx_subscriptions_status  on subscriptions(status);

-- ============================================================
-- Auto-update updated_at on all tables
-- ============================================================
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_users_updated_at
  before update on users
  for each row execute function set_updated_at();

create trigger trg_appointments_updated_at
  before update on appointments
  for each row execute function set_updated_at();

create trigger trg_packages_updated_at
  before update on packages
  for each row execute function set_updated_at();

create trigger trg_client_packages_updated_at
  before update on client_packages
  for each row execute function set_updated_at();

create trigger trg_subscriptions_updated_at
  before update on subscriptions
  for each row execute function set_updated_at();
