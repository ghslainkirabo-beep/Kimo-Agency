-- Applicant lock + not_served status (18 Dec 2026).
alter table public.applications drop constraint if exists applications_status_check;
alter table public.applications add constraint applications_status_check check (status in ('submitted','contacted','in_progress','offer','served','rejected','not_served','withdrawn'));
alter table public.applications add column if not exists claimed_by uuid references auth.users (id) on delete set null;
alter table public.applications add column if not exists claimed_at timestamptz;
create index if not exists applications_claimed_idx on public.applications (claimed_by);

create or replace function public.claim_applicant(p_id uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then return false; end if;
  update public.applications set claimed_by = auth.uid(), claimed_at = now()
  where id = p_id and (claimed_by is null or claimed_by = auth.uid());
  return found;
end $$;

create or replace function public.release_applicant(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then return; end if;
  update public.applications set claimed_by = null, claimed_at = null
  where id = p_id and claimed_by = auth.uid();
end $$;

grant execute on function public.claim_applicant(uuid) to authenticated;
grant execute on function public.release_applicant(uuid) to authenticated;
