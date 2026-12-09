-- ANSR: massage & spa trade.
insert into public.trades (id, label, grp) values ('massage', 'Massage & spa', 'Beauty & wellness')
on conflict (id) do update set label = excluded.label, grp = excluded.grp;
