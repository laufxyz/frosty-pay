alter table public.users enable row level security;

create policy if not exists "users: select own"
  on public.users for select
  using (auth.uid() = id);

create policy if not exists "users: update own"
  on public.users for update
  using  (auth.uid() = id)
  with check (auth.uid() = id);
