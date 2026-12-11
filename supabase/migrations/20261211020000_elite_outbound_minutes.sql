-- Elite: 300 answering (inbound) minutes plus 150 reminder (outbound) minutes a month.
-- Past those, inbound is 12c and outbound 23c a minute (incl. VAT) from prepaid credit.
-- Outbound costs us ~16.5c/min to a mobile (xAI + Twilio), so it has its own rate.

alter table public.plans
  add column if not exists outbound_included_minutes integer not null default 0 check (outbound_included_minutes >= 0),
  add column if not exists outbound_rate_cents integer not null default 0 check (outbound_rate_cents >= 0);

alter table public.calls
  add column if not exists direction text not null default 'inbound' check (direction in ('inbound', 'outbound'));

insert into public.plans (id, name, price_cents, trial_hours, extra_rate_cents, included_minutes, outbound_included_minutes, outbound_rate_cents)
values ('elite', 'Elite', 24900, null, 12, 300, 150, 23)
on conflict (id) do update
  set outbound_included_minutes = excluded.outbound_included_minutes,
      outbound_rate_cents = excluded.outbound_rate_cents;

-- Answering minutes used this period (or trial): inbound only.
create or replace function public.minutes_used(p_business uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(c.billed_minutes), 0)::integer
  from public.calls c
  join public.businesses b on b.id = c.business_id
  where c.business_id = p_business
    and ((select auth.uid()) is null or public.is_member(p_business) or public.is_admin())
    and c.billed_from is not null
    and c.direction = 'inbound'
    and (b.plan = 'trial' or c.started_at >= b.current_period_start);
$$;

-- Reminder (outbound) minutes used this period.
create or replace function public.outbound_minutes_used(p_business uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(c.billed_minutes), 0)::integer
  from public.calls c
  join public.businesses b on b.id = c.business_id
  where c.business_id = p_business
    and ((select auth.uid()) is null or public.is_member(p_business) or public.is_admin())
    and c.billed_from is not null
    and c.direction = 'outbound'
    and c.started_at >= coalesce(b.current_period_start, '-infinity'::timestamptz);
$$;
revoke execute on function public.outbound_minutes_used(uuid) from public, anon;
grant execute on function public.outbound_minutes_used(uuid) to authenticated;

-- Server only (voice agent, at the end of each call): bill the call's minutes, rounded up.
-- Inbound: included minutes first, then credit at the plan's extra rate.
-- Outbound (reminders): included reminder minutes first, then credit at the outbound rate.
create or replace function public.bill_call(p_call uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.calls;
  b public.businesses;
  p public.plans;
  mins integer;
  used integer;
  left_incl integer;
  from_credit integer;
  cost integer;
  bal integer;
  result text;
begin
  select * into c from public.calls where id = p_call for update;
  if not found then
    raise exception 'Call % not found', p_call;
  end if;
  if c.billed_from is not null then
    return c.billed_from;                 -- already billed
  end if;
  select * into b from public.businesses where id = c.business_id;
  select * into p from public.plans where id = b.plan;
  mins := ceil(c.duration_sec / 60.0)::integer;

  -- ---------------- reminder calls (outbound)
  if c.direction = 'outbound' then
    left_incl := greatest(p.outbound_included_minutes - public.outbound_minutes_used(b.id), 0);
    if mins <= left_incl then
      update public.calls set billed_minutes = mins, billed_from = 'included' where id = c.id;
      return 'included';
    end if;
    from_credit := mins - left_incl;
    cost := from_credit * p.outbound_rate_cents;
    select balance_cents into bal from public.credit_accounts where business_id = b.id for update;
    bal := greatest(coalesce(bal, 0), 0);
    cost := least(cost, bal);             -- never below zero; we place reminders only with credit
    if cost > 0 then
      update public.credit_accounts set balance_cents = balance_cents - cost, updated_at = now() where business_id = b.id;
      insert into public.credit_transactions (business_id, kind, amount_cents, minutes, call_id, note)
      values (b.id, 'usage', -cost, from_credit, c.id, 'reminder call');
    end if;
    update public.calls set billed_minutes = mins, billed_from = 'credit', credit_cents = cost where id = c.id;
    return 'credit';
  end if;

  -- ---------------- answered calls (inbound), unchanged
  used := public.minutes_used(b.id);
  left_incl := greatest(p.included_minutes - used, 0);

  if b.plan = 'trial' then
    result := case when left_incl > 0 and now() < b.trial_ends_at then 'trial' else 'messages_only' end;
    update public.calls set billed_minutes = case when result = 'trial' then mins else 0 end, billed_from = result where id = c.id;
    return result;
  end if;

  if mins <= left_incl then
    update public.calls set billed_minutes = mins, billed_from = 'included' where id = c.id;
    return 'included';
  end if;

  from_credit := mins - left_incl;
  cost := from_credit * p.extra_rate_cents;
  select balance_cents into bal from public.credit_accounts where business_id = b.id for update;
  bal := coalesce(bal, 0);
  if bal >= cost then
    update public.credit_accounts set balance_cents = balance_cents - cost, updated_at = now() where business_id = b.id;
    insert into public.credit_transactions (business_id, kind, amount_cents, minutes, call_id)
    values (b.id, 'usage', -cost, from_credit, c.id);
    update public.calls set billed_minutes = mins, billed_from = 'credit', credit_cents = cost where id = c.id;
    return 'credit';
  end if;

  if bal > 0 then
    update public.credit_accounts set balance_cents = 0, updated_at = now() where business_id = b.id;
    insert into public.credit_transactions (business_id, kind, amount_cents, minutes, call_id, note)
    values (b.id, 'usage', -bal, bal / p.extra_rate_cents, c.id, 'credit ran out during the call');
  end if;
  update public.calls set billed_minutes = left_incl + bal / p.extra_rate_cents, billed_from = 'messages_only', credit_cents = bal where id = c.id;
  return 'messages_only';
end;
$$;

-- Server only (voice agent, before ringing a customer): is there room for a reminder call?
-- Yes while included reminder minutes are left, or credit covers at least 2 outbound minutes.
create or replace function public.can_call_out(p_business uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select b.status not in ('paused', 'cancelled')
       and b.plan = 'elite'
       and (public.outbound_minutes_used(b.id) < p.outbound_included_minutes
            or coalesce(ca.balance_cents, 0) >= 2 * p.outbound_rate_cents)
    from public.businesses b
    join public.plans p on p.id = b.plan
    left join public.credit_accounts ca on ca.business_id = b.id
    where b.id = p_business
  ), false);
$$;
revoke all on function public.can_call_out(uuid) from public, anon, authenticated;

-- Dashboard figures: the existing columns, then the reminder-minute ones.
create or replace view public.business_overview
with (security_invoker = true)
as
select
  b.id as business_id,
  b.name,
  b.trade,
  b.plan,
  b.chosen_plan,
  b.status,
  b.trial_ends_at,
  p.price_cents,
  p.included_minutes,
  p.extra_rate_cents,
  public.minutes_used(b.id) as minutes_used,
  greatest(p.included_minutes - public.minutes_used(b.id), 0) as included_minutes_left,
  ca.balance_cents,
  ca.auto_topup,
  ca.topup_pack_cents,
  ca.monthly_limit_cents,
  (select count(*) from public.calls c where c.business_id = b.id and c.urgent and c.urgent_done_at is null) as open_urgent,
  p.outbound_included_minutes,
  p.outbound_rate_cents,
  public.outbound_minutes_used(b.id) as outbound_minutes_used,
  greatest(p.outbound_included_minutes - public.outbound_minutes_used(b.id), 0) as outbound_minutes_left
from public.businesses b
join public.plans p on p.id = b.plan
left join public.credit_accounts ca on ca.business_id = b.id;
revoke all on public.business_overview from anon;
