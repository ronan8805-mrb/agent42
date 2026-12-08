-- Elite card payments: email receipts for the caller.
-- The voice agent asks for an email (spelled back and confirmed), Stripe emails the receipt
-- when the card goes through, and the business can view or re-send it from Payments.

alter table public.call_payments
  add column if not exists caller_email text check (caller_email is null or caller_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  add column if not exists receipt_url text,
  add column if not exists receipt_number text,
  add column if not exists receipt_sent_at timestamptz;

alter table public.payment_events drop constraint if exists payment_events_event_check;
alter table public.payment_events add constraint payment_events_event_check check (event in (
  'created', 'status_changed', 'card_requested', 'card_failed', 'declined', 'charged',
  'fee_held', 'fee_returned', 'fee_return_failed', 'refunded', 'refund_failed',
  'dispute', 'note', 'receipt_sent', 'receipt_failed'
));

-- Same as before, plus the caller's email for the receipt.
drop function if exists public.create_call_payment(uuid, integer, text, text, text, text, uuid, uuid, text);
create or replace function public.create_call_payment(
  p_business uuid, p_amount_cents integer, p_kind text, p_description text,
  p_caller_name text default null, p_caller_phone text default null,
  p_booking uuid default null, p_call uuid default null, p_resume_url text default null,
  p_caller_email text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_email text := nullif(lower(trim(p_caller_email)), '');
begin
  if not public.business_is_elite(p_business) then
    raise exception 'Card payments on calls are part of the Elite plan';
  end if;
  if not exists (select 1 from public.payment_settings where business_id = p_business and charges_enabled) then
    raise exception 'Card payments are not set up for this business';
  end if;
  if v_email is not null and v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    v_email := null;
  end if;
  insert into public.call_payments (business_id, booking_id, call_id, caller_name, caller_phone, caller_email, description, kind, amount_cents, resume_url)
  values (p_business, p_booking, p_call, p_caller_name, p_caller_phone, v_email, coalesce(nullif(trim(p_description), ''), 'Payment'), p_kind, p_amount_cents, p_resume_url)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.create_call_payment(uuid, integer, text, text, text, text, uuid, uuid, text, text) from public, anon, authenticated;
