-- Add gender to jobseeker profiles for job eligibility checks.
alter table public.jobseeker_profiles
  add column if not exists gender text check (gender in ('female', 'male', 'other', 'prefer_not_to_say'));