-- What ANSR read from each business's website. Written only by the voice server (service role).
-- `facts` is the backup fact sheet the phone agent uses when the knowledge base doesn't cover a question.
create table public.business_websites (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  url text not null,
  weekly boolean not null default true,
  status text not null default 'ok' check (status in ('ok', 'failed')),
  error text,
  facts text not null default '',
  extracted jsonb not null default '{}'::jsonb,
  pages jsonb not null default '[]'::jsonb,
  pages_read int not null default 0,
  pdfs_read int not null default 0,
  read_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.business_websites enable row level security;

create policy "members read their website summary" on public.business_websites
  for select to authenticated
  using (public.is_member(business_id) or public.is_admin());

revoke insert, update, delete on public.business_websites from anon, authenticated;
