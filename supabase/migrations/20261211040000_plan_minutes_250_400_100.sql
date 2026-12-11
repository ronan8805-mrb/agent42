-- Starter 100, Pro 250, Elite 400 answering minutes + 100 reminder (outbound) minutes.
insert into public.plans (id, name, price_cents, trial_hours, extra_rate_cents, included_minutes, outbound_included_minutes, outbound_rate_cents)
values ('pro', 'Pro', 14900, null, 15, 250, 0, 0),
       ('elite', 'Elite', 24900, null, 15, 400, 100, 23)
on conflict (id) do update
  set included_minutes = excluded.included_minutes,
      outbound_included_minutes = excluded.outbound_included_minutes,
      outbound_rate_cents = excluded.outbound_rate_cents;
