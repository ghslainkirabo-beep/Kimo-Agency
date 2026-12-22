-- Update staff password format (22 Dec 2026).
-- Password now uses position prefix + Kimo + 3 digits + @@  (e.g. Rec-Kimo489@@).
create or replace function public.create_staff_member(p_name text, p_email text, p_gender text, p_position text default 'sales_officer') returns jsonb
  language plpgsql security definer set search_path = public, auth, extensions as $$
declare v_uid uuid; v_pw text; v_email text := lower(trim(p_email)); v_now timestamptz := now(); v_prefix text;
begin
  if not public.is_admin() then raise exception 'Only the admin can add staff.'; end if;
  if coalesce(trim(p_name), '') = '' or v_email not like '%@%.%' then raise exception 'Name and a correct email are needed.'; end if;
  if p_gender not in ('female', 'male') then raise exception 'Sex must be female or male.'; end if;
  if not exists (select 1 from public.staff_positions where id = p_position) then raise exception 'Choose a correct position.'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'This email already has an account.'; end if;
  v_prefix := upper(left(p_position, 3));
  v_pw := v_prefix || '-Kimo' || lpad(floor(random() * 1000)::text, 3, '0') || '@@';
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
  insert into public.staff_position_grants (user_id, position_id, granted_by) values (v_uid, p_position, auth.uid());
  perform public._staff_sync_role(v_uid);
  insert into public.activity (actor, action, target, detail)
  values (public.staff_name(), 'added a staff member', trim(p_name), v_email || ' · ' || p_position);
  return jsonb_build_object('id', v_uid, 'name', trim(p_name), 'email', v_email, 'gender', p_gender, 'position', p_position, 'password', v_pw);
end $$;
revoke all on function public.create_staff_member(text, text, text, text) from public;
grant execute on function public.create_staff_member(text, text, text, text) to authenticated;
