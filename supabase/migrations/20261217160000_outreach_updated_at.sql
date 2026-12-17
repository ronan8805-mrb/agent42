alter table public.outreach_emails add column if not exists updated_at timestamptz not null default now();
create or replace function public.outreach_touch() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'outreach_emails_touch') then
    create trigger outreach_emails_touch before update on public.outreach_emails for each row execute function public.outreach_touch();
  end if;
end $$;
