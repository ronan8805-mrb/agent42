-- Numbers on their own, and emails to ANSR admins.
--
-- 1. Every new account, trials included, is queued for a number. A job every minute gives
--    each waiting account its own old number, else a spare from the pool, else buys a new one
--    (twilio-numbers, action process_pending). Failures retry every 5 minutes, 5 times.
-- 2. Idle numbers go back into the pool: 14 days after a trial ended unpaid, 30 days after an
--    account was cancelled. A business that pays later gets its own number back if it's free.
-- 3. admin_notifications: new trials, paid plans, cancellations, number problems, and
--    "your number is ready" for the owner. The voice server emails them (Resend).

-- ------------------------------------------------------------ numbers
alter table public.phone_numbers add column if not exists released_at timestamptz;

create or replace function public.track_number_release()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.active and not coalesce(old.active, false) then
    new.released_at := null;
  elsif not new.active and coalesce(old.active, false) then
    new.released_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists phone_numbers_track_release on public.phone_numbers;
create trigger phone_numbers_track_release
  before update of active on public.phone_numbers
  for each row execute function public.track_number_release();

alter table public.number_requests drop constraint if exists number_requests_status_check;
alter table public.number_requests add constraint number_requests_status_check
  check (status in ('pending', 'working', 'assigned', 'failed', 'cancelled'));

create or replace function public.queue_number_if_needed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.plan in ('trial', 'starter', 'pro', 'elite')
     and not exists (select 1 from public.phone_numbers n where n.business_id = new.id and n.active) then
    insert into public.number_requests (business_id, area_code)
    values (new.id, new.requested_area_code)
    on conflict (business_id) do update
      set status = 'pending', error = null, attempts = 0, updated_at = now()
      where public.number_requests.status in ('failed', 'cancelled', 'assigned');
  end if;
  return new;
end;
$$;

-- Claims up to 10 waiting accounts for one run, so two runs never buy for the same account.
create or replace function public.claim_number_requests()
returns setof public.number_requests
language sql
security definer
set search_path = ''
as $$
  update public.number_requests r
  set status = 'working', updated_at = now()
  where r.business_id in (
    select business_id from public.number_requests
    where status = 'pending'
       or (status = 'failed' and attempts < 5 and updated_at < now() - interval '5 minutes')
       or (status = 'working' and updated_at < now() - interval '10 minutes')  -- a run that died
    order by created_at
    limit 10
    for update skip locked
  )
  returning r.*;
$$;

create or replace function public.release_idle_numbers()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  update public.phone_numbers p
  set active = false
  from public.businesses b
  where b.id = p.business_id
    and p.active
    and ((b.plan = 'trial' and b.trial_ends_at < now() - interval '14 days')
      or (b.status = 'cancelled' and b.closed_at < now() - interval '30 days'));
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ------------------------------------------------------------ admin notifications
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  business_id uuid references public.businesses (id) on delete cascade,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  attempts integer not null default 0,
  error text
);
create index if not exists admin_notifications_unsent_idx on public.admin_notifications (created_at) where sent_at is null;
alter table public.admin_notifications enable row level security;
drop policy if exists "staff read notifications" on public.admin_notifications;
create policy "staff read notifications" on public.admin_notifications for select to authenticated using ((select public.is_admin()));
revoke insert, update, delete on public.admin_notifications from anon, authenticated;

create or replace function public.notify_business_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.admin_notifications (kind, business_id, details)
    values (case when new.plan = 'trial' then 'trial_started' else 'signup' end, new.id,
            jsonb_build_object('plan', new.plan, 'chosen_plan', new.chosen_plan));
  elsif new.plan is distinct from old.plan and new.plan in ('starter', 'pro', 'elite') then
    insert into public.admin_notifications (kind, business_id, details)
    values (case when old.plan in ('starter', 'pro', 'elite') then 'plan_changed' else 'plan_paid' end, new.id,
            jsonb_build_object('from', old.plan, 'to', new.plan));
  elsif new.status = 'cancelled' and old.status is distinct from 'cancelled' then
    insert into public.admin_notifications (kind, business_id, details)
    values ('cancelled', new.id, jsonb_build_object('plan', new.plan));
  end if;
  return new;
end;
$$;
drop trigger if exists businesses_notify on public.businesses;
create trigger businesses_notify
  after insert or update of plan, status on public.businesses
  for each row execute function public.notify_business_events();

create or replace function public.notify_number_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'number_requests' then
    if new.status = 'failed' and old.status is distinct from 'failed' and new.attempts in (1, 5) then
      insert into public.admin_notifications (kind, business_id, details)
      values ('number_failed', new.business_id, jsonb_build_object('error', new.error, 'attempts', new.attempts));
    end if;
  elsif new.active and (tg_op = 'INSERT' or not coalesce(old.active, false) or old.business_id is distinct from new.business_id) then
    insert into public.admin_notifications (kind, business_id, details)
    values ('number_ready', new.business_id, jsonb_build_object('e164', new.e164));
  end if;
  return new;
end;
$$;
drop trigger if exists number_requests_notify on public.number_requests;
create trigger number_requests_notify
  after update of status on public.number_requests
  for each row execute function public.notify_number_events();
drop trigger if exists phone_numbers_notify on public.phone_numbers;
create trigger phone_numbers_notify
  after insert or update of active, business_id on public.phone_numbers
  for each row execute function public.notify_number_events();

-- ------------------------------------------------------------ the every-minute job
-- pg_cron proves itself to the edge function with a token kept in Vault.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'ansr_cron_token') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'ansr_cron_token', 'Token pg_cron sends to ANSR edge functions');
  end if;
end;
$$;

create or replace function public.cron_token_ok(p_token text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'ansr_cron_token' and decrypted_secret = p_token);
$$;

revoke execute on function public.claim_number_requests(), public.release_idle_numbers(), public.cron_token_ok(text)
  from public, anon, authenticated;

update public.admin_settings set auto_assign_numbers = true, updated_at = now();
