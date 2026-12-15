-- Training copies (audit #7): stronger anonymising, no health businesses, kept 24 months.
--  * names: also every name the call recorded (customer_name etc. in details, bookings
--    made on the call), not just the caller's and the business people's;
--  * street addresses and anything given as an address are replaced with [ADDRESS];
--  * card-like numbers were already caught as [PHONE] (7+ digits);
--  * health and care trades are never copied (and existing copies are removed);
--  * copies older than 24 months are deleted daily.

create or replace function public.anonymise_text(p_text text, p_names text[])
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
  -- street addresses: "12 Main Street", "Apartment 4, 7 Oak Park", "the Old Mill, Church Road"
  t := regexp_replace(t,
    '\m(apartment|apt|flat|unit|no\.?)?\s*[0-9]{1,4}[a-z]?,?\s+([A-Za-z''’.-]+\s+){0,3}(road|rd|street|st|avenue|ave|lane|ln|drive|dr|park|close|court|ct|crescent|terrace|grove|way|view|heights|green|square|sq|place|pl|row|walk|lawn|lawns|gardens|meadows|manor|hill|rise|wood|woods|estate|cottages|quay)\M',
    '[ADDRESS]', 'gi');
  t := regexp_replace(t,
    '\m([A-Z][A-Za-z''’-]+\s+){1,3}(Road|Street|Avenue|Lane|Drive|Park|Close|Court|Crescent|Terrace|Grove|Way|Heights|Green|Square|Place|Row|Walk|Lawns?|Gardens|Meadows|Manor|Hill|Rise|Woods?|Estate|Cottages|Quay)\M',
    '[ADDRESS]', 'g');
  -- phone and card numbers: 7+ digits, allowing spaces, dashes, brackets and a leading +
  t := regexp_replace(t, '\+?\(?[0-9][0-9 ()\-]{5,}[0-9]', '[PHONE]', 'g');
  -- names and address pieces we know (caller, customers, business people, given addresses)
  foreach n in array coalesce(p_names, '{}') loop
    if length(trim(coalesce(n, ''))) >= 3 then
      t := regexp_replace(t, '\m' || regexp_replace(trim(n), '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '\M', '[NAME]', 'gi');
    end if;
  end loop;
  return t;
end;
$$;

-- Health and care trades never go into the training set.
create or replace function public.is_health_trade(p_trade text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_trade, '') in ('dental', 'gp', 'physio', 'optician', 'chiro', 'podiatry', 'counsel', 'aesthetics',
    'pharmacy', 'homecare', 'nursing', 'hearing', 'therapy', 'clinic');
$$;

create or replace function public.save_training_copy()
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
  if not found or not b.share_for_training or public.is_health_trade(b.trade) then
    return new;
  end if;
  -- Every name we know for this call: the caller, names and addresses recorded in the call's
  -- details (customer_name, address...), customers booked on it, and the business's people.
  select array_agg(x) into names from (
    select unnest(array[new.caller_name, b.name]) as x
    union all
    select v.value from jsonb_each_text(coalesce(new.details, '{}'::jsonb)) v
      where v.key ~* '(name|address|street|town|area)' and length(v.value) between 3 and 200
    union all
    select bk.customer_name from public.bookings bk where bk.call_id = new.id
    union all
    select p.full_name from public.profiles p
      join public.business_members m on m.user_id = p.id
      where m.business_id = b.id
  ) full_names where x is not null;
  -- then each word of them (first names, surnames, road names), except the business name's
  -- words, which are often trade words like "Plumbing" that training needs
  names := coalesce(names, '{}') || coalesce(array(
    select w from unnest(array_remove(names, b.name)) as n, regexp_split_to_table(n, '[\s,]+') as w
    where length(w) >= 3 and w !~* '^(the|and|road|street|avenue|lane|drive|park|close|court|county|co\.?)$'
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

-- Remove copies from health trades already saved.
delete from public.training_calls where public.is_health_trade(trade);

-- Keep training copies 24 months.
create or replace function public.purge_old_training()
returns integer
language sql
security definer
set search_path = ''
as $$
  with d as (delete from public.training_calls where call_month < (now() - interval '24 months')::date returning 1)
  select count(*)::int from d;
$$;
revoke all on function public.purge_old_training() from public, anon, authenticated;
select cron.unschedule('ansr-purge-training') where exists (select 1 from cron.job where jobname = 'ansr-purge-training');
select cron.schedule('ansr-purge-training', '45 3 * * *', 'select public.purge_old_training()');
