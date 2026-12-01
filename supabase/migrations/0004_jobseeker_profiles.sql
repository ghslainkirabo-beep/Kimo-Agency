-- Jobseeker portal: one profile per signed-in person (Supabase Auth).
-- Each person reads and changes only their own row. No document uploads (NCSA rule).
create table if not exists public.jobseeker_profiles (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  full_name   text check (char_length(full_name) <= 120),
  phone       text check (char_length(phone) <= 40),
  field       text check (char_length(field) <= 80),
  countries   text[] not null default '{}' check (cardinality(countries) <= 5),
  languages   text[] not null default '{}' check (cardinality(languages) <= 8),
  education   text check (char_length(education) <= 60),
  experience  text check (char_length(experience) <= 60),
  available   text check (char_length(available) <= 20),
  about       text check (char_length(about) <= 1200),
  consent_at  timestamptz not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.jobseeker_profiles enable row level security;

create policy "own profile: read"   on public.jobseeker_profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "own profile: create" on public.jobseeker_profiles for insert to authenticated with check ((select auth.uid()) = user_id and consent_at is not null);
create policy "own profile: change" on public.jobseeker_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own profile: delete" on public.jobseeker_profiles for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.jobseeker_profiles from anon;

-- A person may delete their own account (Rwanda data law 058/2021: right to erasure).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- What the person wants (jobs in Rwanda, study/live/work abroad, study/live/work in Rwanda).
alter table public.jobseeker_profiles add column if not exists goals text[] not null default '{}' check (cardinality(goals) <= 6);
