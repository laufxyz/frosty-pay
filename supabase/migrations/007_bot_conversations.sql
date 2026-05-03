-- Persiste o histórico de conversas do bot WhatsApp.
-- Substitui o Map em memória do route handler, que se perde em cold starts
-- e não é compartilhado entre múltiplas instâncias serverless.

-- Garante que a função de updated_at existe (idempotente)
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop table if exists public.bot_conversations cascade;

create table public.bot_conversations (
  id           uuid        primary key default gen_random_uuid(),
  business_id  uuid        not null,
  client_phone text        not null,
  messages     jsonb       not null default '[]'::jsonb,
  updated_at   timestamptz not null default now(),

  unique (business_id, client_phone)
);

create index bot_conversations_business_idx
  on public.bot_conversations (business_id);

create trigger trg_bot_conversations_updated_at
  before update on public.bot_conversations
  for each row
  execute function set_updated_at();

-- Somente service role acessa (bot usa admin client, sem RLS)
alter table public.bot_conversations enable row level security;
