-- Free trials can't be farmed for phone numbers.
--  * A trial only gets a number once its owner has confirmed their email.
--  * A trial whose owner has the same mobile or email (Gmail dots and +tags ignored) as an
--    earlier account is held, and staff are alerted. Staff can still give it a number from
--    the admin console (that request is marked approved and skips these checks).
--  * At most 20 trial numbers are handed out in 24 hours; the rest wait.
--  * One business per person: create_business refuses a second one (staff excepted).

alter table public.number_requests drop constraint if exists number_requests_status_check;
alter table public.number_requests add constraint number_requests_status_check
  check (status in ('pending', 'working', 'assigned', 'failed', 'cancelled', 'held'));
alter table public.number_requests add column if not exists approved boolean not null default false;

create or replace function public.normalise_email(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(e, '@', 2) in ('gmail.com', 'googlemail.com')
      then replace(split_part(split_part(e, '@', 1), '+', 1), '.', '') || '@gmail.com'
    else split_part(split_part(e, '@', 1), '+', 1) || '@' || split_part(e, '@', 2)
  end
  from (select lower(trim(coalesce(p, ''))) as e) x;
$$;

-- The last 9 digits of a phone number, so 087…, +35387… and 0035387… match.
create or replace function public.phone_key(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(right(regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g'), 9), '');
$$;

-- Why a trial can't have a number yet: 'unconfirmed', 'repeat: <name>', 'cap', or null (ok).
create or replace function public.trial_number_block(p_business uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b public.businesses;
  u_email text;
  u_confirmed timestamptz;
  u_mobile text;
  other text;
begin
  select * into b from public.businesses where id = p_business;
  if b.id is null or b.plan <> 'trial' then return null; end if;

  select email, email_confirmed_at into u_email, u_confirmed from auth.users where id = b.created_by;
  if u_confirmed is null then return 'unconfirmed'; end if;

  select mobile into u_mobile from public.profiles where id = b.created_by;
  select ob.name into other
  from public.businesses ob
  join auth.users ou on ou.id = ob.created_by
  left join public.profiles op on op.id = ob.created_by
  where ob.id <> b.id and ob.created_at < b.created_at and ob.created_by <> b.created_by
    and (public.normalise_email(ou.email) = public.normalise_email(u_email)
         or (public.phone_key(u_mobile) is not null and public.phone_key(op.mobile) = public.phone_key(u_mobile)))
  order by ob.created_at
  limit 1;
  if other is not null then return 'repeat: ' || other; end if;

  if (select count(*) from public.number_requests r join public.businesses tb on tb.id = r.business_id
      where r.status = 'assigned' and tb.plan = 'trial' and r.updated_at > now() - interval '24 hours') >= 20 then
    return 'cap';
  end if;
  return null;
end;
$$;
revoke execute on function public.trial_number_block(uuid) from public, anon, authenticated;

create or replace function public.claim_number_requests()
returns setof public.number_requests
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Hold repeat trials and tell staff.
  with h as (
    update public.number_requests r
    set status = 'held', error = 'Possible repeat free trial: same email or mobile as ' ||
          substr(public.trial_number_block(r.business_id), 9), updated_at = now()
    where r.status = 'pending' and not r.approved
      and public.trial_number_block(r.business_id) like 'repeat: %'
    returning r.business_id, r.error)
  insert into public.admin_notifications (kind, business_id, details)
  select 'trial_held', business_id, jsonb_build_object('reason', error) from h;

  return query
  update public.number_requests r
  set status = 'working', updated_at = now()
  where r.business_id in (
    select q.business_id from public.number_requests q
    where (q.status = 'pending'
           or (q.status = 'failed' and q.attempts < 5 and q.updated_at < now() - interval '5 minutes')
           or (q.status = 'working' and q.updated_at < now() - interval '10 minutes'))
      and (q.approved or public.trial_number_block(q.business_id) is null)
    order by q.created_at
    limit 10
    for update skip locked
  )
  returning r.*;
end;
$$;
revoke execute on function public.claim_number_requests() from public, anon, authenticated;

-- Staff asking for a number skips the trial checks.
create or replace function public.admin_request_number(p_business uuid, p_area_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  insert into public.number_requests (business_id, area_code, approved)
  values (p_business, nullif(trim(p_area_code), ''), true)
  on conflict (business_id) do update
    set status = 'pending', area_code = excluded.area_code, error = null, approved = true, updated_at = now();
  perform public.log_admin(p_business, 'request_number', jsonb_build_object('area_code', p_area_code));
end;
$$;

-- One business per person (staff can make more).
create or replace function public.create_business(p_name text, p_trade text, p_chosen_plan text default 'pro', p_business_phone text default null, p_website text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  bid uuid;
begin
  if uid is null then raise exception 'Sign in first'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Business name is required'; end if;
  if not public.is_admin() and exists (select 1 from public.businesses where created_by = uid) then
    raise exception 'You already have a business on ANSR. Contact us to add another.';
  end if;
  insert into public.businesses (name, trade, chosen_plan, business_phone, website, created_by)
  values (trim(p_name), p_trade, p_chosen_plan, p_business_phone, p_website, uid)
  returning id into bid;
  insert into public.business_members (business_id, user_id, role) values (bid, uid, 'owner');
  insert into public.credit_accounts (business_id) values (bid);
  insert into public.knowledge_bases (business_id, trade) values (bid, p_trade);
  return bid;
end;
$$;
