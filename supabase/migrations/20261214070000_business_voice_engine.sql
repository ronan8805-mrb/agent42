-- Which engine speaks on a business's calls: 'cartesia' (Irish Siobhan / Cillian voices) or grok/null (Grok's own voice).
-- Set by ANSR admin only (owners have no update grant on this column).
alter table public.businesses add column if not exists voice_engine text check (voice_engine in ('grok', 'cartesia'));
comment on column public.businesses.voice_engine is 'Which engine speaks on calls: cartesia (Irish Siobhan/Cillian voices) or grok/null (Grok''s own voice). Set by ANSR admin only.';
