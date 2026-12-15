-- Phone alerts for businesses (calls themselves are alerted by the voice server). Each event
-- below queues a row in admin_notifications; the voice server's notify loop sends it to the
-- business's own phones (and, for some, emails the owner and alerts ANSR staff).
--   low_credit        credit drops below €5 with auto top-up off
--   credit_added      a top-up or auto top-up went through
--   topup_failed      an auto top-up was declined
--   payment_received  an Elite caller paid by card on a call
--   payment_disputed  a caller disputed a card payment
--   support_reply     ANSR support answered a ticket
--   minutes_low       80% of the month's included minutes used
--   minutes_used_up   all included minutes used (now on credit, or suspended without it)
--   trial_ending      3 hours or 15 minutes of the free trial left
-- Staff only:
--   trial_expired     a free trial ended without a paid plan (time to follow up)
--   support_opened    a business opened a support ticket
--   enquiry           someone sent the website contact form

alter table public.businesses add column if not exists usage_alert_period timestamptz;
alter table public.businesses add column if not exists usage_alert_level integer;
alter table public.businesses add column if not exists trial_warned_at timestamptz;
alter table public.businesses add column if not exists trial_expired_alerted_at timestamptz;

-- Credit below €5 (auto top-up off).
create or replace function public.alert_low_credit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.balance_cents >= 500 and new.balance_cents < 500 and not coalesce(new.auto_topup, false)
     and exists (select 1 from public.businesses b where b.id = new.business_id and b.plan in ('starter', 'pro', 'elite')) then
    insert into public.admin_notifications (kind, business_id, details)
    values ('low_credit', new.business_id, jsonb_build_object('balance_cents', new.balance_cents));
  end if;
  return new;
end;
$$;
drop trigger if exists credit_low_alert on public.credit_accounts;
create trigger credit_low_alert after update of balance_cents on public.credit_accounts
  for each row execute function public.alert_low_credit();

-- Top-ups: added, or an auto top-up declined.
create or replace function public.alert_credit_tx()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind in ('topup', 'auto_topup') and new.status is distinct from (case when tg_op = 'UPDATE' then old.status end) then
    if new.status = 'succeeded' then
      insert into public.admin_notifications (kind, business_id, details)
      values ('credit_added', new.business_id, jsonb_build_object('amount_cents', new.amount_cents, 'auto', new.kind = 'auto_topup'));
    elsif new.status = 'failed' and new.kind = 'auto_topup' then
      insert into public.admin_notifications (kind, business_id, details)
      values ('topup_failed', new.business_id, jsonb_build_object('amount_cents', new.amount_cents, 'note', new.note));
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists credit_tx_alert on public.credit_transactions;
create trigger credit_tx_alert after insert or update of status on public.credit_transactions
  for each row execute function public.alert_credit_tx();

-- Elite card payments on calls.
create or replace function public.alert_call_payment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'paid' and old.status is distinct from 'paid' then
    insert into public.admin_notifications (kind, business_id, details)
    values ('payment_received', new.business_id, jsonb_build_object('amount_cents', new.amount_cents, 'caller', coalesce(new.caller_name, new.caller_phone), 'description', new.description));
  end if;
  if new.dispute_status is not null and old.dispute_status is null then
    insert into public.admin_notifications (kind, business_id, details)
    values ('payment_disputed', new.business_id, jsonb_build_object('amount_cents', coalesce(new.disputed_cents, new.amount_cents), 'caller', coalesce(new.caller_name, new.caller_phone)));
  end if;
  return new;
end;
$$;
drop trigger if exists call_payment_alert on public.call_payments;
create trigger call_payment_alert after update on public.call_payments
  for each row execute function public.alert_call_payment();

-- ANSR support answered.
create or replace function public.alert_support_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.support_tickets;
begin
  select * into t from public.support_tickets where id = new.ticket_id;
  if t.id is null then return new; end if;
  insert into public.admin_notifications (kind, business_id, details)
  values (case when new.from_staff then 'support_reply' else 'support_opened' end, t.business_id,
          jsonb_build_object('subject', t.subject, 'body', left(new.body, 140)));
  return new;
end;
$$;
drop trigger if exists support_reply_alert on public.support_messages;
create trigger support_reply_alert after insert on public.support_messages
  for each row execute function public.alert_support_reply();

-- Website contact form.
create or replace function public.alert_enquiry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.admin_notifications (kind, business_id, details)
  values ('enquiry', null, jsonb_build_object('name', new.name, 'email', new.email, 'company', new.company, 'plan', new.plan, 'message', left(new.message, 160)));
  return new;
end;
$$;
drop trigger if exists enquiry_alert on public.contact_messages;
create trigger enquiry_alert after insert on public.contact_messages
  for each row execute function public.alert_enquiry();

-- Minutes and trial warnings, checked every 5 minutes.
create or replace function public.check_usage_alerts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  n integer := 0;
  lvl integer;
begin
  for r in
    select b.id, b.plan, b.trial_ends_at, b.trial_expired_alerted_at, b.current_period_start, b.usage_alert_period, b.usage_alert_level, b.trial_warned_at,
           p.included_minutes, public.minutes_used(b.id) as used, coalesce(ca.balance_cents, 0) as balance, coalesce(ca.auto_topup, false) as auto
    from public.businesses b
    join public.plans p on p.id = b.plan
    left join public.credit_accounts ca on ca.business_id = b.id
    where b.status in ('setting_up', 'live')
  loop
    if r.plan = 'trial' then
      if r.trial_warned_at is null and r.trial_ends_at > now()
         and (r.trial_ends_at - now() < interval '3 hours' or r.used >= r.included_minutes - 15) then
        update public.businesses set trial_warned_at = now() where id = r.id;
        insert into public.admin_notifications (kind, business_id, details)
        values ('trial_ending', r.id, jsonb_build_object('ends_at', r.trial_ends_at, 'minutes_left', greatest(r.included_minutes - r.used, 0)));
        n := n + 1;
      end if;
      if r.trial_expired_alerted_at is null and (r.trial_ends_at <= now() or r.used >= r.included_minutes)
         and r.trial_ends_at > now() - interval '2 days' then
        update public.businesses set trial_expired_alerted_at = now() where id = r.id;
        insert into public.admin_notifications (kind, business_id, details)
        values ('trial_expired', r.id, jsonb_build_object('used', r.used));
        n := n + 1;
      end if;
    elsif r.included_minutes > 0 then
      lvl := case when r.used >= r.included_minutes then 100 when r.used * 10 >= r.included_minutes * 8 then 80 else 0 end;
      if lvl > 0 and (r.usage_alert_period is distinct from r.current_period_start or coalesce(r.usage_alert_level, 0) < lvl) then
        update public.businesses set usage_alert_period = r.current_period_start, usage_alert_level = lvl where id = r.id;
        insert into public.admin_notifications (kind, business_id, details)
        values (case when lvl = 100 then 'minutes_used_up' else 'minutes_low' end, r.id,
                jsonb_build_object('used', r.used, 'included', r.included_minutes, 'balance_cents', r.balance, 'auto_topup', r.auto));
        n := n + 1;
      end if;
    end if;
  end loop;
  return n;
end;
$$;

revoke execute on function public.alert_low_credit(), public.alert_credit_tx(), public.alert_call_payment(),
  public.alert_support_reply(), public.alert_enquiry(), public.check_usage_alerts() from public, anon, authenticated;

select cron.schedule('ansr-usage-alerts', '*/5 * * * *', 'select public.check_usage_alerts()');
