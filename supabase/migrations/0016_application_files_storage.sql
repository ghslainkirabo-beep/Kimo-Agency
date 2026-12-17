-- Storage bucket for application CVs and documents (17 Dec 2026).
-- Public bucket so staff can open files from a link without extra auth.
insert into storage.buckets (id, name, public)
values ('application-files', 'application-files', true)
on conflict (id) do nothing;

-- Anyone may upload an application file (guest or signed-in applicant).
drop policy if exists "Anyone can upload application files" on storage.objects;
create policy "Anyone can upload application files"
on storage.objects for insert
with check (bucket_id = 'application-files');

-- Anyone may read application files (public bucket; links work for staff).
drop policy if exists "Anyone can read application files" on storage.objects;
create policy "Anyone can read application files"
on storage.objects for select
using (bucket_id = 'application-files');
