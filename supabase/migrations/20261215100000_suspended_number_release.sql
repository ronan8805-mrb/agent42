-- A paid account with no minutes and no credit is suspended (can_answer = 'off'). This job, every
-- minute, keeps track of when that started, warns the owner, and releases the number after 72
-- hours. When they top up (or a new month starts) the clock stops, and an account that lost its
-- number is queued for one again (its own old number comes back first if it's still free).
alter table public.businesses add column if not exists suspended_since timestamptz;
alter table public.businesses add column if not exists suspension_warned_at timestamptz;
alter table public.businesses add column if not exists number_lost_at timestamptz; -- released for being suspended

create or replace function public.track_suspensions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  -- The clock starts: tell the owner and staff.
  with s as (
    update public.businesses b set suspended_since = now(), suspension_warned_at = null
    where b.suspended_since is null
      and b.plan in ('starter', 'pro', 'elite') and b.status in ('setting_up', 'live')
      and public.can_answer(b.id) = 'off'
    returning b.id)
  insert into public.admin_notifications (kind, business_id, details)
  select 'suspended', id, '{}'::jsonb from s;

  -- The clock stops: topped up, new month, paused, cancelled or changed plan.
  update public.businesses b set suspended_since = null, suspension_warned_at = null
  where b.suspended_since is not null
    and (b.plan not in ('starter', 'pro', 'elite') or b.status not in ('setting_up', 'live')
         or public.can_answer(b.id) <> 'off');

  -- 24 hours left: one more warning.
  with w as (
    update public.businesses b set suspension_warned_at = now()
    where b.suspended_since <= now() - interval '48 hours' and b.suspension_warned_at is null
      and exists (select 1 from public.phone_numbers p where p.business_id = b.id and p.active)
    returning b.id)
  insert into public.admin_notifications (kind, business_id, details)
  select 'suspension_warning', id, '{}'::jsonb from w;

  -- 72 hours: release the number (this job runs every minute, so it's never later than 72 hours).
  with r as (
    update public.phone_numbers p set active = false
    from public.businesses b
    where b.id = p.business_id and p.active
      and b.suspended_since <= now() - interval '71 hours 58 minutes'
    returning p.business_id, p.e164),
  m as (update public.businesses b set number_lost_at = now() from r where b.id = r.business_id returning b.id)
  insert into public.admin_notifications (kind, business_id, details)
  select 'number_released', business_id, jsonb_build_object('e164', e164) from r;
  get diagnostics n = row_count;

  -- Back in service after losing the number that way: queue one. (Only those: other accounts
  -- without a number are left alone.)
  with q as (
    update public.businesses b set number_lost_at = null
    where b.number_lost_at is not null and b.suspended_since is null
      and b.plan in ('starter', 'pro', 'elite') and b.status in ('setting_up', 'live')
    returning b.id, b.requested_area_code)
  insert into public.number_requests (business_id, area_code)
  select q.id, q.requested_area_code from q
  where not exists (select 1 from public.phone_numbers p where p.business_id = q.id and p.active)
  on conflict (business_id) do update
    set status = 'pending', error = null, attempts = 0, updated_at = now()
    where public.number_requests.status in ('cancelled', 'assigned');

  return n;
end;
$$;
revoke execute on function public.track_suspensions() from public, anon, authenticated;

select cron.schedule('ansr-suspensions', '* * * * *', 'select public.track_suspensions()');
