-- Jobs posted by KIMO staff (5 Dec 2026). Staff add rows in the Supabase Table Editor
-- (a staff portal comes later). The public site reads published rows only.
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null check (char_length(title) between 3 and 160),
  employer text not null check (char_length(employer) between 2 and 160),
  region text not null check (region in ('rwanda', 'abroad')),
  country_code text not null default 'rw' check (char_length(country_code) = 2),
  city text,
  category text,
  kind text not null default 'job' check (kind in ('job', 'internship', 'contract', 'volunteer')),
  summary text,
  requirements text,
  salary_label text,
  apply_url text check (apply_url is null or apply_url ~ '^https://'),
  apply_email text,
  deadline timestamptz not null,
  published boolean not null default false,
  posted_by text not null,
  checked_by text
);
alter table public.jobs enable row level security;
drop policy if exists "public reads published jobs" on public.jobs;
create policy "public reads published jobs" on public.jobs for select to anon, authenticated using (published = true);
create index if not exists jobs_region_deadline on public.jobs (region, deadline);
comment on table public.jobs is 'Jobs posted by KIMO staff. Only published rows are public. Open jobs (deadline in the future) are shown first.';
