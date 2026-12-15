-- Every minute: give waiting accounts a number (twilio-numbers, process_pending), when
-- auto_assign_numbers is on and something is waiting. Daily: release idle numbers to the pool.
-- The anon key below is public (it's in the website); the x-ansr-cron token comes from Vault.
select cron.schedule('ansr-assign-numbers', '* * * * *', $job$
  select net.http_post(
    url := 'https://cmqkbhmlwpewdnvaatqz.supabase.co/functions/v1/twilio-numbers',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNtcWtiaG1sd3Bld2RudmFhdHF6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MTE3MDcsImV4cCI6MjExMTk4NzcwN30.6MKuQ2CIbWjfJRhUVfReHryvTLZWostU19DnXBT7Wvk',
      'x-ansr-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'ansr_cron_token')),
    body := '{"action":"process_pending"}'::jsonb,
    timeout_milliseconds := 60000)
  where (select auto_assign_numbers from public.admin_settings limit 1)
    and exists (select 1 from public.number_requests
                where status = 'pending'
                   or (status = 'failed' and attempts < 5 and updated_at < now() - interval '5 minutes')
                   or (status = 'working' and updated_at < now() - interval '10 minutes'));
$job$);
select cron.schedule('ansr-release-numbers', '30 3 * * *', 'select public.release_idle_numbers()');
update public.admin_settings set auto_assign_numbers = true, updated_at = now();
