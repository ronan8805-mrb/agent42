-- Irish Local number registration (FUTURECHAT LIMITED, Drogheda). Not secrets: Twilio IDs.
alter table public.admin_settings
  add column if not exists twilio_bundle_sid text
    check (twilio_bundle_sid is null or twilio_bundle_sid ~ '^BU[0-9a-f]{32}$'),
  add column if not exists twilio_address_sid text
    check (twilio_address_sid is null or twilio_address_sid ~ '^AD[0-9a-f]{32}$');

-- Values default to FUTURECHAT's registration in the twilio-numbers function; set these to override.
