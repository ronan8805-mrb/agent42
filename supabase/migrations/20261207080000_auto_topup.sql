-- ANSR: automatic credit top-ups.
-- Every 5 minutes pg_cron calls the stripe-auto-topup Edge Function. It claims the
-- accounts that need topping up (credit below €5, auto top-up on, under the
-- monthly limit), charges the saved card, then records the result.

create extension if not exists pg_net;

-- Claim accounts that need an automatic top-up. Each claim writes a pending
-- transaction, so the same account is never charged twice at once.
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
      and b.plan in ('starter', 'pro')
      and b.status in ('live', 'setting_up')
      and b.stripe_customer_id is not null
      -- nothing already in progress
      and not exists (
        select 1 from public.credit_transactions t
        where t.business_id = ca.business_id and t.kind = 'auto_topup' and t.status = 'pending'
      )
      -- a declined card waits a day before we try again
      and not exists (
        select 1 from public.credit_transactions t
        where t.business_id = ca.business_id and t.kind = 'auto_topup' and t.status = 'failed'
          and t.created_at > now() - interval '24 hours'
      )
      -- stay inside the customer's monthly limit (0 = no limit)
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

-- Record how an automatic top-up went.
create or replace function public.finish_auto_topup(
  p_txn uuid,
  p_succeeded boolean,
  p_payment_intent text,
  p_note text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.credit_transactions;
  bonus integer;
  new_bal integer;
begin
  select * into t from public.credit_transactions
  where id = p_txn and kind = 'auto_topup' and status = 'pending'
  for update;
  if not found then
    return null;
  end if;

  if not p_succeeded then
    update public.credit_transactions
    set status = 'failed', stripe_payment_intent_id = p_payment_intent, note = left(coalesce(p_note, 'Card declined'), 300)
    where id = p_txn;
    return null;
  end if;

  bonus := case when t.amount_cents = 10000 then 1000 else 0 end;
  update public.credit_transactions
  set status = 'succeeded', stripe_payment_intent_id = p_payment_intent, note = 'Automatic top-up'
  where id = p_txn;
  if bonus > 0 then
    insert into public.credit_transactions (business_id, kind, amount_cents, note)
    values (t.business_id, 'bonus', bonus, '€10 free with a €100 top-up');
  end if;
  update public.credit_accounts
  set balance_cents = balance_cents + t.amount_cents + bonus, updated_at = now()
  where business_id = t.business_id
  returning balance_cents into new_bal;
  return new_bal;
end;
$$;

-- A pending top-up that never finished (function crashed) is released after 30 minutes.
create or replace function public.release_stuck_auto_topups()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.credit_transactions
  set status = 'failed', note = 'Top-up did not finish'
  where kind = 'auto_topup' and status = 'pending' and created_at < now() - interval '30 minutes';
$$;

revoke execute on function public.claim_auto_topups() from public, anon, authenticated;
revoke execute on function public.finish_auto_topup(uuid, boolean, text, text) from public, anon, authenticated;
revoke execute on function public.release_stuck_auto_topups() from public, anon, authenticated;
grant execute on function public.claim_auto_topups() to service_role;
grant execute on function public.finish_auto_topup(uuid, boolean, text, text) to service_role;
grant execute on function public.release_stuck_auto_topups() to service_role;

-- Run every 5 minutes.
do $$
begin
  perform cron.unschedule('ansr-auto-topup') where exists (select 1 from cron.job where jobname = 'ansr-auto-topup');
  perform cron.schedule(
    'ansr-auto-topup',
    '*/5 * * * *',
    $job$
      select public.release_stuck_auto_topups();
      select net.http_post(
        url := 'https://cmqkbhmlwpewdnvaatqz.supabase.co/functions/v1/stripe-auto-topup',
        headers := '{"Content-Type": "application/json"}'::jsonb,
        body := '{}'::jsonb,
        timeout_milliseconds := 30000
      );
    $job$
  );
exception when others then
  raise notice 'Could not schedule auto top-up: %', sqlerrm;
end;
$$;
