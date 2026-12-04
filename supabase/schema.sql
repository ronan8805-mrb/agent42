-- Run once in Supabase → SQL Editor
-- Safe to re-run

create table if not exists public.users (
  id text primary key,
  name text,
  email text unique,
  password text,
  company text,
  role text default 'customer',
  plan text default 'trial',
  trial_ends_at timestamptz,
  country text,
  industry text,
  created_at timestamptz default now()
);

create table if not exists public.agents (
  id text primary key,
  client_id text references public.users(id) on delete cascade,
  name text,
  voice text,
  accent text,
  status text,
  greeting text,
  knowledge_summary text,
  hours text,
  language text
);

create table if not exists public.numbers (
  id text primary key,
  client_id text references public.users(id) on delete cascade,
  e164 text,
  label text,
  country text
);

create table if not exists public.calls (
  id text primary key,
  client_id text references public.users(id) on delete cascade,
  from_number text,
  to_number text,
  started_at timestamptz,
  duration_sec int,
  outcome text,
  transcript text,
  recording_url text,
  sentiment text,
  caller_name text,
  summary text
);

create table if not exists public.bookings (
  id text primary key,
  client_id text references public.users(id) on delete cascade,
  customer_name text,
  phone text,
  service text,
  starts_at timestamptz,
  status text
);

create table if not exists public.invoices (
  id text primary key,
  client_id text references public.users(id) on delete cascade,
  amount int,
  status text,
  period text,
  created_at timestamptz default now()
);

create table if not exists public.tickets (
  id text primary key,
  client_id text references public.users(id) on delete cascade,
  subject text,
  body text,
  status text,
  created_at timestamptz default now()
);

alter table public.users enable row level security;
alter table public.agents enable row level security;
alter table public.numbers enable row level security;
alter table public.calls enable row level security;
alter table public.bookings enable row level security;
alter table public.invoices enable row level security;
alter table public.tickets enable row level security;

do $$
declare t text;
begin
  foreach t in array array['users','agents','numbers','calls','bookings','invoices','tickets']
  loop
    execute format('drop policy if exists "open" on public.%I', t);
    execute format('create policy "open" on public.%I for all using (true) with check (true)', t);
  end loop;
end $$;
