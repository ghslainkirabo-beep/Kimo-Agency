-- Security hardening for non-employer SECURITY DEFINER functions and mutable search_path (31 Dec 2026).
-- Note: track_enquiry(text, text) intentionally stays executable by anon for the public /track page.
-- Note: Staff password format (<POS>-Kimo<000-999>@@, e.g. REC-Kimo984@@, SAL-Kimo250@@) is unchanged.

-- 1. Fix mutable search_path warnings (Lint 0011).
create or replace function public.enquiries_touch()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := now();
  return new;
end
$function$;

create or replace function public.staff_all_rights()
returns text[]
language sql
immutable
set search_path = ''
as $function$
  select '{overview,radar,clients,cases,followups,enquiries,applications,jobs,jobseekers,reviews,tools,data,activity,team,pins}'::text[]
$function$;

create or replace function public.staff_header_device()
returns text
language sql
stable
set search_path = ''
as $function$
  select nullif((coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json)->>'x-kimo-device', '')
$function$;

-- 2. Revoke EXECUTE from public/anon on staff, admin, CRM, and trigger SECURITY DEFINER functions (Lint 0028).
revoke execute on function public.activate_staff_member(uuid) from public, anon;
grant execute on function public.activate_staff_member(uuid) to authenticated;

revoke execute on function public.claim_applicant(uuid) from public, anon;
grant execute on function public.claim_applicant(uuid) to authenticated;

revoke execute on function public.close_my_enquiry(bigint) from public, anon;
grant execute on function public.close_my_enquiry(bigint) to authenticated;

revoke execute on function public.create_staff_member(text, text, text, text) from public, anon;
grant execute on function public.create_staff_member(text, text, text, text) to authenticated;

revoke execute on function public.erase_client(bigint) from public, anon;
grant execute on function public.erase_client(bigint) to authenticated;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

revoke execute on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;

revoke execute on function public.release_applicant(uuid) from public, anon;
grant execute on function public.release_applicant(uuid) to authenticated;

revoke execute on function public.staff_member_list() from public, anon;
grant execute on function public.staff_member_list() to authenticated;

revoke execute on function public.staff_name() from public, anon;
grant execute on function public.staff_name() to authenticated;

revoke execute on function public.staff_password_expired(uuid) from public, anon;
grant execute on function public.staff_password_expired(uuid) to authenticated;

revoke execute on function public.staff_table_counts() from public, anon;
grant execute on function public.staff_table_counts() to authenticated;

revoke execute on function public.suspend_staff_member(uuid) from public, anon;
grant execute on function public.suspend_staff_member(uuid) to authenticated;

revoke execute on function public.update_staff_member(uuid, text, text, text) from public, anon;
grant execute on function public.update_staff_member(uuid, text, text, text) to authenticated;

-- Trigger functions are executed internally by Postgres and do not need public RPC execute privileges.
revoke execute on function public.crm_log() from public, anon, authenticated;
revoke execute on function public.crm_stamp() from public, anon, authenticated;
revoke execute on function public.jobs_stamp() from public, anon, authenticated;
revoke execute on function public.jobseeker_profiles_rules_guard() from public, anon, authenticated;
revoke execute on function public.log_activity() from public, anon, authenticated;
