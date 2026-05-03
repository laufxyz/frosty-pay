-- ============================================================
-- Frosty Pay — Migration 002: Appointments RLS
-- Execute no Supabase Dashboard → SQL Editor
-- ============================================================

alter table public.appointments enable row level security;

create policy "appointments: all ops on own rows"
  on public.appointments
  for all
  using  (auth.uid() = user_id)
  with check (auth.uid() = user_id);
