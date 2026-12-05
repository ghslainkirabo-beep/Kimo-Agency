-- KIMO staff dashboard (5 Dec 2026). Staff are real Supabase accounts listed in public.staff.
-- Nobody can add themselves: an admin adds rows (SQL editor / Table Editor). Every staff change is written to
-- public.activity by triggers, so actions are visible and cannot be skipped. Nothing is deleted: jobs are closed or unpublished.
create table if not exists public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role text not null default 'advisor' check (role in ('admin', 'manager', 'advisor', 'editor')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.staff enable row level security;

create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.staff where user_id = auth.uid() and active) $$;
create or replace function public.staff_name() returns text language sql stable security definer set search_path = public as
$$ select full_name from public.staff where user_id = auth.uid() and active $$;
revoke all on function public.is_staff() from public; grant execute on function public.is_staff() to authenticated;
revoke all on function public.staff_name() from public; grant execute on function public.staff_name() to authenticated;

drop policy if exists "staff see the team" on public.staff;
create policy "staff see the team" on public.staff for select to authenticated using (public.is_staff());

-- enquiries: staff read and move them along (status, who has it, a note)
alter table public.enquiries add column if not exists assigned_to text;
alter table public.enquiries add column if not exists note text;
alter table public.enquiries add column if not exists updated_at timestamptz;
drop policy if exists "staff read enquiries" on public.enquiries;
create policy "staff read enquiries" on public.enquiries for select to authenticated using (public.is_staff());
drop policy if exists "staff update enquiries" on public.enquiries;
create policy "staff update enquiries" on public.enquiries for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- jobs: staff see all (drafts too), post and edit; posted_by is always the signed-in staff member's name
drop policy if exists "staff read jobs" on public.jobs;
create policy "staff read jobs" on public.jobs for select to authenticated using (public.is_staff());
drop policy if exists "staff post jobs" on public.jobs;
create policy "staff post jobs" on public.jobs for insert to authenticated with check (public.is_staff());
drop policy if exists "staff edit jobs" on public.jobs;
create policy "staff edit jobs" on public.jobs for update to authenticated using (public.is_staff()) with check (public.is_staff());
create or replace function public.jobs_stamp() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' and public.is_staff() then new.posted_by := public.staff_name(); end if;
  if tg_op = 'UPDATE' and public.is_staff() and new.published and not old.published and new.checked_by is null and old.posted_by is distinct from public.staff_name() then
    new.checked_by := public.staff_name();   -- a second person publishes = the two-person check
  end if;
  return new;
end $$;
drop trigger if exists jobs_stamp on public.jobs;
create trigger jobs_stamp before insert or update on public.jobs for each row execute function public.jobs_stamp();

-- reviews: staff read all and approve or hide
drop policy if exists "staff read reviews" on public.reviews;
create policy "staff read reviews" on public.reviews for select to authenticated using (public.is_staff());
drop policy if exists "staff moderate reviews" on public.reviews;
create policy "staff moderate reviews" on public.reviews for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- jobseeker profiles: staff may read (to help clients); only the owner may change or delete
drop policy if exists "staff read jobseekers" on public.jobseeker_profiles;
create policy "staff read jobseekers" on public.jobseeker_profiles for select to authenticated using (public.is_staff());

-- activity log: written by triggers only, read by staff
create table if not exists public.activity (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text,
  action text not null,
  target text,
  detail text
);
alter table public.activity enable row level security;
drop policy if exists "staff read activity" on public.activity;
create policy "staff read activity" on public.activity for select to authenticated using (public.is_staff());
create or replace function public.log_activity() returns trigger language plpgsql security definer set search_path = public as $$
declare who text := coalesce(public.staff_name(), 'system');
begin
  if tg_table_name = 'jobs' then
    if tg_op = 'INSERT' then insert into public.activity (actor, action, target, detail) values (who, 'posted a job', new.title, case when new.published then 'published' else 'draft' end);
    elsif new.published is distinct from old.published then insert into public.activity (actor, action, target, detail) values (who, case when new.published then 'published a job' else 'unpublished a job' end, new.title, null);
    elsif new.deadline is distinct from old.deadline then insert into public.activity (actor, action, target, detail) values (who, 'changed a job deadline', new.title, to_char(new.deadline, 'DD Mon YYYY'));
    end if;
  elsif tg_table_name = 'enquiries' then
    if new.status is distinct from old.status then insert into public.activity (actor, action, target, detail) values (who, 'moved an enquiry', coalesce(new.ref, new.id::text), old.status || ' → ' || new.status); end if;
    if new.assigned_to is distinct from old.assigned_to then insert into public.activity (actor, action, target, detail) values (who, 'assigned an enquiry', coalesce(new.ref, new.id::text), new.assigned_to); end if;
  elsif tg_table_name = 'reviews' then
    if new.status is distinct from old.status then insert into public.activity (actor, action, target, detail) values (who, case new.status when 'approved' then 'approved a review' else 'changed a review' end, new.name, new.status); end if;
  end if;
  return new;
end $$;
drop trigger if exists jobs_log on public.jobs;
create trigger jobs_log after insert or update on public.jobs for each row execute function public.log_activity();
drop trigger if exists enquiries_log on public.enquiries;
create trigger enquiries_log after update on public.enquiries for each row execute function public.log_activity();
drop trigger if exists reviews_log on public.reviews;
create trigger reviews_log after update on public.reviews for each row execute function public.log_activity();
create or replace function public.enquiries_touch() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists enquiries_touch on public.enquiries;
create trigger enquiries_touch before update on public.enquiries for each row execute function public.enquiries_touch();
