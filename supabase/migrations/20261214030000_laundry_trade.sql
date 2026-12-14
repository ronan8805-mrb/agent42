-- ANSR: laundry & dry cleaning trade.
insert into public.trades (id, label, grp) values ('laundry', 'Laundry & dry cleaning', 'Professional & services')
on conflict (id) do update set label = excluded.label, grp = excluded.grp;
