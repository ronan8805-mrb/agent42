-- Faults, symptoms and notes added to a booking after it's made (by ANSR on the call, or by hand)
-- also reach the business's Google Calendar event.
create or replace trigger bookings_sync_calendar
  after insert or update of starts_at, ends_at, status, service, customer_name, customer_phone, details on public.bookings
  for each row execute function public.bookings_sync_calendar();
