-- Training data and call retention.
--
-- Every finished call with a transcript is copied, anonymised, into
-- training_calls: trade, outcome, language, length, transcript and summary,
-- with names, phone numbers, emails and Eircodes replaced by placeholders and
-- no link back to the business or caller. This is the data for training
-- ANSR's own model later. Businesses can switch it off (share_for_training);
-- ANSR's terms and privacy policy must say it happens.
--
-- Raw recordings and transcripts in calls are personal data: they are cleared
-- after 90 days (staff can change it per business), once a day. Customers
-- don't pick the period.

alter table public.businesses
  add column if not exists share_for_training boolean not null default true,
  add column if not exists recording_retention_days integer not null default 90
    check (recording_retention_days between 30 and 365);

alter table public.calls
  add column if not exists training_saved boolean not null default false;

create table public.training_calls (
  id uuid primary key default gen_random_uuid(),
  trade text not null references public.trades (id),
  outcome text,
  urgent boolean not null default false,
  language text,
  duration_sec integer,
  billed_from text,
  transcript text not null,
  summary text,
  call_month date not null default date_trunc('month', now())::date,  -- coarse date only
  created_at timestamptz not null default now()
);
create index training_calls_trade_outcome_idx on public.training_calls (trade, outcome);
alter table public.training_calls enable row level security;
create policy "staff read training data" on public.training_calls for select to authenticated using ((select public.is_admin()));
revoke insert, update, delete on public.training_calls from anon, authenticated;

-- Replace personal details with placeholders.
create function public.anonymise_text(p_text text, p_names text[])
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  t text := coalesce(p_text, '');
  n text;
begin
  -- emails
  t := regexp_replace(t, '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[EMAIL]', 'g');
  -- Irish Eircodes, e.g. D15 X2Y3, T12 AB34
  t := regexp_replace(t, '\m[AC-FHKNPRTV-Y][0-9]{2}[ ]?[0-9AC-FHKNPRTV-Y]{4}\M', '[EIRCODE]', 'gi');
  -- phone numbers: 7+ digits, allowing spaces, dashes, brackets and a leading +
  t := regexp_replace(t, '\+?\(?[0-9][0-9 ()\-]{5,}[0-9]', '[PHONE]', 'g');
  -- names we know (caller, business, owner)
  foreach n in array coalesce(p_names, '{}') loop
    if length(trim(coalesce(n, ''))) >= 3 then
      t := regexp_replace(t, '\m' || regexp_replace(trim(n), '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '\M', '[NAME]', 'gi');
    end if;
  end loop;
  return t;
end;
$$;

-- Copy a finished call into the training set (once), if the business allows it.
create function public.save_training_copy()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.businesses;
  names text[];
begin
  if new.training_saved or coalesce(trim(new.transcript), '') = '' then
    return new;
  end if;
  select * into b from public.businesses where id = new.business_id;
  if not found or not b.share_for_training then
    return new;
  end if;
  -- full names first, then each word of them (first names, surnames)
  select array_agg(x) into names from (
    select unnest(array[new.caller_name, b.name]) as x
    union all
    select p.full_name from public.profiles p
      join public.business_members m on m.user_id = p.id
      where m.business_id = b.id
  ) full_names where x is not null;
  -- first names and surnames of people only (not the business name, whose
  -- words are often trade words like "Plumbing" that training needs)
  names := coalesce(names, '{}') || coalesce(array(
    select w from unnest(array_remove(names, b.name)) as n, regexp_split_to_table(n, '\s+') as w
    where length(w) >= 3
  ), '{}');
  insert into public.training_calls (trade, outcome, urgent, language, duration_sec, billed_from, transcript, summary, call_month)
  values (
    b.trade, new.outcome, new.urgent, new.language, new.duration_sec, new.billed_from,
    public.anonymise_text(new.transcript, names),
    public.anonymise_text(new.summary, names),
    date_trunc('month', new.started_at)::date
  );
  new.training_saved := true;
  return new;
end;
$$;
create trigger calls_save_training_copy
  before insert or update of transcript, summary, outcome on public.calls
  for each row execute function public.save_training_copy();

-- Clear recordings and raw transcripts past each business's retention period.
create function public.purge_expired_call_data()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  update public.calls c
  set recording_url = null, transcript = null
  from public.businesses b
  where b.id = c.business_id
    and c.started_at < now() - make_interval(days => b.recording_retention_days)
    and (c.recording_url is not null or c.transcript is not null);
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Owners can switch training copies off. The retention period is set by ANSR
-- (90 days for everyone unless staff change it for a business).
create function public.update_privacy_settings(p_business uuid, p_share_for_training boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_owner(p_business) or public.is_admin()) then
    raise exception 'Only the account owner can change this';
  end if;
  update public.businesses set share_for_training = p_share_for_training where id = p_business;
end;
$$;

create function public.admin_set_retention(p_business uuid, p_days integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  update public.businesses set recording_retention_days = p_days where id = p_business;
  perform public.log_admin(p_business, 'set_retention', jsonb_build_object('days', p_days));
end;
$$;

revoke execute on function public.anonymise_text(text, text[]), public.save_training_copy(), public.purge_expired_call_data() from public, anon, authenticated;
revoke execute on function public.update_privacy_settings(uuid, boolean), public.admin_set_retention(uuid, integer) from public, anon;
grant execute on function public.update_privacy_settings(uuid, boolean), public.admin_set_retention(uuid, integer) to authenticated;

-- Run the clean-up every night at 03:15 (needs the pg_cron extension).
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('ansr-purge-call-data', '15 3 * * *', 'select public.purge_expired_call_data()');
exception when others then
  raise notice 'pg_cron not available: run select public.purge_expired_call_data() daily another way (%).', sqlerrm;
end;
$$;
