-- Phone alerts (web push) for ANSR staff. Each phone that turns alerts on saves a subscription;
-- the voice server sends to staff phones with the private key kept in Vault (ansr_vapid_private).
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.push_vapid_private()
returns text
language sql
security definer
set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'ansr_vapid_private' limit 1;
$$;
revoke execute on function public.push_vapid_private() from public, anon, authenticated;
