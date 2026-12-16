-- Free 10-minute setup calls: someone asks a real person from ANSR to ring them (from the website,
-- their dashboard or the demo line). Staff see them in master control → Setup calls, accept with a
-- time (emailed to the person), mark them done, and link them to the trial that follows.
create table if not exists public.setup_calls (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  phone text not null,
  email text,
  business_name text,
  trade text,
  preferred text,                 -- the window they picked, e.g. "Tomorrow, 10am to 11am"
  source text not null default 'website' check (source in ('website', 'dashboard', 'demo line')),
  status text not null default 'new' check (status in ('new', 'accepted', 'done', 'no_answer', 'cancelled')),
  seen_at timestamptz,            -- first opened by staff
  scheduled_for timestamptz,      -- the time staff agreed to ring
  reply text,                     -- what staff emailed them
  accepted_at timestamptz,
  done_at timestamptz,
  staff_note text,
  business_id uuid references public.businesses(id) on delete set null  -- the trial/account it led to
);
create index if not exists setup_calls_created_idx on public.setup_calls (created_at desc);
create index if not exists setup_calls_open_idx on public.setup_calls (status) where status in ('new', 'accepted');

alter table public.setup_calls enable row level security;
do $$
begin
  if not exists (select 1 from pg_policy where polname = 'staff manage setup calls' and polrelid = 'public.setup_calls'::regclass) then
    create policy "staff manage setup calls" on public.setup_calls for all to authenticated
      using ((select public.is_admin())) with check ((select public.is_admin()));
  end if;
end $$;

-- Irish numbers as +353…; anything else kept as typed (digits and a leading +).
create or replace function public.tidy_phone(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when d like '+%' then d
    when d like '00%' then '+' || substr(d, 3)
    when d like '353%' then '+' || d
    when d like '0%' then '+353' || substr(d, 2)
    else d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9+]', '', 'g') as d) x;
$$;

-- The website and dashboard form. Anyone can ask; a few requests an hour per number or email.
create or replace function public.request_setup_call(p_name text, p_phone text, p_email text, p_business text, p_preferred text, p_source text default 'website')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text := public.tidy_phone(p_phone);
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_source text := case when p_source = 'dashboard' then 'dashboard' else 'website' end;
  v_biz uuid;
  v_trade text;
  v_id uuid;
begin
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Add your name'; end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) < 7 then raise exception 'Enter the number we should ring'; end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'That email address does not look right'; end if;
  if (select count(*) from public.setup_calls
      where (phone = v_phone or email = v_email) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'You''ve already booked a call. We''ll ring you soon';
  end if;
  -- From the dashboard: link it to their own business straight away.
  if v_source = 'dashboard' and auth.uid() is not null then
    select m.business_id, b.trade into v_biz, v_trade
    from public.business_members m join public.businesses b on b.id = m.business_id
    where m.user_id = auth.uid() order by m.role = 'owner' desc limit 1;
  end if;
  insert into public.setup_calls (name, phone, email, business_name, trade, preferred, source, business_id)
  values (left(trim(p_name), 120), left(v_phone, 30), left(v_email, 200), nullif(left(trim(coalesce(p_business, '')), 160), ''),
          v_trade, left(coalesce(nullif(trim(p_preferred), ''), 'As soon as possible'), 80), v_source, v_biz)
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.request_setup_call(text, text, text, text, text, text) from public;
grant execute on function public.request_setup_call(text, text, text, text, text, text) to anon, authenticated;

-- Every new request: a phone alert and email to ANSR staff.
create or replace function public.alert_setup_call()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.admin_notifications (kind, business_id, details)
  values ('setup_call', new.business_id, jsonb_build_object(
    'id', new.id, 'name', new.name, 'phone', new.phone, 'email', new.email, 'when', new.preferred,
    'source', case new.source when 'website' then 'Website' when 'dashboard' then 'Dashboard (on a trial)' else 'Demo line' end,
    'Business', new.business_name, 'Trade', new.trade));
  return new;
end;
$$;
revoke execute on function public.alert_setup_call() from public, anon, authenticated;
do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'setup_calls_alert') then
    create trigger setup_calls_alert after insert on public.setup_calls for each row execute function public.alert_setup_call();
  end if;
end $$;
