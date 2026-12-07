-- ANSR: Stripe billing.
-- Payments come in through Stripe Payment Links. The stripe-webhook Edge Function
-- verifies each Stripe event and calls these functions with the service role.
-- Customers can't call any of them.

-- Every Stripe event we've handled, so a repeated event is never applied twice.
create table if not exists public.stripe_events (
  id text primary key,                 -- Stripe event id (evt_...)
  type text not null,
  business_id uuid references public.businesses (id) on delete set null,
  status text not null default 'done' check (status in ('done', 'ignored', 'failed')),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists stripe_events_business_idx on public.stripe_events (business_id, created_at desc);
alter table public.stripe_events enable row level security;
drop policy if exists "staff read stripe events" on public.stripe_events;
create policy "staff read stripe events" on public.stripe_events
  for select to authenticated using ((select public.is_admin()));
revoke insert, update, delete on public.stripe_events from anon, authenticated;

-- Which Stripe price is which plan.
create or replace function public.stripe_plan_for_price(p_price text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_price
    when 'price_1Uk2cC3vZ5Nzo6uOkzFB3l3v' then 'starter'
    when 'price_1Uk2cD3vZ5Nzo6uOJroOtmPX' then 'pro'
    else null
  end;
$$;

-- Find the business whose owner signed up with this email (fallback when the
-- checkout didn't carry the business id).
create or replace function public.stripe_business_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select bm.business_id
  from auth.users u
  join public.business_members bm on bm.user_id = u.id and bm.role = 'owner'
  where lower(u.email) = lower(trim(p_email))
  order by bm.created_at desc
  limit 1;
$$;

-- A subscription was paid for at checkout: switch the business onto the plan.
-- Moving off the trial queues a 076 number (businesses_queue_number trigger).
create or replace function public.stripe_activate_plan(
  p_business uuid,
  p_plan text,
  p_customer text,
  p_subscription text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_plan not in ('starter', 'pro') then
    raise exception 'Unknown plan %', p_plan;
  end if;
  update public.businesses
  set plan = p_plan,
      chosen_plan = p_plan,
      trial_ends_at = null,
      current_period_start = now(),
      stripe_customer_id = coalesce(p_customer, stripe_customer_id),
      stripe_subscription_id = coalesce(p_subscription, stripe_subscription_id),
      status = case when status in ('setting_up', 'paused', 'cancelled') then 'live' else status end
  where id = p_business;
  if not found then
    raise exception 'No business %', p_business;
  end if;
  insert into public.credit_accounts (business_id) values (p_business)
  on conflict (business_id) do nothing;
end;
$$;

-- A subscription invoice was paid: start a fresh month of included minutes
-- (only on renewals) and keep a copy of the invoice for the customer.
create or replace function public.stripe_invoice_paid(
  p_business uuid,
  p_invoice text,
  p_number text,
  p_price text,
  p_total_cents integer,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_pdf text,
  p_is_renewal boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text := coalesce(public.stripe_plan_for_price(p_price), (select plan from public.businesses where id = p_business));
  v_included integer;
begin
  if v_plan not in ('starter', 'pro') then
    v_plan := 'starter';
  end if;
  select included_minutes into v_included from public.plans where id = v_plan;

  if p_is_renewal then
    update public.businesses
    set current_period_start = p_period_start,
        status = case when status = 'paused' then 'live' else status end
    where id = p_business;
  end if;

  insert into public.invoices (
    number, business_id, period_start, period_end, plan, plan_cents, vat_cents,
    included_minutes, total_cents, status, paid_at, stripe_invoice_id, pdf_url
  ) values (
    p_number, p_business, p_period_start::date, p_period_end::date, v_plan, p_total_cents,
    round(p_total_cents * 23.0 / 123.0)::integer, coalesce(v_included, 0), p_total_cents,
    'paid', now(), p_invoice, p_pdf
  )
  on conflict (stripe_invoice_id) do update
    set status = 'paid', paid_at = coalesce(public.invoices.paid_at, now()), pdf_url = excluded.pdf_url;
end;
$$;

-- The subscription changed in Stripe (plan switch, missed payment, cancelled).
create or replace function public.stripe_subscription_changed(
  p_subscription text,
  p_status text,
  p_price text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
  v_plan text := public.stripe_plan_for_price(p_price);
begin
  select id into v_business from public.businesses where stripe_subscription_id = p_subscription;
  if v_business is null then
    return null;
  end if;
  update public.businesses
  set plan = case when v_plan is not null and p_status in ('active', 'trialing') then v_plan else plan end,
      chosen_plan = coalesce(v_plan, chosen_plan),
      status = case
        when p_status in ('active', 'trialing') and status in ('paused', 'cancelled') then 'live'
        when p_status in ('past_due', 'unpaid', 'incomplete_expired', 'paused') then 'paused'
        when p_status = 'canceled' then 'cancelled'
        else status
      end
  where id = v_business;
  return v_business;
end;
$$;

-- Remember the Stripe customer for a business (first credit purchase).
create or replace function public.stripe_set_customer(p_business uuid, p_customer text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.businesses
  set stripe_customer_id = coalesce(stripe_customer_id, p_customer)
  where id = p_business
    and not exists (select 1 from public.businesses o where o.stripe_customer_id = p_customer and o.id <> p_business);
$$;

revoke execute on function public.stripe_plan_for_price(text) from public, anon, authenticated;
revoke execute on function public.stripe_business_by_email(text) from public, anon, authenticated;
revoke execute on function public.stripe_activate_plan(uuid, text, text, text) from public, anon, authenticated;
revoke execute on function public.stripe_invoice_paid(uuid, text, text, text, integer, timestamptz, timestamptz, text, boolean) from public, anon, authenticated;
revoke execute on function public.stripe_subscription_changed(text, text, text) from public, anon, authenticated;
revoke execute on function public.stripe_set_customer(uuid, text) from public, anon, authenticated;
grant execute on function public.stripe_plan_for_price(text) to service_role;
grant execute on function public.stripe_business_by_email(text) to service_role;
grant execute on function public.stripe_activate_plan(uuid, text, text, text) to service_role;
grant execute on function public.stripe_invoice_paid(uuid, text, text, text, integer, timestamptz, timestamptz, text, boolean) to service_role;
grant execute on function public.stripe_subscription_changed(text, text, text) to service_role;
grant execute on function public.stripe_set_customer(uuid, text) to service_role;
grant execute on function public.add_credit(uuid, integer, text, text) to service_role;
