-- ANSR: keep every Stripe invoice (plans, credit top-ups, automatic top-ups)
-- so customers can see and download them under Billing.

alter table public.invoices
  add column if not exists kind text not null default 'plan',
  add column if not exists description text,
  add column if not exists hosted_url text;
alter table public.invoices drop constraint if exists invoices_kind_check;
alter table public.invoices add constraint invoices_kind_check check (kind in ('plan', 'credit', 'auto_topup'));
create index if not exists invoices_business_created_idx on public.invoices (business_id, created_at desc);

-- Plan invoices: now take the VAT Stripe actually charged and the invoice page link.
drop function if exists public.stripe_invoice_paid(uuid, text, text, text, integer, timestamptz, timestamptz, text, boolean);
create or replace function public.stripe_invoice_paid(
  p_business uuid,
  p_invoice text,
  p_number text,
  p_price text,
  p_total_cents integer,
  p_period_start timestamptz,
  p_period_end timestamptz,
  p_pdf text,
  p_is_renewal boolean,
  p_tax_cents integer default null,
  p_hosted text default null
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
    included_minutes, total_cents, status, paid_at, stripe_invoice_id, pdf_url, hosted_url, kind, description
  ) values (
    p_number, p_business, p_period_start::date, p_period_end::date, v_plan, p_total_cents,
    coalesce(p_tax_cents, round(p_total_cents * 23.0 / 123.0)::integer), coalesce(v_included, 0), p_total_cents,
    'paid', now(), p_invoice, p_pdf, p_hosted, 'plan',
    case v_plan when 'pro' then 'ANSR Pro, monthly' else 'ANSR Starter, monthly' end
  )
  on conflict (stripe_invoice_id) do update
    set status = 'paid', paid_at = coalesce(public.invoices.paid_at, now()),
        pdf_url = excluded.pdf_url, hosted_url = excluded.hosted_url, vat_cents = excluded.vat_cents;
end;
$$;

-- Credit and automatic top-up invoices.
create or replace function public.stripe_record_invoice(
  p_business uuid,
  p_invoice text,
  p_number text,
  p_kind text,
  p_description text,
  p_total_cents integer,
  p_tax_cents integer,
  p_pdf text,
  p_hosted text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text := (select plan from public.businesses where id = p_business);
begin
  if p_kind not in ('credit', 'auto_topup') then
    raise exception 'Unknown invoice kind %', p_kind;
  end if;
  if v_plan not in ('starter', 'pro') then
    v_plan := 'starter';
  end if;
  insert into public.invoices (
    number, business_id, period_start, period_end, plan, plan_cents, vat_cents,
    total_cents, status, paid_at, stripe_invoice_id, pdf_url, hosted_url, kind, description
  ) values (
    p_number, p_business, current_date, current_date, v_plan, p_total_cents,
    coalesce(p_tax_cents, round(p_total_cents * 23.0 / 123.0)::integer),
    p_total_cents, 'paid', now(), p_invoice, p_pdf, p_hosted, p_kind, p_description
  )
  on conflict (stripe_invoice_id) do update
    set status = 'paid', pdf_url = excluded.pdf_url, hosted_url = excluded.hosted_url, vat_cents = excluded.vat_cents;
end;
$$;

revoke execute on function public.stripe_invoice_paid(uuid, text, text, text, integer, timestamptz, timestamptz, text, boolean, integer, text) from public, anon, authenticated;
revoke execute on function public.stripe_record_invoice(uuid, text, text, text, text, integer, integer, text, text) from public, anon, authenticated;
grant execute on function public.stripe_invoice_paid(uuid, text, text, text, integer, timestamptz, timestamptz, text, boolean, integer, text) to service_role;
grant execute on function public.stripe_record_invoice(uuid, text, text, text, text, integer, integer, text, text) to service_role;
