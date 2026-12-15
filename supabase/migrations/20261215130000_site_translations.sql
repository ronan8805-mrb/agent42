-- Translations of the public website's text, one row per language and English string.
-- Filled by the voice server (service role) from https://ansrmycall.com/i18n/source.json;
-- anyone can read them, because they're the same words everyone sees on the site.
create table if not exists public.site_translations (
  lang text not null,
  src text not null,
  src_hash text generated always as (md5(src)) stored,
  out text not null,
  created_at timestamptz not null default now(),
  primary key (lang, src_hash)
);
alter table public.site_translations enable row level security;
drop policy if exists "anyone reads site translations" on public.site_translations;
create policy "anyone reads site translations" on public.site_translations for select to anon, authenticated using (true);
