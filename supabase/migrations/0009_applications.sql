-- My applications (10 Dec 2026): the jobs a signed-in jobseeker applied for inside the account.
-- One row per person per job (unique user_id + ref). Each person reads and changes only their own
-- rows, so the list follows them on every device. Staff may read them (to help clients) but not change them.
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('job-rw', 'job-abroad', 'study-abroad', 'live-abroad')),
  ref text not null check (char_length(ref) between 1 and 80),
  title text not null check (char_length(title) between 1 and 160),
  employer text not null check (char_length(employer) between 1 and 160),
  country_code text not null check (char_length(country_code) <= 3),
  city text check (char_length(city) <= 80),
  salary text check (char_length(salary) <= 80),
  deadline timestamptz,
  url text check (char_length(url) <= 500),
  status text not null default 'submitted' check (status in ('submitted', 'withdrawn')),
  applied_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, ref)
);
create index if not exists applications_user_idx on public.applications (user_id, applied_at desc);

alter table public.applications enable row level security;

drop policy if exists "own applications: read" on public.applications;
create policy "own applications: read" on public.applications for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "own applications: create" on public.applications;
create policy "own applications: create" on public.applications for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "own applications: change" on public.applications;
create policy "own applications: change" on public.applications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "own applications: delete" on public.applications;
create policy "own applications: delete" on public.applications for delete to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "staff read applications" on public.applications;
create policy "staff read applications" on public.applications for select to authenticated using (public.is_staff());
revoke all on public.applications from anon;

create or replace function public.applications_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists applications_touch on public.applications;
create trigger applications_touch before update on public.applications
  for each row execute function public.applications_touch();

comment on table public.applications is 'Applications made by a signed-in jobseeker inside the account. One row per person per job; the owner reads and changes only their own rows.';
