-- Profile photos: a private bucket, where everyone has a folder of their own, named after their id.
-- The browser makes a photo 320 px before it is sent, so anything larger did not come from the site.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 200000, array['image/jpeg']);

create policy own_photo on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
