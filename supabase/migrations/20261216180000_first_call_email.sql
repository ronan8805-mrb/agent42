-- When the business's first real call was answered, so the "here's what ANSR did" email goes once.
alter table public.businesses add column if not exists first_call_at timestamptz;

-- Businesses that already have answered calls have had their first one.
update public.businesses b
set first_call_at = c.first_at
from (
  select business_id, min(started_at) as first_at
  from public.calls
  where outcome is distinct from 'missed'
  group by business_id
) c
where c.business_id = b.id and b.first_call_at is null;
