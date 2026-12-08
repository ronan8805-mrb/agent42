-- Elite plan (€249/month): everything in Pro plus AI reminder calls before bookings.
-- Same 300 included minutes and 12c extra rate as Pro. Reminder calls are Elite only.

-- ---------------------------------------------------------------- plan rows
alter table public.plans drop constraint plans_id_check;
alter table public.plans add constraint plans_id_check check (id in ('trial', 'starter', 'pro', 'elite'));
insert into public.plans (id, name, price_cents, trial_hours, extra_rate_cents, included_minutes)
values ('elite', 'Elite', 24900, null, 12, 300)
on conflict (id) do update
  set name = excluded.name, price_cents = excluded.price_cents,
      extra_rate_cents = excluded.extra_rate_cents, included_minutes = excluded.included_minutes;

alter table public.businesses drop constraint businesses_chosen_plan_check;
alter table public.businesses add constraint businesses_chosen_plan_check check (chosen_plan in ('starter', 'pro', 'elite'));

-- ---------------------------------------------------------------- sign-up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  bname text := nullif(trim(m ->> 'business_name'), '');
  btrade text := m ->> 'trade';
  bplan text := case when m ->> 'chosen_plan' in ('starter', 'elite') then m ->> 'chosen_plan' else 'pro' end;
  bid uuid;
begin
  insert into public.profiles (id, full_name, email, mobile)
  values (new.id, nullif(trim(m ->> 'full_name'), ''), new.email, nullif(trim(m ->> 'mobile'), ''));

  if bname is not null and exists (select 1 from public.trades where id = btrade) then
    insert into public.businesses (name, trade, chosen_plan, business_phone, website, requested_area_code, created_by)
    values (
      bname,
      btrade,
      bplan,
      nullif(trim(m ->> 'business_phone'), ''),
      nullif(trim(m ->> 'website'), ''),
      nullif(trim(m ->> 'area_code'), ''),
      new.id
    )
    returning id into bid;
    insert into public.business_members (business_id, user_id, role) values (bid, new.id, 'owner');
    insert into public.credit_accounts (business_id) values (bid);
    insert into public.knowledge_bases (business_id, trade, website_url)
    values (bid, btrade, nullif(trim(m ->> 'website'), ''));
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------- Stripe
create or replace function public.stripe_plan_for_price(p_price text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_price
    when 'price_1Uk2cC3vZ5Nzo6uOkzFB3l3v' then 'starter'
    when 'price_1Uk2cD3vZ5Nzo6uOJroOtmPX' then 'pro'
    when 'price_1UkEyc3vZ5Nzo6uO2Xu91Ubq' then 'elite'
    else null
  end;
$$;

create or replace function public.stripe_activate_plan(p_business uuid, p_plan text, p_customer text, p_subscription text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_plan not in ('starter', 'pro', 'elite') then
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

create or replace function public.stripe_invoice_paid(
  p_business uuid, p_invoice text, p_number text, p_price text, p_total_cents integer,
  p_period_start timestamptz, p_period_end timestamptz, p_pdf text, p_is_renewal boolean,
  p_tax_cents integer default null, p_hosted text default null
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
  if v_plan not in ('starter', 'pro', 'elite') then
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
    case v_plan when 'elite' then 'ANSR Elite, monthly' when 'pro' then 'ANSR Pro, monthly' else 'ANSR Starter, monthly' end
  )
  on conflict (stripe_invoice_id) do update
    set status = 'paid', paid_at = coalesce(public.invoices.paid_at, now()),
        pdf_url = excluded.pdf_url, hosted_url = excluded.hosted_url, vat_cents = excluded.vat_cents;
end;
$$;

create or replace function public.stripe_record_invoice(
  p_business uuid, p_invoice text, p_number text, p_kind text, p_description text,
  p_total_cents integer, p_tax_cents integer, p_pdf text, p_hosted text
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
  if v_plan not in ('starter', 'pro', 'elite') then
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

-- ---------------------------------------------------------------- admin and numbers
create or replace function public.admin_set_plan(p_business uuid, p_plan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_plan text;
begin
  perform public.require_admin();
  if p_plan not in ('trial', 'starter', 'pro', 'elite') then
    raise exception 'Unknown plan %', p_plan;
  end if;
  select plan into old_plan from public.businesses where id = p_business;
  update public.businesses
  set plan = p_plan,
      chosen_plan = case when p_plan in ('starter', 'pro', 'elite') then p_plan else chosen_plan end,
      trial_ends_at = case when p_plan = 'trial' then coalesce(trial_ends_at, now() + interval '24 hours') else null end,
      current_period_start = case when p_plan <> old_plan then now() else current_period_start end,
      status = case when p_plan in ('starter', 'pro', 'elite') and status = 'setting_up' then 'live' else status end
  where id = p_business;
  perform public.log_admin(p_business, 'set_plan', jsonb_build_object('from', old_plan, 'to', p_plan));
end;
$$;

create or replace function public.queue_number_if_needed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.plan in ('starter', 'pro', 'elite')
     and not exists (select 1 from public.phone_numbers n where n.business_id = new.id and n.active) then
    insert into public.number_requests (business_id, area_code)
    values (new.id, new.requested_area_code)
    on conflict (business_id) do update
      set status = 'pending', error = null, updated_at = now()
      where public.number_requests.status in ('failed', 'cancelled');
  end if;
  return new;
end;
$$;

create or replace function public.claim_auto_topups()
returns table (txn_id uuid, business_id uuid, customer text, amount_cents integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with due as (
    select ca.business_id, b.stripe_customer_id, ca.topup_pack_cents
    from public.credit_accounts ca
    join public.businesses b on b.id = ca.business_id
    where ca.auto_topup
      and ca.balance_cents < ca.low_threshold_cents
      and b.plan in ('starter', 'pro', 'elite')
      and b.status in ('live', 'setting_up')
      and b.stripe_customer_id is not null
      and not exists (
        select 1 from public.credit_transactions t
        where t.business_id = ca.business_id and t.kind = 'auto_topup' and t.status = 'pending'
      )
      and not exists (
        select 1 from public.credit_transactions t
        where t.business_id = ca.business_id and t.kind = 'auto_topup' and t.status = 'failed'
          and t.created_at > now() - interval '24 hours'
      )
      and (
        ca.monthly_limit_cents = 0
        or ca.topup_pack_cents + coalesce((
          select sum(t.amount_cents) from public.credit_transactions t
          where t.business_id = ca.business_id and t.kind = 'auto_topup' and t.status = 'succeeded'
            and t.created_at >= date_trunc('month', now())
        ), 0) <= ca.monthly_limit_cents
      )
    for update of ca skip locked
  ),
  claimed as (
    insert into public.credit_transactions (business_id, kind, amount_cents, status, note)
    select d.business_id, 'auto_topup', d.topup_pack_cents, 'pending', 'Automatic top-up'
    from due d
    returning id, credit_transactions.business_id, credit_transactions.amount_cents
  )
  select c.id, c.business_id, d.stripe_customer_id, c.amount_cents
  from claimed c join due d on d.business_id = c.business_id;
end;
$$;

-- ---------------------------------------------------------------- reminder calls (Elite only)
-- Settings per business. Owners change them from the dashboard; only Elite businesses get calls.
create table public.reminder_settings (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  enabled boolean not null default true,
  hours_before integer not null default 24 check (hours_before in (2, 4, 24, 48)),
  call_from time not null default '09:00',
  call_until time not null default '19:00',
  updated_at timestamptz not null default now()
);
alter table public.reminder_settings enable row level security;

create policy "members read reminder settings" on public.reminder_settings
  for select to authenticated using (public.is_member(business_id) or public.is_admin());

-- One reminder per booking. The voice agent picks up 'queued' rows, rings the customer
-- and writes the outcome back.
create table public.reminder_calls (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  customer_phone text not null,
  due_at timestamptz not null,
  status text not null default 'queued'
    check (status in ('queued', 'calling', 'confirmed', 'cancelled', 'rescheduled', 'no_answer', 'failed', 'skipped')),
  attempts integer not null default 0,
  outcome_note text,
  call_id uuid references public.calls (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index reminder_calls_due_idx on public.reminder_calls (status, due_at);
create index reminder_calls_business_idx on public.reminder_calls (business_id, due_at desc);
alter table public.reminder_calls enable row level security;

create policy "members read reminder calls" on public.reminder_calls
  for select to authenticated using (public.is_member(business_id) or public.is_admin());

-- Owner saves their reminder settings. Refused unless the business is on Elite.
create or replace function public.save_reminder_settings(
  p_business uuid, p_enabled boolean, p_hours_before integer, p_call_from time, p_call_until time
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_member(p_business) or public.is_admin()) then
    raise exception 'Not allowed';
  end if;
  if not exists (select 1 from public.businesses where id = p_business and (plan = 'elite' or (plan = 'trial' and chosen_plan = 'elite'))) then
    raise exception 'Reminder calls are part of the Elite plan';
  end if;
  if p_call_from >= p_call_until then
    raise exception 'Calling hours must start before they finish';
  end if;
  insert into public.reminder_settings (business_id, enabled, hours_before, call_from, call_until, updated_at)
  values (p_business, p_enabled, p_hours_before, p_call_from, p_call_until, now())
  on conflict (business_id) do update
    set enabled = excluded.enabled, hours_before = excluded.hours_before,
        call_from = excluded.call_from, call_until = excluded.call_until, updated_at = now();
end;
$$;
revoke all on function public.save_reminder_settings(uuid, boolean, integer, time, time) from public, anon;
grant execute on function public.save_reminder_settings(uuid, boolean, integer, time, time) to authenticated;

-- Queue reminders for upcoming bookings of live Elite businesses (runs every 10 minutes).
-- A reminder is due hours_before the booking, moved into the business's calling hours
-- (Irish time). Bookings made too late for that are skipped.
create or replace function public.queue_reminder_calls()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  with candidates as (
    select bk.id as booking_id, bk.business_id, bk.customer_phone, bk.starts_at,
           coalesce(rs.hours_before, 24) as hours_before,
           coalesce(rs.call_from, '09:00'::time) as call_from,
           coalesce(rs.call_until, '19:00'::time) as call_until
    from public.bookings bk
    join public.businesses b on b.id = bk.business_id
    left join public.reminder_settings rs on rs.business_id = bk.business_id
    where b.plan = 'elite'
      and b.status = 'live'
      and coalesce(rs.enabled, true)
      and bk.status = 'confirmed'
      and nullif(trim(bk.customer_phone), '') is not null
      and bk.starts_at > now() + interval '1 hour'
      and bk.starts_at < now() + interval '3 days'
      and not exists (select 1 from public.reminder_calls r where r.booking_id = bk.id)
  ),
  timed as (
    select c.*, (c.starts_at - make_interval(hours => c.hours_before)) at time zone 'Europe/Dublin' as local_due
    from candidates c
  ),
  fitted as (
    select t.*,
      (case
        when t.local_due::time < t.call_from then t.local_due::date + t.call_from
        when t.local_due::time > t.call_until then t.local_due::date + t.call_until
        else t.local_due
      end) at time zone 'Europe/Dublin' as due_at
    from timed t
  )
  insert into public.reminder_calls (business_id, booking_id, customer_phone, due_at)
  select f.business_id, f.booking_id, f.customer_phone, greatest(f.due_at, now())
  from fitted f
  where f.due_at <= now() + interval '10 minutes'
    and f.due_at < f.starts_at - interval '1 hour'
  on conflict (booking_id) do nothing;
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.queue_reminder_calls() from public, anon, authenticated;

-- A cancelled or moved booking drops its queued reminder.
create or replace function public.reminder_follow_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'cancelled' or new.starts_at is distinct from old.starts_at then
    delete from public.reminder_calls where booking_id = new.id and status = 'queued';
  end if;
  return new;
end;
$$;
create trigger bookings_reminder_follow
  after update of status, starts_at on public.bookings
  for each row execute function public.reminder_follow_booking();

select cron.schedule('ansr-reminder-calls', '*/10 * * * *', $$select public.queue_reminder_calls();$$);
