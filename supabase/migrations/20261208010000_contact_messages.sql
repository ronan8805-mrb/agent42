-- ANSR: messages from the website contact form, read in master control.

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  company text,
  plan text,
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);
alter table public.contact_messages enable row level security;

drop policy if exists "staff read contact messages" on public.contact_messages;
create policy "staff read contact messages" on public.contact_messages
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "staff update contact messages" on public.contact_messages;
create policy "staff update contact messages" on public.contact_messages
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke insert, delete on public.contact_messages from anon, authenticated;

-- Anyone can send one, through this function only (checked and rate-limited).
create or replace function public.submit_contact_message(
  p_name text, p_email text, p_company text, p_plan text, p_message text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if length(trim(coalesce(p_name, ''))) = 0 or length(trim(coalesce(p_message, ''))) = 0 then
    raise exception 'Add your name and a message';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'That email address does not look right';
  end if;
  if (select count(*) from public.contact_messages
      where email = v_email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many messages. Please try again later';
  end if;
  insert into public.contact_messages (name, email, company, plan, message)
  values (left(trim(p_name), 120), v_email, left(trim(coalesce(p_company, '')), 160),
          left(trim(coalesce(p_plan, '')), 40), left(trim(p_message), 5000));
end;
$$;
revoke execute on function public.submit_contact_message(text, text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text) to anon, authenticated;
