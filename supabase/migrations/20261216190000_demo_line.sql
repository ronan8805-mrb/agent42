-- ANSR's own "ring our AI now" line: a business that is ANSR itself. Its AI explains ANSR,
-- shows callers how it would answer for their trade, and books a callback from a human.
-- internal = ANSR's own lines: never billed, left out of the admin's customer lists and totals.
-- Only staff (the database) can set it; customers can't.
alter table public.businesses add column if not exists internal boolean not null default false;

-- The demo line's "trade". Sign-up never offers it, and only an internal line may use it.
insert into public.trades (id, label, grp) values ('ansr', 'ANSR demo line', 'ANSR') on conflict (id) do nothing;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'businesses_ansr_is_internal') then
    alter table public.businesses add constraint businesses_ansr_is_internal check (trade <> 'ansr' or internal);
  end if;
end $$;

do $$
declare
  demo uuid;
begin
  select id into demo from public.businesses where trade = 'ansr' and internal limit 1;
  if demo is null then
    insert into public.businesses (name, trade, plan, chosen_plan, status, trial_ends_at, internal, share_for_training, recording_retention_days, first_call_at)
    values ('ANSR', 'ansr', 'elite', 'elite', 'live', null, true, false, 30, now())
    returning id into demo;
    -- Not a customer sign-up: don't alert staff about it.
    update public.admin_notifications set sent_at = now(), error = 'internal demo line' where business_id = demo and kind in ('signup', 'trial_started');
  end if;
end $$;
