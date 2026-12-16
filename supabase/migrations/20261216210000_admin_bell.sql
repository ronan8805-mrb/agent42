-- Master control's bell: each staff alert keeps the words of its phone alert, so staff see the
-- same notifications inside the app (new trials, payments, setup calls, demo-line calls…).
alter table public.admin_notifications add column if not exists title text;
alter table public.admin_notifications add column if not exists body text;
alter table public.admin_notifications add column if not exists url text;

-- Earlier alerts: a short title from the kind, so the bell isn't empty on day one.
update public.admin_notifications a
set title = case a.kind
    when 'trial_started' then '🆕 New trial: ' || coalesce(b.name, 'a business')
    when 'signup' then '🆕 New sign-up: ' || coalesce(b.name, 'a business')
    when 'plan_paid' then '💶 ' || coalesce(b.name, 'A business') || ' paid for a plan'
    when 'plan_changed' then '🔁 ' || coalesce(b.name, 'A business') || ' changed plan'
    when 'cancelled' then '❌ ' || coalesce(b.name, 'A business') || ' cancelled'
    when 'number_ready' then '📞 Number ready: ' || coalesce(b.name, 'a business')
    when 'trial_ending' then '⏳ Trial ending: ' || coalesce(b.name, 'a business')
    when 'trial_expired' then '⌛ Trial ended unpaid: ' || coalesce(b.name, 'a business')
    when 'support_opened' then '🎫 Support: ' || coalesce(b.name, 'a business')
    when 'enquiry' then '✉️ New enquiry: ' || coalesce(a.details ->> 'name', 'website')
  end,
  url = '/admin'
from public.businesses b
where a.title is null and a.sent_at is not null and (a.business_id = b.id or a.business_id is null)
  and a.kind in ('trial_started', 'signup', 'plan_paid', 'plan_changed', 'cancelled', 'number_ready', 'trial_ending', 'trial_expired', 'support_opened', 'enquiry')
  and coalesce(a.error, '') <> 'internal demo line';
