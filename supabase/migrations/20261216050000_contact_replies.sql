-- Staff replies to website enquiries (sent by email from master control → Enquiries).
create table if not exists public.contact_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.contact_messages (id) on delete cascade,
  body text not null,
  sent_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists contact_replies_message_idx on public.contact_replies (message_id, created_at);
alter table public.contact_replies enable row level security;
drop policy if exists "staff read contact replies" on public.contact_replies;
create policy "staff read contact replies" on public.contact_replies for select to authenticated using ((select public.is_admin()));
