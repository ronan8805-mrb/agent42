-- ANSR: "Other business" trade for anyone whose business type isn't listed.
insert into public.trades (id, label, grp) values ('other', 'Other business', 'Other')
on conflict (id) do update set label = excluded.label, grp = excluded.grp;
