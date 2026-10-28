alter table public.images
  add column widths int[] not null default '{}',
  add column bytes int;

create policy "owner reads image objects"
  on storage.objects for select to authenticated
  using (bucket_id = 'images' and public.has_role(auth.uid(), 'owner'));

create policy "owner uploads image objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'images'
    and public.has_role(auth.uid(), 'owner')
    and lower(storage.extension(name)) = 'webp'
  );

create policy "owner updates image objects"
  on storage.objects for update to authenticated
  using (bucket_id = 'images' and public.has_role(auth.uid(), 'owner'))
  with check (
    bucket_id = 'images'
    and public.has_role(auth.uid(), 'owner')
    and lower(storage.extension(name)) = 'webp'
  );

create policy "owner deletes image objects"
  on storage.objects for delete to authenticated
  using (bucket_id = 'images' and public.has_role(auth.uid(), 'owner'));