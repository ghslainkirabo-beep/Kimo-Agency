-- Remove 24-hour password pause (22 Dec 2026).
-- Staff password is now free to use any time. Admin can still update it at the team page.
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active and s.status = 'active') $$;
grant execute on function public.is_staff() to authenticated;

create or replace function public.staff_member_list() returns table (
    user_id uuid, full_name text, email text, gender text, role text, active boolean, status text,
    password text, password_expires_at timestamptz, created_at timestamptz)
  language sql security definer set search_path = public as
$$ select s.user_id, s.full_name, s.email, s.gender, s.role, s.active, s.status,
     case when public.is_admin() then s.password_plain else null end,
     null::timestamptz, s.created_at
   from public.staff s order by s.full_name $$;
revoke all on function public.staff_member_list() from public;
grant execute on function public.staff_member_list() to authenticated;
