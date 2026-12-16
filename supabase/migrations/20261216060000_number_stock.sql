-- Ready-to-use Irish numbers bought ahead of time, so a new free trial gets a number instantly.
-- The twilio-numbers edge function buys into this table ("stock" action) and takes the oldest
-- one first when an account needs a number. Staff can see it; customers can't.
create table if not exists public.number_stock (
  id uuid primary key default gen_random_uuid(),
  e164 text not null unique,
  twilio_sid text not null unique,
  area_code text,
  bought_at timestamptz not null default now()
);
alter table public.number_stock enable row level security;
create policy "staff read number stock" on public.number_stock for select to authenticated using (public.is_admin());
