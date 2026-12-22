-- Extra profile data (documents, references, extra fields, education and work history,
-- travel, health, family, verification, availability) in the account row, so it follows
-- the jobseeker to every device. One JSON object per profile row.
-- RLS on jobseeker_profiles already allows each person to read and change only their own row.
alter table public.jobseeker_profiles
  add column if not exists details jsonb not null default '{}'::jsonb
  check (jsonb_typeof(details) = 'object');
