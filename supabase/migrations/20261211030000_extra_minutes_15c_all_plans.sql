-- Extra (inbound) minutes are 15c incl. VAT on every plan. Plans differ by included minutes and features.
insert into public.plans (id, name, price_cents, trial_hours, extra_rate_cents, included_minutes)
values ('starter', 'Starter', 9900, null, 15, 100),
       ('pro', 'Pro', 14900, null, 15, 300),
       ('elite', 'Elite', 24900, null, 15, 300)
on conflict (id) do update set extra_rate_cents = excluded.extra_rate_cents;
