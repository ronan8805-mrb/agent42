-- The phone company's reason when a reminder call can't be placed (for ANSR staff; customers see outcome_note).
alter table public.reminder_calls add column if not exists error text;
