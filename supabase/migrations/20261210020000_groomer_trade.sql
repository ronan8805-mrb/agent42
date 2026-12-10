-- ANSR: dog groomer trade.
insert into public.trades (id, label, grp) values ('groomer', 'Dog groomer', 'Pets')
on conflict (id) do update set label = excluded.label, grp = excluded.grp;
