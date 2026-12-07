-- ANSR: support tickets between businesses and the ANSR team, kept in step
-- on both dashboards.

alter table public.support_tickets
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists last_message text,
  add column if not exists last_from_staff boolean not null default false;
create index if not exists support_tickets_updated_idx on public.support_tickets (updated_at desc);

-- Who wrote a message is decided by the database, never by the browser:
-- staff (admins) get from_staff = true, everyone else false.
create or replace function public.support_message_stamp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    new.author_id := auth.uid();
    new.from_staff := coalesce(public.is_admin(), false);
  end if;
  new.body := left(trim(new.body), 5000);
  if new.body = '' then
    raise exception 'Message is empty';
  end if;
  return new;
end;
$$;
drop trigger if exists support_message_stamp on public.support_messages;
create trigger support_message_stamp before insert on public.support_messages
  for each row execute function public.support_message_stamp();

-- A new message moves the ticket on: staff reply → waiting for the customer
-- ('pending'); customer message → waiting for ANSR ('open'), reopening a solved one.
create or replace function public.support_message_touch()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.support_tickets
  set updated_at = now(),
      last_message = left(new.body, 160),
      last_from_staff = new.from_staff,
      status = case when new.from_staff then 'pending' else 'open' end
  where id = new.ticket_id;
  return new;
end;
$$;
drop trigger if exists support_message_touch on public.support_messages;
create trigger support_message_touch after insert on public.support_messages
  for each row execute function public.support_message_touch();

-- Open a ticket with its first message in one go.
create or replace function public.open_support_ticket(p_business uuid, p_subject text, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not (public.is_member(p_business) or public.is_admin()) then
    raise exception 'Not allowed';
  end if;
  if coalesce(trim(p_subject), '') = '' or coalesce(trim(p_body), '') = '' then
    raise exception 'Add a subject and a message';
  end if;
  insert into public.support_tickets (business_id, subject, created_by)
  values (p_business, left(trim(p_subject), 140), auth.uid())
  returning id into v_id;
  insert into public.support_messages (ticket_id, author_id, body)
  values (v_id, auth.uid(), p_body);
  return v_id;
end;
$$;

-- Customers can mark their own ticket solved (or reopen it); staff can set any status.
create or replace function public.set_support_ticket_status(p_ticket uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business uuid;
begin
  if p_status not in ('open', 'pending', 'resolved') then
    raise exception 'Unknown status';
  end if;
  select business_id into v_business from public.support_tickets where id = p_ticket;
  if v_business is null then
    raise exception 'No such ticket';
  end if;
  if not (public.is_admin() or (public.is_member(v_business) and p_status in ('open', 'resolved'))) then
    raise exception 'Not allowed';
  end if;
  update public.support_tickets set status = p_status, updated_at = now() where id = p_ticket;
end;
$$;

revoke execute on function public.open_support_ticket(uuid, text, text) from public, anon;
revoke execute on function public.set_support_ticket_status(uuid, text) from public, anon;
grant execute on function public.open_support_ticket(uuid, text, text) to authenticated;
grant execute on function public.set_support_ticket_status(uuid, text) to authenticated;

-- Live updates on both dashboards.
do $$
begin
  begin
    alter publication supabase_realtime add table public.support_tickets;
  exception when duplicate_object then null; when undefined_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.support_messages;
  exception when duplicate_object then null; when undefined_object then null;
  end;
end;
$$;
