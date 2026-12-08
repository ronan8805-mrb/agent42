-- ANSR: CVRT test centre trade (commercial vehicle roadworthiness testing).
insert into public.trades (id, label, grp) values ('cvrt', 'CVRT test centre', 'Motor & trades')
on conflict (id) do update set label = excluded.label, grp = excluded.grp;
