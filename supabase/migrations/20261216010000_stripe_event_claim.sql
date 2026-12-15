-- Stripe webhook claims each event ('processing') before handling it, so a retry
-- arriving at the same moment is recognised as a duplicate (audit #16).
alter table public.stripe_events drop constraint if exists stripe_events_status_check;
alter table public.stripe_events add constraint stripe_events_status_check
  check (status in ('processing', 'done', 'ignored', 'failed'));
