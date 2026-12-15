-- One free trial per person (same email, ignoring Gmail dots/+tags, or same mobile), for ever,
-- unless ANSR staff give another one. A repeat sign-up's trial ends at once: the dashboard
-- locks to the plan picker with a "you've already had a free trial" note, no number is bought,
-- and staff get an alert with a "Give free trial" button.

alter table public.businesses
  add column if not exists trial_blocked boolean not null default false,
  add column if not exists trial_blocked_reason text;

-- Every trial that got going, kept even if the account is later closed or deleted.
create table if not exists public.trial_history (
  id bigint generated always as identity primary key,
  business_id uuid,
  email_key text,
  phone_key text,
  created_at timestamptz not null default now()
);
create index if not exists trial_history_email_idx on public.trial_history (email_key);
create index if not exists trial_history_phone_idx on public.trial_history (phone_key);
alter table public.trial_history enable row level security; -- staff and jobs only

-- Everyone who has had a business so far has had a trial.
insert into public.trial_history (business_id, email_key, phone_key, created_at)
select b.id, public.normalise_email(u.email), public.phone_key(p.mobile), b.created_at
from public.businesses b
join auth.users u on u.id = b.created_by
left join public.profiles p on p.id = b.created_by
where not exists (select 1 from public.trial_history h where h.business_id = b.id);

-- Repeat check: other businesses (live) and the trial history (includes closed accounts).
create or replace function public.trial_number_block(p_business uuid)
returns text
language plpgsql
stable
security definer
set search_path to ''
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

  if exists (
    select 1 from public.trial_history h
    where h.business_id is distinct from b.id and h.created_at < b.created_at
      and (h.email_key = public.normalise_email(u_email)
           or (public.phone_key(u_mobile) is not null and h.phone_key = public.phone_key(u_mobile)))
  ) then
    return 'repeat: an earlier ANSR account';
  end if;

  if (select count(*) from public.number_requests r join public.businesses tb on tb.id = r.business_id
      where r.status = 'assigned' and tb.plan = 'trial' and r.updated_at > now() - interval '24 hours') >= 20 then
    return 'cap';
  end if;
  return null;
end;
$$;

-- The every-minute number job: a repeat trial is held AND its trial ends straight away.
create or replace function public.claim_number_requests()
returns setof public.number_requests
language plpgsql
security definer
set search_path to ''
as $$
begin
  with h as (
    update public.number_requests r
    set status = 'held', error = 'Repeat free trial: same email or mobile as ' ||
          substr(public.trial_number_block(r.business_id), 9), updated_at = now()
    where r.status = 'pending' and not r.approved
      and public.trial_number_block(r.business_id) like 'repeat: %'
    returning r.business_id, r.error),
  ended as (
    update public.businesses b
    set trial_ends_at = least(coalesce(b.trial_ends_at, now()), now()), trial_blocked = true, trial_blocked_reason = h.error
    from h where b.id = h.business_id and b.plan = 'trial'
    returning b.id)
  insert into public.admin_notifications (kind, business_id, details)
  select 'trial_held', business_id, jsonb_build_object('reason', error) from h;

  -- Trials that get going are remembered for good.
  insert into public.trial_history (business_id, email_key, phone_key)
  select b.id, public.normalise_email(u.email), public.phone_key(p.mobile)
  from public.number_requests r
  join public.businesses b on b.id = r.business_id and b.plan = 'trial'
  join auth.users u on u.id = b.created_by
  left join public.profiles p on p.id = b.created_by
  where r.status = 'pending' and (r.approved or public.trial_number_block(r.business_id) is null)
    and not exists (select 1 from public.trial_history th where th.business_id = b.id);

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

-- Staff: give this account a free trial anyway (24 hours by default) and let its number through.
create or replace function public.admin_grant_trial(p_business uuid, p_hours int default 24)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  perform public.require_admin();
  update public.businesses
  set trial_blocked = false, trial_blocked_reason = null,
      trial_ends_at = now() + make_interval(hours => greatest(1, least(coalesce(p_hours, 24), 720))),
      trial_warned_at = null, trial_expired_alerted_at = null
  where id = p_business and plan = 'trial';
  if not found then raise exception 'That account is not on a free trial'; end if;
  insert into public.number_requests (business_id, approved)
  values (p_business, true)
  on conflict (business_id) do update
    set approved = true, error = null, updated_at = now(),
        status = case when public.number_requests.status in ('held', 'failed') then 'pending' else public.number_requests.status end;
  perform public.log_admin(p_business, 'grant_trial', jsonb_build_object('hours', p_hours));
end;
$$;
revoke all on function public.admin_grant_trial(uuid, int) from public, anon;
grant execute on function public.admin_grant_trial(uuid, int) to authenticated;
