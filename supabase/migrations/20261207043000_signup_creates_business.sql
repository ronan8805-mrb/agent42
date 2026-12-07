-- Sign-up creates the whole account in one step, even before the email is
-- confirmed: the profile, the business on a free trial, its owner, its prepaid
-- credit account and its trade knowledge base. The website passes the details
-- as sign-up metadata (business_name, trade, chosen_plan, business_phone,
-- website, area_code).

alter table public.businesses add column if not exists requested_area_code text;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  bname text := nullif(trim(m ->> 'business_name'), '');
  btrade text := m ->> 'trade';
  bplan text := case when m ->> 'chosen_plan' = 'starter' then 'starter' else 'pro' end;
  bid uuid;
begin
  insert into public.profiles (id, full_name, email, mobile)
  values (new.id, nullif(trim(m ->> 'full_name'), ''), new.email, nullif(trim(m ->> 'mobile'), ''));

  if bname is not null and exists (select 1 from public.trades where id = btrade) then
    insert into public.businesses (name, trade, chosen_plan, business_phone, website, requested_area_code, created_by)
    values (
      bname,
      btrade,
      bplan,
      nullif(trim(m ->> 'business_phone'), ''),
      nullif(trim(m ->> 'website'), ''),
      nullif(trim(m ->> 'area_code'), ''),
      new.id
    )
    returning id into bid;
    insert into public.business_members (business_id, user_id, role) values (bid, new.id, 'owner');
    insert into public.credit_accounts (business_id) values (bid);
    insert into public.knowledge_bases (business_id, trade, website_url)
    values (bid, btrade, nullif(trim(m ->> 'website'), ''));
  end if;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- The helper checks only ever answer about the signed-in caller.
revoke execute on function public.is_admin(), public.is_member(uuid), public.is_owner(uuid) from public, anon;
grant execute on function public.is_admin(), public.is_member(uuid), public.is_owner(uuid) to authenticated;
