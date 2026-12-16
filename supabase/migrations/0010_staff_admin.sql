-- Staff admin (15 Dec 2026): one default admin, ERIC. He adds staff by name, email and sex.
-- A new staff member gets an automatic password, shown only to the admin (eye icon).
-- That password goes dormant 24 hours after it is made: is_staff() then refuses, until the
-- admin presses Activate, which resets the 24 hours and restores the password.
-- Schema/names follow the PHP system in incoming/project/project/kimo_db.sql (its data rows are NOT used).
alter table public.staff add column if not exists email text;
alter table public.staff add column if not exists gender text check (gender in ('female', 'male'));
alter table public.staff add column if not exists password_plain text;
alter table public.staff add column if not exists password_updated_at timestamptz;
alter table public.staff add column if not exists suspended_at timestamptz;
alter table public.staff add column if not exists suspended_reason text;
alter table public.applications add column if not exists cover_letter text;
create unique index if not exists staff_email_unique on public.staff (lower(email)) where email is not null;

create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.staff where user_id = auth.uid() and active and status = 'active' and role = 'admin') $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Staff access: active staff, but a non-admin whose automatic password is older than 24 hours is dormant.
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active and s.status = 'active'
     and (s.role = 'admin' or s.password_updated_at is null or s.password_plain is null or s.password_updated_at > now() - interval '24 hours')) $$;
grant execute on function public.is_staff() to authenticated;

-- Create a real sign-in account + staff row. Only the admin. The automatic password is returned once.
create or replace function public.create_staff_member(p_name text, p_email text, p_gender text) returns jsonb
  language plpgsql security definer set search_path = public, auth, extensions as $$
declare v_uid uuid; v_pw text; v_email text := lower(trim(p_email)); v_now timestamptz := now();
begin
  if not public.is_admin() then raise exception 'Only the admin can add staff.'; end if;
  if coalesce(trim(p_name), '') = '' or v_email not like '%@%.%' then raise exception 'Name and a correct email are needed.'; end if;
  if p_gender not in ('female', 'male') then raise exception 'Sex must be female or male.'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'This email already has an account.'; end if;
  v_pw := 'Kimo-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  v_uid := gen_random_uuid();
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token,
    email_change, email_change_token_new, email_change_token_current, reauthentication_token, phone_change, phone_change_token,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email,
    crypt(v_pw, gen_salt('bf')), v_now, '', '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', trim(p_name), 'name', trim(p_name), 'email_verified', true), v_now, v_now);
  insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
  values (v_uid::text, v_uid, jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true, 'phone_verified', false), 'email', v_now, v_now);
  insert into public.staff (user_id, full_name, role, active, status, email, gender, password_plain, password_updated_at)
  values (v_uid, trim(p_name), 'advisor', true, 'active', v_email, p_gender, v_pw, v_now);
  insert into public.activity (actor, action, target, detail)
  values (public.staff_name(), 'added a staff member', trim(p_name), v_email);
  return jsonb_build_object('id', v_uid, 'name', trim(p_name), 'email', v_email, 'gender', p_gender, 'password', v_pw);
end $$;
revoke all on function public.create_staff_member(text, text, text) from public;
grant execute on function public.create_staff_member(text, text, text) to authenticated;

create or replace function public.update_staff_member(p_id uuid, p_name text, p_email text, p_gender text) returns void
  language plpgsql security definer set search_path = public, auth as $$
declare v_email text := lower(trim(p_email));
begin
  if not public.is_admin() then raise exception 'Only the admin can update staff.'; end if;
  if p_id = auth.uid() and v_email <> 'kimoagency0@gmail.com' then raise exception 'The default admin email cannot change.'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email and id <> p_id) then raise exception 'This email already has an account.'; end if;
  update auth.users set email = v_email, updated_at = now(),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', trim(p_name), 'name', trim(p_name))
    where id = p_id;
  update public.staff set full_name = trim(p_name), email = v_email, gender = p_gender where user_id = p_id;
  insert into public.activity (actor, action, target, detail)
  values (public.staff_name(), 'updated a staff member', trim(p_name), v_email);
end $$;
revoke all on function public.update_staff_member(uuid, text, text, text) from public;
grant execute on function public.update_staff_member(uuid, text, text, text) to authenticated;

create or replace function public.suspend_staff_member(p_id uuid) returns void
  language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Only the admin can suspend staff.'; end if;
  if p_id = auth.uid() then raise exception 'You cannot suspend yourself.'; end if;
  update public.staff set status = 'suspended', active = false, suspended_at = now(), suspended_reason = 'Suspended by admin' where user_id = p_id;
  update auth.users set banned_until = now() + interval '100 years' where id = p_id;
  insert into public.activity (actor, action, target, detail)
  values (public.staff_name(), 'suspended a staff member', (select full_name from public.staff where user_id = p_id), (select email from public.staff where user_id = p_id));
end $$;
revoke all on function public.suspend_staff_member(uuid) from public;
grant execute on function public.suspend_staff_member(uuid) to authenticated;

-- Activate: clear suspension, start a fresh 24 hours, and restore the automatic password.
create or replace function public.activate_staff_member(p_id uuid) returns void
  language plpgsql security definer set search_path = public, auth, extensions as $$
declare v_pw text;
begin
  if not public.is_admin() then raise exception 'Only the admin can activate staff.'; end if;
  select password_plain into v_pw from public.staff where user_id = p_id;
  update public.staff set status = 'active', active = true, password_updated_at = now(), suspended_at = null, suspended_reason = null where user_id = p_id;
  update auth.users set banned_until = null, updated_at = now() where id = p_id;
  if v_pw is not null and v_pw <> '' then update auth.users set encrypted_password = crypt(v_pw, gen_salt('bf')) where id = p_id; end if;
  insert into public.activity (actor, action, target, detail)
  values (public.staff_name(), 'activated a staff member', (select full_name from public.staff where user_id = p_id), (select email from public.staff where user_id = p_id));
end $$;
revoke all on function public.activate_staff_member(uuid) from public;
grant execute on function public.activate_staff_member(uuid) to authenticated;

-- Delete: remove the staff row, the sign-in account, identities and device records.
create or replace function public.delete_staff_member(p_id uuid) returns void
  language plpgsql security definer set search_path = public, auth as $$
declare t text; e text;
begin
  if not public.is_admin() then raise exception 'Only the admin can delete staff.'; end if;
  if p_id = auth.uid() then raise exception 'You cannot delete yourself.'; end if;
  select full_name, email into t, e from public.staff where user_id = p_id;
  delete from public.staff_devices where user_id = p_id;
  delete from auth.identities where user_id = p_id;
  delete from auth.users where id = p_id;
  delete from public.activity where actor = t;
  insert into public.activity (actor, action, target, detail)
  values (public.staff_name(), 'deleted a staff member', t, e);
end $$;
revoke all on function public.delete_staff_member(uuid) from public;
grant execute on function public.delete_staff_member(uuid) to authenticated;

-- The staff member list. The automatic password is visible only to the admin.
create or replace function public.staff_member_list() returns table (
    user_id uuid, full_name text, email text, gender text, role text, active boolean, status text,
    password text, password_expires_at timestamptz, created_at timestamptz)
  language sql security definer set search_path = public as
$$ select s.user_id, s.full_name, s.email, s.gender, s.role, s.active, s.status,
     case when public.is_admin() then s.password_plain else null end,
     s.password_updated_at + interval '24 hours', s.created_at
   from public.staff s order by s.full_name $$;
revoke all on function public.staff_member_list() from public;
grant execute on function public.staff_member_list() to authenticated;
