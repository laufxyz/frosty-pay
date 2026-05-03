-- ============================================================
-- Frosty Pay — Migration 001: Services
-- Execute no Supabase Dashboard → SQL Editor
-- ============================================================

create table if not exists public.services (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.users(id) on delete cascade,
  name             text not null,
  price_cents      integer not null check (price_cents >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  emoji            text not null default '✂️',
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_services_user_id on public.services(user_id);

-- Auto-update updated_at
create trigger trg_services_updated_at
  before update on public.services
  for each row execute function set_updated_at();

-- ── Row Level Security ────────────────────────────────────────
alter table public.services enable row level security;

-- Usuário só acessa e modifica seus próprios serviços
create policy "services: all ops on own rows"
  on public.services
  for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);
