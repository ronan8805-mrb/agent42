-- Elite: card payments on calls.
-- The business connects its own Stripe account (Stripe Connect, set up inside ANSR).
-- On a call ANSR asks the caller to type their card on the keypad (Twilio <Pay>), so
-- the AI never hears the number. The money goes to the business; ANSR keeps a small fee.

-- ---------------------------------------------------------------- settings
create table public.payment_settings (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  connect_account_id text unique,
  charges_enabled boolean not null default false,
  payouts_enabled boolean not null default false,
  details_submitted boolean not null default false,
  -- What ANSR collects on calls: nothing, a deposit, or the full price.
  mode text not null default 'off' check (mode in ('off', 'deposit', 'full')),
  deposit_cents integer not null default 2000 check (deposit_cents between 100 and 100000),
  updated_at timestamptz not null default now()
);
alter table public.payment_settings enable row level security;
create policy "members read payment settings" on public.payment_settings
  for select to authenticated using (public.is_member(business_id) or public.is_admin());

-- ---------------------------------------------------------------- payments taken on calls
create table public.call_payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  call_id uuid references public.calls (id) on delete set null,
  caller_name text,
  caller_phone text,
  description text not null,
  kind text not null default 'deposit' check (kind in ('deposit', 'full', 'other')),
  amount_cents integer not null check (amount_cents between 100 and 500000),
  fee_cents integer not null default 0,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'cancelled', 'refunded', 'partly_refunded')),
  attempts integer not null default 0,
  failure_reason text,
  card_brand text,
  card_last4 text,
  stripe_payment_intent text unique,
  refunded_cents integer not null default 0,
  -- Where Twilio goes back to after the keypad payment (the voice agent's own TwiML URL).
  resume_url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);
create index call_payments_business_idx on public.call_payments (business_id, created_at desc);
alter table public.call_payments enable row level security;
create policy "members read call payments" on public.call_payments
  for select to authenticated using (public.is_member(business_id) or public.is_admin());

-- Booking tag shown on the calendar: null, 'deposit_paid' or 'paid'.
alter table public.bookings add column if not exists payment_status text
  check (payment_status in ('deposit_paid', 'paid'));

-- ---------------------------------------------------------------- owner settings
-- Elite only (or a trial that picked Elite at sign-up).
create or replace function public.business_is_elite(p_business uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.businesses
    where id = p_business and (plan = 'elite' or (plan = 'trial' and chosen_plan = 'elite'))
  );
$$;

create or replace function public.save_payment_settings(p_business uuid, p_mode text, p_deposit_cents integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_member(p_business) or public.is_admin()) then
    raise exception 'Not allowed';
  end if;
  if not public.business_is_elite(p_business) then
    raise exception 'Card payments on calls are part of the Elite plan';
  end if;
  if p_mode not in ('off', 'deposit', 'full') then
    raise exception 'Unknown payment setting';
  end if;
  if p_deposit_cents is null or p_deposit_cents < 100 or p_deposit_cents > 100000 then
    raise exception 'Deposit must be between €1 and €1,000';
  end if;
  insert into public.payment_settings (business_id, mode, deposit_cents, updated_at)
  values (p_business, p_mode, p_deposit_cents, now())
  on conflict (business_id) do update
    set mode = excluded.mode, deposit_cents = excluded.deposit_cents, updated_at = now();
end;
$$;
revoke all on function public.save_payment_settings(uuid, text, integer) from public, anon;
grant execute on function public.save_payment_settings(uuid, text, integer) to authenticated;
revoke all on function public.business_is_elite(uuid) from public, anon;
grant execute on function public.business_is_elite(uuid) to authenticated;

-- ---------------------------------------------------------------- voice agent: start a payment
-- Called by the voice agent (service role) when a caller agrees to pay. The amount comes
-- from the business's settings or the agent's quote; the keypad step reads it from this row only.
create or replace function public.create_call_payment(
  p_business uuid, p_amount_cents integer, p_kind text, p_description text,
  p_caller_name text default null, p_caller_phone text default null,
  p_booking uuid default null, p_call uuid default null, p_resume_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.business_is_elite(p_business) then
    raise exception 'Card payments on calls are part of the Elite plan';
  end if;
  if not exists (select 1 from public.payment_settings where business_id = p_business and charges_enabled) then
    raise exception 'Card payments are not set up for this business';
  end if;
  insert into public.call_payments (business_id, booking_id, call_id, caller_name, caller_phone, description, kind, amount_cents, resume_url)
  values (p_business, p_booking, p_call, p_caller_name, p_caller_phone, coalesce(nullif(trim(p_description), ''), 'Payment'), p_kind, p_amount_cents, p_resume_url)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.create_call_payment(uuid, integer, text, text, text, text, uuid, uuid, text) from public, anon, authenticated;
