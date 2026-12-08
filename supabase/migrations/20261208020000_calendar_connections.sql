-- ANSR: a business's own calendar (Google now, Apple later). When ANSR books,
-- changes or cancels a booking, the google-calendar Edge Function puts it in
-- their calendar.

create table if not exists public.calendar_connections (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  provider text not null check (provider in ('google', 'apple', 'outlook')),
  account_email text,
  refresh_token text,            -- never readable by customers (no select policy)
  calendar_id text not null default 'primary',
  connected_at timestamptz not null default now(),
  last_error text,
  last_synced_at timestamptz
);
alter table public.calendar_connections enable row level security;
drop policy if exists "staff read calendar connections" on public.calendar_connections;
create policy "staff read calendar connections" on public.calendar_connections
  for select to authenticated using ((select public.is_admin()));
revoke insert, update, delete on public.calendar_connections from anon, authenticated;
revoke select on public.calendar_connections from anon, authenticated;
grant select (business_id, provider, account_email, calendar_id, connected_at, last_error, last_synced_at)
  on public.calendar_connections to authenticated;

-- What the business sees: which calendar is connected (never the token).
create or replace function public.my_calendar_connection(p_business uuid)
returns table (provider text, account_email text, connected_at timestamptz, last_error text, last_synced_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.provider, c.account_email, c.connected_at, c.last_error, c.last_synced_at
  from public.calendar_connections c
  where c.business_id = p_business and (public.is_member(p_business) or public.is_admin());
$$;
revoke execute on function public.my_calendar_connection(uuid) from public, anon;
grant execute on function public.my_calendar_connection(uuid) to authenticated;

-- New or changed booking → ask the Edge Function to sync it (only if a calendar is connected).
create or replace function public.bookings_sync_calendar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.calendar_connections c where c.business_id = new.business_id and c.refresh_token is not null) then
    perform net.http_post(
      url := 'https://cmqkbhmlwpewdnvaatqz.supabase.co/functions/v1/google-calendar',
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := jsonb_build_object('action', 'sync_booking', 'booking_id', new.id),
      timeout_milliseconds := 15000
    );
  end if;
  return new;
exception when others then
  -- Never block a booking because the calendar sync couldn't be queued.
  return new;
end;
$$;
drop trigger if exists bookings_sync_calendar on public.bookings;
create trigger bookings_sync_calendar
  after insert or update of starts_at, ends_at, status, service, customer_name, customer_phone on public.bookings
  for each row execute function public.bookings_sync_calendar();
