-- Admin master controls: plan/status changes, trials, credit adjustments,
-- Twilio numbers (manual or automatic), and a log of every admin action.

-- ------------------------------------------------------------ settings
create table public.admin_settings (
  id boolean primary key default true check (id),
  auto_assign_numbers boolean not null default false,
  default_area_code text not null default '076', -- ANSR uses Irish national 076 numbers
  updated_at timestamptz not null default now()
);
insert into public.admin_settings default values;

-- ------------------------------------------------------------ number queue
-- Paid accounts with no number get a request here. The Twilio edge function
-- (supabase/functions/twilio-numbers) buys and attaches numbers for pending
-- requests, automatically when auto_assign_numbers is on.
create table public.number_requests (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  area_code text,
  status text not null default 'pending' check (status in ('pending', 'assigned', 'failed', 'cancelled')),
  error text,
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index number_requests_status_idx on public.number_requests (status);

-- ------------------------------------------------------------ audit log
create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users (id) on delete set null,
  business_id uuid references public.businesses (id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_actions_business_idx on public.admin_actions (business_id, created_at desc);
create index admin_actions_admin_idx on public.admin_actions (admin_id);

alter table public.admin_settings enable row level security;
alter table public.number_requests enable row level security;
alter table public.admin_actions enable row level security;
create policy "staff read settings" on public.admin_settings for select to authenticated using ((select public.is_admin()));
create policy "staff read number requests" on public.number_requests for select to authenticated using ((select public.is_admin()));
create policy "staff read admin log" on public.admin_actions for select to authenticated using ((select public.is_admin()));
revoke insert, update, delete on public.admin_settings, public.number_requests, public.admin_actions from anon, authenticated;

-- Staff can also see every call (for support) only with permission; numbers,
-- members and the rest are already readable by staff.

-- ------------------------------------------------------------ helpers
create function public.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'ANSR staff only';
  end if;
  return auth.uid();
end;
$$;

create function public.log_admin(p_business uuid, p_action text, p_details jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.admin_actions (admin_id, business_id, action, details)
  values (auth.uid(), p_business, p_action, coalesce(p_details, '{}'::jsonb));
$$;

-- A business becomes paid (Starter or Pro) and has no active number:
-- queue it for a number.
create function public.queue_number_if_needed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.plan in ('starter', 'pro')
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
create trigger businesses_queue_number
  after insert or update of plan on public.businesses
  for each row execute function public.queue_number_if_needed();

-- ------------------------------------------------------------ admin actions
create function public.admin_set_plan(p_business uuid, p_plan text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_plan text;
begin
  perform public.require_admin();
  if p_plan not in ('trial', 'starter', 'pro') then
    raise exception 'Unknown plan %', p_plan;
  end if;
  select plan into old_plan from public.businesses where id = p_business;
  update public.businesses
  set plan = p_plan,
      chosen_plan = case when p_plan in ('starter', 'pro') then p_plan else chosen_plan end,
      trial_ends_at = case when p_plan = 'trial' then coalesce(trial_ends_at, now() + interval '24 hours') else null end,
      current_period_start = case when p_plan <> old_plan then now() else current_period_start end,
      status = case when p_plan in ('starter', 'pro') and status = 'setting_up' then 'live' else status end
  where id = p_business;
  perform public.log_admin(p_business, 'set_plan', jsonb_build_object('from', old_plan, 'to', p_plan));
end;
$$;

create function public.admin_set_status(p_business uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.businesses set status = p_status where id = p_business;
  perform public.log_admin(p_business, 'set_status', jsonb_build_object('to', p_status));
end;
$$;

create function public.admin_extend_trial(p_business uuid, p_hours integer)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  ends timestamptz;
begin
  perform public.require_admin();
  update public.businesses
  set trial_ends_at = greatest(coalesce(trial_ends_at, now()), now()) + make_interval(hours => p_hours)
  where id = p_business and plan = 'trial'
  returning trial_ends_at into ends;
  if ends is null then
    raise exception 'Only accounts on the free trial can be extended';
  end if;
  perform public.log_admin(p_business, 'extend_trial', jsonb_build_object('hours', p_hours, 'ends', ends));
  return ends;
end;
$$;

-- Add (positive) or remove (negative) prepaid credit by hand, e.g. goodwill.
create function public.admin_adjust_credit(p_business uuid, p_cents integer, p_note text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  bal integer;
  applied integer;
begin
  perform public.require_admin();
  select balance_cents into bal from public.credit_accounts where business_id = p_business for update;
  if bal is null then
    raise exception 'No credit account for this business';
  end if;
  applied := greatest(p_cents, -bal);
  update public.credit_accounts set balance_cents = balance_cents + applied, updated_at = now()
  where business_id = p_business returning balance_cents into bal;
  insert into public.credit_transactions (business_id, kind, amount_cents, note)
  values (p_business, 'adjustment', applied, coalesce(nullif(trim(p_note), ''), 'Adjusted by ANSR'));
  perform public.log_admin(p_business, 'adjust_credit', jsonb_build_object('cents', applied, 'note', p_note));
  return bal;
end;
$$;

-- Attach a number by hand (one already bought in Twilio).
create function public.admin_attach_number(p_business uuid, p_e164 text, p_twilio_sid text, p_area_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  nid uuid;
  clean text := regexp_replace(coalesce(p_e164, ''), '[^0-9+]', '', 'g');
begin
  perform public.require_admin();
  if clean ~ '^076[0-9]{7}$' then
    clean := '+353' || substr(clean, 2);
  end if;
  if clean !~ '^\+35376[0-9]{7}$' then
    raise exception 'ANSR numbers are Irish national 076 numbers: enter it as 076 XXX XXXX or +35376XXXXXXX';
  end if;
  insert into public.phone_numbers (business_id, e164, twilio_sid, area_code)
  values (p_business, clean, nullif(trim(p_twilio_sid), ''), nullif(trim(p_area_code), ''))
  returning id into nid;
  update public.number_requests set status = 'assigned', error = null, updated_at = now() where business_id = p_business;
  update public.businesses set status = 'live' where id = p_business and status = 'setting_up';
  perform public.log_admin(p_business, 'attach_number', jsonb_build_object('e164', clean, 'twilio_sid', p_twilio_sid));
  return nid;
end;
$$;

create function public.admin_release_number(p_number uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  b uuid;
  e text;
begin
  perform public.require_admin();
  update public.phone_numbers set active = false where id = p_number returning business_id, e164 into b, e;
  perform public.log_admin(b, 'release_number', jsonb_build_object('e164', e));
end;
$$;

create function public.admin_request_number(p_business uuid, p_area_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  insert into public.number_requests (business_id, area_code)
  values (p_business, nullif(trim(p_area_code), ''))
  on conflict (business_id) do update set status = 'pending', area_code = excluded.area_code, error = null, updated_at = now();
  perform public.log_admin(p_business, 'request_number', jsonb_build_object('area_code', p_area_code));
end;
$$;

create function public.admin_update_settings(p_auto_assign boolean, p_default_area text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.admin_settings
  set auto_assign_numbers = p_auto_assign,
      default_area_code = coalesce(nullif(trim(p_default_area), ''), default_area_code),
      updated_at = now();
  perform public.log_admin(null, 'update_settings', jsonb_build_object('auto_assign_numbers', p_auto_assign, 'default_area_code', p_default_area));
end;
$$;

create function public.admin_set_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  if p_role not in ('customer', 'admin') then
    raise exception 'Unknown role';
  end if;
  if p_user = auth.uid() and p_role <> 'admin' then
    raise exception 'You cannot remove your own admin access';
  end if;
  update public.profiles set role = p_role where id = p_user;
  perform public.log_admin(null, 'set_role', jsonb_build_object('user', p_user, 'role', p_role));
end;
$$;

-- Only signed-in staff may call these (each checks is_admin itself).
revoke execute on function public.require_admin(), public.log_admin(uuid, text, jsonb), public.queue_number_if_needed() from public, anon, authenticated;
revoke execute on function
  public.admin_set_plan(uuid, text), public.admin_set_status(uuid, text), public.admin_extend_trial(uuid, integer),
  public.admin_adjust_credit(uuid, integer, text), public.admin_attach_number(uuid, text, text, text),
  public.admin_release_number(uuid), public.admin_request_number(uuid, text),
  public.admin_update_settings(boolean, text), public.admin_set_role(uuid, text)
  from public, anon;
grant execute on function
  public.admin_set_plan(uuid, text), public.admin_set_status(uuid, text), public.admin_extend_trial(uuid, integer),
  public.admin_adjust_credit(uuid, integer, text), public.admin_attach_number(uuid, text, text, text),
  public.admin_release_number(uuid), public.admin_request_number(uuid, text),
  public.admin_update_settings(boolean, text), public.admin_set_role(uuid, text)
  to authenticated;
