-- "Seen" on support messages, unread replies for businesses, and who's online for staff.

-- When each side last opened the conversation, and when each side last wrote.
alter table public.support_tickets
  add column if not exists customer_seen_at timestamptz,
  add column if not exists staff_seen_at timestamptz,
  add column if not exists last_staff_at timestamptz,
  add column if not exists last_customer_at timestamptz;

update public.support_tickets t set
  last_staff_at = (select max(created_at) from public.support_messages m where m.ticket_id = t.id and m.from_staff),
  last_customer_at = (select max(created_at) from public.support_messages m where m.ticket_id = t.id and not m.from_staff)
where last_staff_at is null and last_customer_at is null;

create or replace function public.support_message_touch()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  update public.support_tickets
  set updated_at = now(),
      last_message = left(new.body, 160),
      last_from_staff = new.from_staff,
      status = case when new.from_staff then 'pending' else 'open' end,
      last_staff_at = case when new.from_staff then new.created_at else last_staff_at end,
      last_customer_at = case when new.from_staff then last_customer_at else new.created_at end,
      -- Writing in a conversation means you've read it.
      staff_seen_at = case when new.from_staff then new.created_at else staff_seen_at end,
      customer_seen_at = case when new.from_staff then customer_seen_at else new.created_at end
  where id = new.ticket_id;
  return new;
end;
$$;

-- Opening a conversation marks it seen: by staff if you're ANSR staff, else by the business.
create or replace function public.mark_support_seen(p_ticket uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_business uuid;
begin
  select business_id into v_business from public.support_tickets where id = p_ticket;
  if v_business is null then return; end if;
  if public.is_admin() then
    update public.support_tickets set staff_seen_at = now() where id = p_ticket;
  elsif public.is_member(v_business) then
    update public.support_tickets set customer_seen_at = now() where id = p_ticket;
  end if;
end;
$$;
revoke all on function public.mark_support_seen(uuid) from public, anon;
grant execute on function public.mark_support_seen(uuid) to authenticated;

-- Who's online: the dashboard says "I'm here" every minute while it's open.
alter table public.profiles
  add column if not exists last_seen_at timestamptz,
  add column if not exists last_seen_page text;

create or replace function public.touch_presence(p_page text default null)
returns void
language sql
security definer
set search_path to ''
as $$
  update public.profiles
  set last_seen_at = now(), last_seen_page = left(coalesce(p_page, last_seen_page), 80)
  where id = (select auth.uid());
$$;
revoke all on function public.touch_presence(text) from public, anon;
grant execute on function public.touch_presence(text) to authenticated;
