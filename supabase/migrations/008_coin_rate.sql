-- ============================================================
-- Frosty Pay — Migration 008: coin_rate on users
-- Execute no Supabase Dashboard → SQL Editor
-- ============================================================

-- coinService.ts already reads this column; without it every
-- coin credit silently falls back to rate=1 via the ?? operator.
alter table public.users
  add column if not exists coin_rate numeric not null default 1
    check (coin_rate >= 0);
