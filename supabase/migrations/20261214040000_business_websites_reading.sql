-- Website reads run in the background: 'reading' while the voice server works on it.
alter table public.business_websites drop constraint business_websites_status_check;
alter table public.business_websites add constraint business_websites_status_check check (status in ('ok', 'failed', 'reading'));
