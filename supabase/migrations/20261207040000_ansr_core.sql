-- ANSR core schema: plans, businesses (one per sign-up, private to its members),
-- trade knowledge bases, numbers, calls, bookings, prepaid credit and invoices.
--
-- Money is stored in cents, incl. VAT (23%). Plans: Starter €99 / 100 min / 15c,
-- Pro €149 / 300 min / 12c. Free trial: 24 hours or 60 minutes.
-- Customers sign in with Supabase Auth. Row-level security keeps every business
-- private to its members; ANSR staff (profiles.role = 'admin') see everything.
-- Balances, plans, calls and invoices are only changed by the server (Stripe and
-- Twilio webhooks, the voice agent) using the service role or the functions below.

-- ---------------------------------------------------------------- legacy tables
-- The old demo tables calls, bookings and invoices were empty and unused by the
-- site; keep them under a legacy_ name until they are dropped.
alter table if exists public.calls rename to legacy_calls;
alter table if exists public.bookings rename to legacy_bookings;
alter table if exists public.invoices rename to legacy_invoices;

-- ---------------------------------------------------------------- reference data
create table public.plans (
  id text primary key check (id in ('trial', 'starter', 'pro')),
  name text not null,
  price_cents integer not null,           -- per month, incl. VAT
  included_minutes integer not null,       -- per month (trial: in total)
  extra_rate_cents integer,                -- per extra minute from prepaid credit; null on trial
  trial_hours integer
);
insert into public.plans values
  ('trial',   'Free trial', 0,     60,  null, 24),
  ('starter', 'Starter',    9900,  100, 15,   null),
  ('pro',     'Pro',        14900, 300, 12,   null);

create table public.trades (
  id text primary key,
  label text not null,
  grp text not null
);
insert into public.trades (id, label, grp) values
  ('salon', 'Hair salon', 'Beauty & wellness'), ('barber', 'Barber', 'Beauty & wellness'),
  ('beauty', 'Beauty & nails', 'Beauty & wellness'), ('gym', 'Gym & fitness', 'Beauty & wellness'),
  ('garage', 'Garage & mechanic', 'Motor & trades'), ('tyres', 'Tyres & exhaust', 'Motor & trades'),
  ('plumber', 'Plumber & heating', 'Motor & trades'), ('electric', 'Electrician', 'Motor & trades'),
  ('lock', 'Locksmith', 'Motor & trades'), ('taxi', 'Taxi & transfers', 'Motor & trades'),
  ('driving', 'Driving school', 'Motor & trades'),
  ('steel', 'Steel fabrication', 'Construction & industrial'), ('carpenter', 'Carpenter & joiner', 'Construction & industrial'),
  ('dental', 'Dental clinic', 'Health'), ('gp', 'GP practice', 'Health'),
  ('physio', 'Physio & therapy', 'Health'), ('vet', 'Vet', 'Health'),
  ('resto', 'Restaurant', 'Food & hospitality'), ('takeaway', 'Takeaway', 'Food & hospitality'),
  ('hotel', 'Hotel & B&B', 'Food & hospitality'),
  ('solicitor', 'Solicitor', 'Professional & services'), ('accountant', 'Accountant', 'Professional & services'),
  ('property', 'Estate & letting agent', 'Professional & services'), ('clean', 'Cleaning', 'Professional & services'),
  ('courier', 'Courier & logistics', 'Professional & services');

-- ---------------------------------------------------------------- people
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  mobile text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- A profile row for every new sign-in. Role is always 'customer'; staff are
-- promoted by hand in the dashboard.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, mobile)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.email,
    new.raw_user_meta_data ->> 'mobile'
  );
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

-- ---------------------------------------------------------------- businesses
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  trade text not null references public.trades (id),
  plan text not null default 'trial' references public.plans (id),
  chosen_plan text not null default 'pro' check (chosen_plan in ('starter', 'pro')),
  status text not null default 'setting_up'
    check (status in ('setting_up', 'live', 'paused', 'cancelled')),
  trial_ends_at timestamptz default (now() + interval '24 hours'),
  business_phone text,
  website text,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  current_period_start timestamptz not null default date_trunc('month', now()),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index businesses_trade_idx on public.businesses (trade);
create index businesses_plan_idx on public.businesses (plan);
create index businesses_created_by_idx on public.businesses (created_by);

create table public.business_members (
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index business_members_user_idx on public.business_members (user_id);

create function public.is_member(b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.business_members
    where business_id = b and user_id = (select auth.uid())
  );
$$;

create function public.is_owner(b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.business_members
    where business_id = b and user_id = (select auth.uid()) and role = 'owner'
  );
$$;

-- Sign-up step: creates the business on a free trial, makes the caller its
-- owner, and opens its prepaid credit account. Plan changes come from Stripe.
create function public.create_business(
  p_name text,
  p_trade text,
  p_chosen_plan text default 'pro',
  p_business_phone text default null,
  p_website text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  bid uuid;
begin
  if uid is null then
    raise exception 'Sign in first';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'Business name is required';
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

-- ---------------------------------------------------------------- setup
create table public.phone_numbers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  e164 text not null unique,
  area_code text,
  twilio_sid text unique,
  label text not null default 'Main number',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index phone_numbers_business_idx on public.phone_numbers (business_id);

-- One knowledge base per business, in the shape of its trade template:
-- business details, trade details, prices (or prices off), answers, call rules,
-- website, calendar choice.
create table public.knowledge_bases (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  trade text not null references public.trades (id),
  data jsonb not null default '{}'::jsonb,
  prices_on boolean not null default true,
  website_url text,
  website_read_at timestamptz,
  weekly_website_read boolean not null default true,
  calendar text check (calendar in ('ansr', 'google')),
  updated_at timestamptz not null default now()
);
create index knowledge_bases_trade_idx on public.knowledge_bases (trade);

-- ---------------------------------------------------------------- calls
create table public.calls (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  phone_number_id uuid references public.phone_numbers (id) on delete set null,
  caller_number text not null,             -- always captured
  caller_name text,                        -- always asked
  started_at timestamptz not null default now(),
  duration_sec integer not null default 0 check (duration_sec >= 0),
  billed_minutes integer not null default 0,
  billed_from text check (billed_from in ('trial', 'included', 'credit', 'messages_only')),
  credit_cents integer not null default 0,
  outcome text check (outcome in ('booked', 'order', 'urgent', 'message', 'quote', 'answered', 'declined', 'missed')),
  urgent boolean not null default false,
  urgent_done_at timestamptz,
  summary text,
  details jsonb not null default '{}'::jsonb,   -- trade-specific fields (job, address, order…)
  transcript text,
  recording_url text,                           -- Pro only
  language text,
  twilio_call_sid text unique,
  created_at timestamptz not null default now()
);
create index calls_business_started_idx on public.calls (business_id, started_at desc);
create index calls_urgent_idx on public.calls (business_id) where urgent and urgent_done_at is null;
create index calls_phone_number_idx on public.calls (phone_number_id);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  call_id uuid references public.calls (id) on delete set null,
  customer_name text not null,
  customer_phone text,
  service text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null default 'confirmed' check (status in ('confirmed', 'pending', 'cancelled')),
  calendar text not null default 'ansr' check (calendar in ('ansr', 'google')),
  google_event_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index bookings_business_starts_idx on public.bookings (business_id, starts_at);
create index bookings_call_idx on public.bookings (call_id);

-- ---------------------------------------------------------------- prepaid credit
create table public.credit_accounts (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  balance_cents integer not null default 0 check (balance_cents >= 0),
  auto_topup boolean not null default true,
  topup_pack_cents integer not null default 2500 check (topup_pack_cents in (1000, 2500, 5000, 10000)),
  monthly_limit_cents integer not null default 10000 check (monthly_limit_cents in (0, 5000, 10000, 20000)), -- 0 = no limit
  low_threshold_cents integer not null default 500,
  updated_at timestamptz not null default now()
);

create table public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  kind text not null check (kind in ('topup', 'auto_topup', 'bonus', 'usage', 'refund', 'adjustment')),
  amount_cents integer not null,           -- + adds credit, - uses credit
  minutes integer,
  call_id uuid references public.calls (id) on delete set null,
  status text not null default 'succeeded' check (status in ('pending', 'succeeded', 'failed')),
  stripe_payment_intent_id text unique,
  note text,
  created_at timestamptz not null default now()
);
create index credit_transactions_business_idx on public.credit_transactions (business_id, created_at desc);
create index credit_transactions_call_idx on public.credit_transactions (call_id);

-- Customers change their own auto top-up settings through this function only.
create function public.update_credit_settings(
  p_business uuid,
  p_auto_topup boolean,
  p_pack_cents integer,
  p_monthly_limit_cents integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_owner(p_business) then
    raise exception 'Only the account owner can change auto top-up';
  end if;
  update public.credit_accounts
  set auto_topup = p_auto_topup,
      topup_pack_cents = p_pack_cents,
      monthly_limit_cents = p_monthly_limit_cents,
      updated_at = now()
  where business_id = p_business;
end;
$$;

-- Server only (Stripe webhook): add a paid top-up. €100 packs get €10 free.
create function public.add_credit(
  p_business uuid,
  p_amount_cents integer,
  p_kind text,
  p_payment_intent text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  bonus integer := case when p_amount_cents = 10000 then 1000 else 0 end;
  new_bal integer;
begin
  if p_kind not in ('topup', 'auto_topup') then
    raise exception 'Top-ups only';
  end if;
  insert into public.credit_transactions (business_id, kind, amount_cents, stripe_payment_intent_id)
  values (p_business, p_kind, p_amount_cents, p_payment_intent);
  if bonus > 0 then
    insert into public.credit_transactions (business_id, kind, amount_cents, note)
    values (p_business, 'bonus', bonus, '€10 free with a €100 top-up');
  end if;
  update public.credit_accounts
  set balance_cents = balance_cents + p_amount_cents + bonus, updated_at = now()
  where business_id = p_business
  returning balance_cents into new_bal;
  return new_bal;
end;
$$;

-- Minutes used so far in the business's current billing period (or trial).
create function public.minutes_used(p_business uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(c.billed_minutes), 0)::integer
  from public.calls c
  join public.businesses b on b.id = c.business_id
  where c.business_id = p_business
    -- the server (no signed-in user), members and staff only
    and ((select auth.uid()) is null or public.is_member(p_business) or public.is_admin())
    and c.billed_from is not null
    and (b.plan = 'trial' or c.started_at >= b.current_period_start);
$$;

-- Server only (voice agent, at the end of each call): bill the call's minutes,
-- rounded up. Included minutes first, then prepaid credit at the plan's rate.
-- Returns how the call was billed; 'messages_only' means no minutes or credit
-- were left, so ANSR should only take messages until the customer tops up.
create function public.bill_call(p_call uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.calls;
  b public.businesses;
  p public.plans;
  mins integer;
  used integer;
  left_incl integer;
  from_credit integer;
  cost integer;
  bal integer;
  result text;
begin
  select * into c from public.calls where id = p_call for update;
  if not found then
    raise exception 'Call % not found', p_call;
  end if;
  if c.billed_from is not null then
    return c.billed_from;                 -- already billed
  end if;
  select * into b from public.businesses where id = c.business_id;
  select * into p from public.plans where id = b.plan;
  mins := ceil(c.duration_sec / 60.0)::integer;
  used := public.minutes_used(b.id);
  left_incl := greatest(p.included_minutes - used, 0);

  if b.plan = 'trial' then
    result := case when left_incl > 0 and now() < b.trial_ends_at then 'trial' else 'messages_only' end;
    update public.calls set billed_minutes = case when result = 'trial' then mins else 0 end, billed_from = result where id = c.id;
    return result;
  end if;

  if mins <= left_incl then
    update public.calls set billed_minutes = mins, billed_from = 'included' where id = c.id;
    return 'included';
  end if;

  from_credit := mins - left_incl;
  cost := from_credit * p.extra_rate_cents;
  select balance_cents into bal from public.credit_accounts where business_id = b.id for update;
  bal := coalesce(bal, 0);
  if bal >= cost then
    update public.credit_accounts set balance_cents = balance_cents - cost, updated_at = now() where business_id = b.id;
    insert into public.credit_transactions (business_id, kind, amount_cents, minutes, call_id)
    values (b.id, 'usage', -cost, from_credit, c.id);
    update public.calls set billed_minutes = mins, billed_from = 'credit', credit_cents = cost where id = c.id;
    return 'credit';
  end if;

  -- Not enough credit: use what is left, the rest of the call was messages only.
  if bal > 0 then
    update public.credit_accounts set balance_cents = 0, updated_at = now() where business_id = b.id;
    insert into public.credit_transactions (business_id, kind, amount_cents, minutes, call_id, note)
    values (b.id, 'usage', -bal, bal / p.extra_rate_cents, c.id, 'credit ran out during the call');
  end if;
  update public.calls set billed_minutes = left_incl + bal / p.extra_rate_cents, billed_from = 'messages_only', credit_cents = bal where id = c.id;
  return 'messages_only';
end;
$$;

-- For the voice agent before answering: can this business take a full call?
create function public.can_answer(p_business uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when b.status in ('paused', 'cancelled') then 'off'
    when b.plan = 'trial' then
      case when now() < b.trial_ends_at and public.minutes_used(b.id) < p.included_minutes then 'full' else 'messages_only' end
    when public.minutes_used(b.id) < p.included_minutes then 'full'
    when ca.balance_cents >= p.extra_rate_cents then 'full'
    else 'messages_only'
  end
  from public.businesses b
  join public.plans p on p.id = b.plan
  left join public.credit_accounts ca on ca.business_id = b.id
  where b.id = p_business;
$$;

-- ---------------------------------------------------------------- billing
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text unique,                     -- e.g. INV-1048
  business_id uuid not null references public.businesses (id) on delete cascade,
  period_start date not null,
  period_end date not null,
  plan text not null references public.plans (id),
  plan_cents integer not null,            -- incl. VAT
  vat_cents integer not null,             -- the 23% VAT inside plan_cents
  minutes_used integer not null default 0,
  included_minutes integer not null default 0,
  credit_minutes integer not null default 0, -- extra minutes already paid from credit
  total_cents integer not null,
  status text not null default 'open' check (status in ('draft', 'open', 'paid', 'overdue', 'void', 'refunded')),
  due_at timestamptz,
  paid_at timestamptz,
  stripe_invoice_id text unique,
  pdf_url text,
  created_at timestamptz not null default now()
);
create index invoices_business_idx on public.invoices (business_id, period_start desc);
create index invoices_plan_idx on public.invoices (plan);

-- ---------------------------------------------------------------- support
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  subject text not null,
  status text not null default 'open' check (status in ('open', 'pending', 'resolved')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index support_tickets_business_idx on public.support_tickets (business_id);
create index support_tickets_created_by_idx on public.support_tickets (created_by);

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  from_staff boolean not null default false,
  body text not null,
  created_at timestamptz not null default now()
);
create index support_messages_ticket_idx on public.support_messages (ticket_id, created_at);
create index support_messages_author_idx on public.support_messages (author_id);

-- Support can only open a customer's calls and recordings with their permission.
create table public.support_access (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  granted boolean not null default false,
  granted_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);
create index support_access_granted_by_idx on public.support_access (granted_by);

-- ---------------------------------------------------------------- row-level security
alter table public.plans enable row level security;
alter table public.trades enable row level security;
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.phone_numbers enable row level security;
alter table public.knowledge_bases enable row level security;
alter table public.calls enable row level security;
alter table public.bookings enable row level security;
alter table public.credit_accounts enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.invoices enable row level security;
alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
alter table public.support_access enable row level security;

-- Public price list and trade list.
create policy "anyone can read plans" on public.plans for select to anon, authenticated using (true);
create policy "anyone can read trades" on public.trades for select to anon, authenticated using (true);

-- Profiles: your own, or staff.
create policy "read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, mobile) on public.profiles to authenticated;

-- Businesses: members read; owners edit name, phone and website only.
create policy "members read business" on public.businesses for select to authenticated
  using ((select public.is_member(id)) or (select public.is_admin()));
create policy "owners update business" on public.businesses for update to authenticated
  using ((select public.is_owner(id))) with check ((select public.is_owner(id)));
revoke insert, update, delete on public.businesses from anon, authenticated;
grant update (name, business_phone, website) on public.businesses to authenticated;

create policy "members read members" on public.business_members for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
revoke insert, update, delete on public.business_members from anon, authenticated;

-- Member-readable tables.
create policy "members read numbers" on public.phone_numbers for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
revoke insert, update, delete on public.phone_numbers from anon, authenticated;
create policy "members read credit" on public.credit_accounts for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
revoke insert, update, delete on public.credit_accounts from anon, authenticated;
create policy "members read credit history" on public.credit_transactions for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
revoke insert, update, delete on public.credit_transactions from anon, authenticated;
create policy "members read invoices" on public.invoices for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
revoke insert, update, delete on public.invoices from anon, authenticated;

-- Calls and recordings: members only. Staff need the customer's permission.
create policy "members read calls" on public.calls for select to authenticated
  using (
    (select public.is_member(business_id))
    or ((select public.is_admin()) and exists (
      select 1 from public.support_access sa
      where sa.business_id = calls.business_id and sa.granted and (sa.expires_at is null or sa.expires_at > now())
    ))
  );
create policy "members mark urgent calls done" on public.calls for update to authenticated
  using ((select public.is_member(business_id))) with check ((select public.is_member(business_id)));
revoke insert, update, delete on public.calls from anon, authenticated;
grant update (urgent_done_at) on public.calls to authenticated;

-- Knowledge base: members read and edit.
create policy "members read knowledge base" on public.knowledge_bases for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
create policy "members edit knowledge base" on public.knowledge_bases for update to authenticated
  using ((select public.is_member(business_id))) with check ((select public.is_member(business_id)));
revoke insert, update, delete on public.knowledge_bases from anon, authenticated;
grant update (data, prices_on, website_url, weekly_website_read, calendar, updated_at) on public.knowledge_bases to authenticated;

-- Bookings: members manage their own calendar.
create policy "members read bookings" on public.bookings for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
create policy "members add bookings" on public.bookings for insert to authenticated
  with check ((select public.is_member(business_id)));
create policy "members change bookings" on public.bookings for update to authenticated
  using ((select public.is_member(business_id))) with check ((select public.is_member(business_id)));
create policy "members delete bookings" on public.bookings for delete to authenticated
  using ((select public.is_member(business_id)));
revoke insert, update, delete on public.bookings from anon;

-- Support.
create policy "members read tickets" on public.support_tickets for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
create policy "members open tickets" on public.support_tickets for insert to authenticated
  with check ((select public.is_member(business_id)) and created_by = (select auth.uid()));
create policy "staff update tickets" on public.support_tickets for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
revoke insert, update, delete on public.support_tickets from anon;
create policy "read ticket messages" on public.support_messages for select to authenticated
  using (exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id and ((select public.is_member(t.business_id)) or (select public.is_admin()))
  ));
create policy "write ticket messages" on public.support_messages for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and ((select public.is_member(t.business_id)) or (select public.is_admin()))
    )
  );
revoke insert, update, delete on public.support_messages from anon;
create policy "members read support access" on public.support_access for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));
create policy "owners set support access" on public.support_access for insert to authenticated
  with check ((select public.is_owner(business_id)) and granted_by = (select auth.uid()));
create policy "owners change support access" on public.support_access for update to authenticated
  using ((select public.is_owner(business_id))) with check ((select public.is_owner(business_id)));
revoke insert, update, delete on public.support_access from anon;
revoke insert, update, delete on public.plans, public.trades from anon, authenticated;

-- Functions: customers may call these; the billing ones are server only.
revoke execute on function public.create_business(text, text, text, text, text) from public, anon;
grant execute on function public.create_business(text, text, text, text, text) to authenticated;
revoke execute on function public.update_credit_settings(uuid, boolean, integer, integer) from public, anon;
grant execute on function public.update_credit_settings(uuid, boolean, integer, integer) to authenticated;
revoke execute on function public.add_credit(uuid, integer, text, text) from public, anon, authenticated;
revoke execute on function public.bill_call(uuid) from public, anon, authenticated;
revoke execute on function public.can_answer(uuid) from public, anon, authenticated;
revoke execute on function public.minutes_used(uuid) from public, anon;
grant execute on function public.minutes_used(uuid) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------- dashboard view
-- One row per business with what the customer dashboard and admin need.
create view public.business_overview
with (security_invoker = true)
as
select
  b.id as business_id,
  b.name,
  b.trade,
  b.plan,
  b.chosen_plan,
  b.status,
  b.trial_ends_at,
  p.price_cents,
  p.included_minutes,
  p.extra_rate_cents,
  public.minutes_used(b.id) as minutes_used,
  greatest(p.included_minutes - public.minutes_used(b.id), 0) as included_minutes_left,
  ca.balance_cents,
  ca.auto_topup,
  ca.topup_pack_cents,
  ca.monthly_limit_cents,
  (select count(*) from public.calls c where c.business_id = b.id and c.urgent and c.urgent_done_at is null) as open_urgent
from public.businesses b
join public.plans p on p.id = b.plan
left join public.credit_accounts ca on ca.business_id = b.id;
revoke all on public.business_overview from anon;

-- ---------------------------------------------------------------- old demo tables
-- The current site still writes sign-ups to the old users, agents, numbers and
-- tickets tables with the public key. Stop anyone reading or changing them;
-- keep inserts working until the site moves to the tables above.
drop policy if exists "open" on public.users;
drop policy if exists "allow all for demo" on public.users;
drop policy if exists "open" on public.agents;
drop policy if exists "open" on public.numbers;
drop policy if exists "open" on public.tickets;
drop policy if exists "open" on public.legacy_calls;
drop policy if exists "open" on public.legacy_bookings;
drop policy if exists "own bookings" on public.legacy_bookings;
drop policy if exists "open" on public.legacy_invoices;
create policy "insert only" on public.users for insert to anon, authenticated with check (true);
create policy "insert only" on public.agents for insert to anon, authenticated with check (true);
create policy "insert only" on public.numbers for insert to anon, authenticated with check (true);
create policy "insert only" on public.tickets for insert to anon, authenticated with check (true);
