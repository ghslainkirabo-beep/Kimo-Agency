-- Profile photos for the jobseeker portal (10 Dec 2026).
-- One public bucket, avatars. Each person owns only their own file:
--   <user_id>/avatar.webp
-- The profile row stores the public URL in avatar_url.

alter table public.jobseeker_profiles
  add column if not exists avatar_url text check (char_length(avatar_url) <= 500);

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Each signed-in person may read, add, change and remove only their own files.
create policy "avatars: read own"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: add own"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: change own"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "avatars: remove own"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
