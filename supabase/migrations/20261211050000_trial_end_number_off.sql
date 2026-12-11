-- When the free trial ends (24 hours or 60 minutes), the number stops answering until a plan is paid.
-- Unused trial minutes don't carry over: a paid plan counts from its own billing period start.
create or replace function public.can_answer(p_business uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when b.status in ('paused', 'cancelled') then 'off'
    when b.plan = 'trial' then
      case when now() < b.trial_ends_at and public.minutes_used(b.id) < p.included_minutes then 'full' else 'off' end
    when public.minutes_used(b.id) < p.included_minutes then 'full'
    when ca.balance_cents >= p.extra_rate_cents then 'full'
    else 'messages_only'
  end
  from public.businesses b
  join public.plans p on p.id = b.plan
  left join public.credit_accounts ca on ca.business_id = b.id
  where b.id = p_business;
$$;
