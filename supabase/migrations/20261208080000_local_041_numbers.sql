-- ComReg withdrew 076 numbers on 1 January 2022, so ANSR uses Irish local numbers instead.
-- New numbers are 041 Drogheda numbers, registered to FUTURECHAT LIMITED's Drogheda address
-- (Twilio needs the address to be in the number's area). Later each business can move to a
-- number in its own area once its own registration is approved.

alter table public.admin_settings alter column default_area_code set default '041';
update public.admin_settings set default_area_code = '041' where default_area_code = '076';
update public.number_requests set area_code = null where area_code = '076' and status = 'pending';
update public.businesses set requested_area_code = null where requested_area_code = '076';

-- Attach by hand: any Irish landline or mobile number, not just 076.
create or replace function public.admin_attach_number(p_business uuid, p_e164 text, p_twilio_sid text, p_area_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  nid uuid;
  clean text := regexp_replace(coalesce(p_e164, ''), '[^0-9+]', '', 'g');
begin
  perform public.require_admin();
  if clean ~ '^0[1-9][0-9]{7,8}$' then
    clean := '+353' || substr(clean, 2);
  elsif clean ~ '^353[1-9][0-9]{7,8}$' then
    clean := '+' || clean;
  end if;
  if clean !~ '^\+353[1-9][0-9]{7,8}$' then
    raise exception 'Enter an Irish number, like 041 123 4567 or +353411234567';
  end if;
  insert into public.phone_numbers (business_id, e164, twilio_sid, area_code)
  values (p_business, clean, nullif(trim(p_twilio_sid), ''), nullif(trim(p_area_code), ''))
  returning id into nid;
  update public.number_requests set status = 'assigned', error = null, updated_at = now() where business_id = p_business;
  update public.businesses set status = 'live' where id = p_business and status = 'setting_up';
  perform public.log_admin(p_business, 'attach_number', jsonb_build_object('e164', clean, 'twilio_sid', p_twilio_sid));
  return nid;
end;
$$;
