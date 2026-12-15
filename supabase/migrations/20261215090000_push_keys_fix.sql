-- The API refuses an UPDATE without a WHERE clause, so saving the phone-alert keys failed.
create or replace function public.push_keys_save(p_public text, p_private text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  pub text;
begin
  select vapid_public_key into pub from public.admin_settings limit 1;
  if pub is not null and exists (select 1 from vault.secrets where name = 'ansr_vapid_private') then
    return pub; -- already set: keep the existing pair
  end if;
  delete from vault.secrets where name = 'ansr_vapid_private';
  perform vault.create_secret(p_private, 'ansr_vapid_private', 'Private key for ANSR phone alerts (web push)');
  update public.admin_settings set vapid_public_key = p_public, updated_at = now() where true;
  return p_public;
end;
$$;
revoke execute on function public.push_keys_save(text, text) from public, anon, authenticated;
