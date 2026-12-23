-- Club logos: public to read, writable only by that club's directors.
-- Store files as <club_id>/<filename>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 1048576, array['image/png', 'image/jpeg', 'image/webp']);

create policy "directors read own logos" on storage.objects for select to authenticated
  using (bucket_id = 'logos' and public.is_director(((storage.foldername(name))[1])::uuid));
create policy "directors add logos" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and public.is_director(((storage.foldername(name))[1])::uuid));
create policy "directors replace logos" on storage.objects for update to authenticated
  using (bucket_id = 'logos' and public.is_director(((storage.foldername(name))[1])::uuid));
create policy "directors delete logos" on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and public.is_director(((storage.foldername(name))[1])::uuid));
