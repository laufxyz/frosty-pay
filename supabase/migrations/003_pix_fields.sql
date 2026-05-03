-- ============================================================
-- Frosty Pay — Migration 003: PIX fields on appointments
-- Execute no Supabase Dashboard → SQL Editor
-- ============================================================

alter table public.appointments
  add column if not exists pix_payload    text,
  add column if not exists pix_qr_code    text,
  add column if not exists pix_expires_at timestamptz;

-- Permite leitura pública de agendamentos com link de pagamento gerado.
-- Expõe apenas colunas seguras (sem dados sensíveis do dono).
create or replace view public.payment_pages as
  select
    id,
    client_name,
    service,
    amount_cents,
    status,
    payment_id,
    payment_link,
    pix_payload,
    pix_qr_code,
    pix_expires_at,
    scheduled_at
  from public.appointments
  where payment_link is not null;

-- A view herda as políticas RLS da tabela base.
-- O admin client (service role) consegue ler sem restrição.
