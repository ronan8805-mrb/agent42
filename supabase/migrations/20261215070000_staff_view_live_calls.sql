-- ANSR staff can open any business's dashboard (calls and recordings included) to support it and
-- check quality; each time is logged in admin_actions ('view_account'). Calls in progress show a
-- live transcript (calls.live_transcript, cleared when the call ends).
alter table public.calls add column if not exists live_transcript text;

drop policy if exists "members read calls" on public.calls;
create policy "members read calls" on public.calls for select to authenticated
  using ((select public.is_member(business_id)) or (select public.is_admin()));

create or replace function public.admin_view_account(p_business uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.require_admin();
  perform public.log_admin(p_business, 'view_account', '{}'::jsonb);
end;
$$;
revoke execute on function public.admin_view_account(uuid) from public, anon;
grant execute on function public.admin_view_account(uuid) to authenticated;
