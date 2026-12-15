-- Outage alerts (audit #9): every minute, ping the voice server's /health. Two misses in a row
-- buzz every staff phone (through ansr-fallback on Supabase, which works while Railway is down);
-- a second buzz says when it's back. Callers meanwhile get the backup line (#12).
create table if not exists public.ops_state (
  id int primary key default 1 check (id = 1),
  health_req bigint,
  fails int not null default 0,
  down_alerted_at timestamptz,
  last_ok_at timestamptz
);
alter table public.ops_state enable row level security; -- staff and jobs only (no policies: service role / definer functions)
insert into public.ops_state (id) values (1) on conflict do nothing;

create or replace function public.check_voice_health()
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  st public.ops_state;
  ok boolean := null;
  fallback text := 'https://cmqkbhmlwpewdnvaatqz.supabase.co/functions/v1/ansr-fallback';
  hdr jsonb;
begin
  select * into st from public.ops_state where id = 1 for update;
  if st.health_req is not null then
    select (r.status_code = 200) into ok from net._http_response r where r.id = st.health_req;
    ok := coalesce(ok, false); -- no answer at all counts as a miss
  end if;
  hdr := jsonb_build_object('Content-Type', 'application/json',
    'x-ansr-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'ansr_cron_token'));
  if ok then
    if st.down_alerted_at is not null then
      perform net.http_post(url := fallback || '?step=up', headers := hdr, body := '{}'::jsonb);
    end if;
    update public.ops_state set fails = 0, down_alerted_at = null, last_ok_at = now() where id = 1;
  elsif ok is not null then
    update public.ops_state set fails = fails + 1 where id = 1;
    if st.fails + 1 >= 2 and st.down_alerted_at is null then
      perform net.http_post(url := fallback || '?step=down', headers := hdr, body := '{}'::jsonb);
      update public.ops_state set down_alerted_at = now() where id = 1;
    end if;
  end if;
  update public.ops_state
  set health_req = net.http_get(url := 'https://agent42-production.up.railway.app/health', timeout_milliseconds := 10000)
  where id = 1;
end;
$$;
revoke all on function public.check_voice_health() from public, anon, authenticated;

select cron.unschedule('ansr-voice-health') where exists (select 1 from cron.job where jobname = 'ansr-voice-health');
select cron.schedule('ansr-voice-health', '* * * * *', 'select public.check_voice_health()');
