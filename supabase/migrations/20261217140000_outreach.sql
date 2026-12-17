-- Cold outreach sent from ANSR's Gmail by the voice server (voice/src/outreach.ts).
-- outreach_emails: one row per prospect email (queued -> drafting -> drafted -> sending -> sent / sent_by_hand / skipped).
-- outreach_days: each sending day's random send times and how many have gone.
create table if not exists public.outreach_emails (
  id bigserial primary key,
  campaign text not null,
  seq int not null,
  biz_ref text,
  practice text,
  to_email text not null,
  subject text not null,
  body text not null,
  status text not null default 'queued'
    check (status in ('queued','drafting','drafted','sending','sent','sent_by_hand','skipped','failed')),
  drafted_at timestamptz,
  sent_at timestamptz,
  sent_by text,
  created_at timestamptz not null default now(),
  unique (campaign, to_email)
);
create index if not exists outreach_emails_status_seq on public.outreach_emails (status, seq);

create table if not exists public.outreach_days (
  day date primary key,
  slots timestamptz[] not null,
  next_index int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.outreach_emails enable row level security;
alter table public.outreach_days enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'outreach_emails' and policyname = 'staff read outreach') then
    create policy "staff read outreach" on public.outreach_emails for select using (public.is_admin());
  end if;
  if not exists (select 1 from pg_policies where tablename = 'outreach_days' and policyname = 'staff read outreach days') then
    create policy "staff read outreach days" on public.outreach_days for select using (public.is_admin());
  end if;
end $$;
