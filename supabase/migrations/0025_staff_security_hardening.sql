-- Staff audit-log hardening (31 Dec 2026).
-- 1. Preserves public.activity audit logs when a staff member is deleted.
--    Note: Staff password format (<POS>-Kimo<000-999>@@, e.g. REC-Kimo123@@) is intentionally kept as-is.
--    Keep Supabase Auth rate limiting and Leaked Password Protection enabled as defense-in-depth.

create or replace function public.delete_staff_member(p_id uuid) returns void
  language plpgsql
  security definer
  set search_path = public, auth
as $$
declare
  t text;
  e text;
begin
  if not public.is_admin() then raise exception 'Only the admin can delete staff.'; end if;
  if p_id = auth.uid() then raise exception 'You cannot delete yourself.'; end if;
  select full_name, email into t, e from public.staff where user_id = p_id;
  delete from public.staff_devices where user_id = p_id;
  delete from auth.identities where user_id = p_id;
  delete from auth.users where id = p_id;
  insert into public.activity (actor, action, target, detail)
  values (public.staff_name(), 'deleted a staff member', t, e);
end $$;

revoke all on function public.delete_staff_member(uuid) from public, anon;
grant execute on function public.delete_staff_member(uuid) to authenticated;
