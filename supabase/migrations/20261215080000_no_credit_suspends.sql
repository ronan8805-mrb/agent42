-- Included minutes used up and no credit left: ANSR is suspended (doesn't answer or take
-- messages) until the business tops up. Previously it took messages only.
create or replace function public.can_answer(p_business uuid)
returns text
language sql
stable security definer
set search_path to ''
as $function$
  select case
    when b.status in ('paused', 'cancelled') then 'off'
    when b.plan = 'trial' then
      case when now() < b.trial_ends_at and public.minutes_used(b.id) < p.included_minutes then 'full' else 'off' end
    when public.minutes_used(b.id) < p.included_minutes then 'full'
    when ca.balance_cents >= p.extra_rate_cents then 'full'
    else 'off'
  end
  from public.businesses b
  join public.plans p on p.id = b.plan
  left join public.credit_accounts ca on ca.business_id = b.id
  where b.id = p_business;
$function$;
