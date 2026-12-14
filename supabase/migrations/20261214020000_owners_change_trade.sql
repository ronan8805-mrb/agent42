-- Owners can switch their trade in Settings (the trades foreign key keeps it to real trades;
-- the "owners update business" policy keeps it to their own business).
grant update (trade) on public.businesses to authenticated;
