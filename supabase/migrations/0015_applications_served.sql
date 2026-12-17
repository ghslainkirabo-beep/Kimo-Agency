-- Application served/placed stage (17 Dec 2026).
-- Adds a "served" status so staff can mark an applicant as placed in the job.
-- Run this in Supabase SQL editor if not applied automatically.
alter table public.applications drop constraint if exists applications_status_check;
alter table public.applications add constraint applications_status_check
  check (status in ('submitted', 'contacted', 'in_progress', 'offer', 'served', 'rejected', 'withdrawn'));
