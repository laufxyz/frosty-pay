-- Cria automaticamente um registro em public.users quando um novo usuário
-- é criado em auth.users. Elimina a dependência de sessão no browser após signUp,
-- resolvendo a race condition quando a confirmação de e-mail está ativa.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (
    id,
    email,
    full_name,
    business_name,
    business_type,
    phone
  )
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'business_name', ''),
    coalesce(new.raw_user_meta_data->>'business_type', 'outro'),
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do nothing;  -- idempotente: não falha se já existir

  return new;
end;
$$;

-- Remove trigger anterior se existir
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
