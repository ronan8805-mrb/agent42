-- The how-it-works video for each trade page (one .mp4 per trade, named <trade id>.mp4).
-- Anyone can watch them (they're on the public website and in outreach emails); only ANSR staff,
-- signed in to master control, can add or replace them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trade-videos', 'trade-videos', true, 52428800, array['video/mp4'])
on conflict (id) do update set public = true, file_size_limit = 52428800, allowed_mime_types = array['video/mp4'];

do $$
begin
  if not exists (select 1 from pg_policy where polname = 'staff add trade videos' and polrelid = 'storage.objects'::regclass) then
    create policy "staff add trade videos" on storage.objects for insert to authenticated
      with check (bucket_id = 'trade-videos' and (select public.is_admin()));
  end if;
  if not exists (select 1 from pg_policy where polname = 'staff replace trade videos' and polrelid = 'storage.objects'::regclass) then
    create policy "staff replace trade videos" on storage.objects for update to authenticated
      using (bucket_id = 'trade-videos' and (select public.is_admin()))
      with check (bucket_id = 'trade-videos' and (select public.is_admin()));
  end if;
  if not exists (select 1 from pg_policy where polname = 'staff see trade videos' and polrelid = 'storage.objects'::regclass) then
    create policy "staff see trade videos" on storage.objects for select to authenticated
      using (bucket_id = 'trade-videos' and (select public.is_admin()));
  end if;
end $$;
