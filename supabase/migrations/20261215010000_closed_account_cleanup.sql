-- Privacy policy: "Call summaries, messages and bookings: while the business has an account,
-- and deleted within 90 days after it closes." Billing and payment records stay 6 years.
--
-- closed_at: set when an account is cancelled, cleared if it's reopened.
-- A trial that ended without a plan counts as closed from trial_ends_at.

alter table public.businesses add column if not exists closed_at timestamptz;

create or replace function public.set_closed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'cancelled' and (old.status is distinct from 'cancelled') then
    new.closed_at := now();
  elsif new.status <> 'cancelled' then
    new.closed_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists businesses_set_closed_at on public.businesses;
create trigger businesses_set_closed_at
  before update of status on public.businesses
  for each row execute function public.set_closed_at();

-- Daily (ansr-purge-call-data, 03:15): recordings and raw transcripts past each business's
-- retention period, then everything about callers for accounts closed 90+ days ago.
create or replace function public.purge_expired_call_data()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
  m integer;
  gone uuid[];
begin
  update public.calls c
  set recording_url = null, transcript = null
  from public.businesses b
  where b.id = c.business_id
    and c.started_at < now() - make_interval(days => b.recording_retention_days)
    and (c.recording_url is not null or c.transcript is not null);
  get diagnostics n = row_count;

  select coalesce(array_agg(b.id), '{}') into gone
  from public.businesses b
  where (b.status = 'cancelled' and b.closed_at < now() - interval '90 days')
     or (b.plan = 'trial' and b.trial_ends_at < now() - interval '90 days');

  if array_length(gone, 1) > 0 then
    delete from public.bookings where business_id = any(gone);      -- reminder calls go with them
    delete from public.reminder_calls where business_id = any(gone);
    delete from public.calls where business_id = any(gone);
    get diagnostics m = row_count;
    n := n + m;
    delete from public.calendar_connections where business_id = any(gone);
    -- call_payments and invoices are billing records: kept 6 years.
  end if;
  return n;
end;
$$;

revoke execute on function public.purge_expired_call_data() from public, anon, authenticated;
