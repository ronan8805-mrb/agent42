-- Every business speaks with the Irish Cartesia voices (Siobhan / Cillian), new ones too.
-- Set voice_engine = 'grok' on a business to go back to Grok's own voice.
alter table public.businesses alter column voice_engine set default 'cartesia';
update public.businesses set voice_engine = 'cartesia' where voice_engine is distinct from 'cartesia';
