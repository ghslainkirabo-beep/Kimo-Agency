-- Strict jobseeker profile rules, version 2 (29 Dec 2026).
-- 1. A profile counts as ready only when every value passes the strict rules, the score is 85% or more,
--    a CV file is uploaded, and privacy consent is given.
-- 2. Old rows start at rules_version = 1 and are not ready. The person must open the profile, fix the
--    missing or invalid items and save again. No account or row is deleted.
-- 3. A new application can be created only by a signed-in person whose profile is ready.
-- The rules copy src/lib/profileRules.ts, the single source used by the website.

alter table public.jobseeker_profiles
  add column if not exists rules_version int not null default 1;

create or replace function public.profile_rules_ok(r public.jobseeker_profiles)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  s int := 0;
  v_phone text;
  v_docs jsonb := '[]'::jsonb;
  v_cv boolean := false;
  v_goals text[] := coalesce(r.goals, '{}');
  v_countries text[] := coalesce(r.countries, '{}');
  v_langs text[] := coalesce(r.languages, '{}');
  v_avail text := btrim(coalesce(r.available, ''));
  v_max text := to_char(now() + interval '5 years', 'YYYY') || '-12';
begin
  -- phone: 07…, 2507…, +2507… or an international number with a + (8-15 digits)
  v_phone := regexp_replace(coalesce(r.phone, ''), '[\s\-().]', '', 'g');

  -- CV must be a CV document with an uploaded https link
  if r.details ? 'docs' and jsonb_typeof(r.details -> 'docs') = 'array' then
    v_docs := r.details -> 'docs';
  end if;
  select exists (
    select 1 from jsonb_array_elements(v_docs) e
    where e ->> 'kind' = 'CV' and coalesce(e ->> 'url', '') ~ '^https?://\S+\.\S+'
  ) into v_cv;

  -- score: the same weights and strict checks as src/lib/profileRules.ts
  if char_length(btrim(coalesce(r.full_name, ''))) between 3 and 120
     and btrim(coalesce(r.full_name, '')) !~ '[0-9]'
     and btrim(coalesce(r.full_name, '')) ~ '\s' then s := s + 10; end if;
  if v_phone ~ '^(0[23789][0-9]{8}|(\+?250)[23789][0-9]{8}|\+[1-9][0-9]{7,14})$' then s := s + 10; end if;
  if char_length(btrim(coalesce(r.field, ''))) between 2 and 80 then s := s + 8; end if;
  if coalesce(r.avatar_url, '') ~ '^https?://' then s := s + 5; end if;
  if cardinality(v_goals) between 1 and 6
     and v_goals <@ array['job-rw','work-rw','study-rw','live-rw','work-abroad','study-abroad','live-abroad']::text[] then s := s + 10; end if;
  if cardinality(v_countries) between 1 and 5
     and v_countries <@ array['ca','us','gb','fr','de','be','pl','mt','cy','tr','ae','qa','my','mu','cn','au']::text[] then s := s + 8; end if;
  if cardinality(v_langs) between 1 and 8
     and v_langs <@ array['English','French','Kinyarwanda','Swahili','German','Arabic']::text[] then s := s + 8; end if;
  if r.education = any (array['Secondary school','Diploma (A1)','Bachelor''s degree','Master''s degree','Doctorate']::text[]) then s := s + 8; end if;
  if r.experience = any (array['No experience yet','Less than 1 year','1–3 years','3–5 years','More than 5 years']::text[]) then s := s + 8; end if;
  if v_avail ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' and v_avail >= '2020-01' and v_avail <= v_max then s := s + 8; end if;
  if char_length(btrim(coalesce(r.about, ''))) between 20 and 1200 then s := s + 10; end if;
  if r.consent_at is not null then s := s + 7; end if;

  return s >= 85 and v_cv and r.consent_at is not null;
end $$;

revoke all on function public.profile_rules_ok(public.jobseeker_profiles) from public, anon, authenticated;

-- Is this person allowed to apply? The saved row must meet the rules and be saved under version 2.
create or replace function public.profile_ready(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select r.rules_version >= 2 and public.profile_rules_ok(r)
    from public.jobseeker_profiles r where r.user_id = uid
  ), false);
$$;
revoke all on function public.profile_ready(uuid) from public, anon;
grant execute on function public.profile_ready(uuid) to authenticated;

-- A row keeps rules_version = 2 only while its data passes the rules.
-- Any save that breaks a rule drops the row back to version 1 (not ready), so old or wrong data
-- can never give a ready profile.
create or replace function public.jobseeker_profiles_rules_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.rules_version, 1) < 2 or not public.profile_rules_ok(new) then
    new.rules_version := 1;
  end if;
  return new;
end $$;
drop trigger if exists jobseeker_profiles_rules_guard on public.jobseeker_profiles;
create trigger jobseeker_profiles_rules_guard
  before insert or update on public.jobseeker_profiles
  for each row execute function public.jobseeker_profiles_rules_guard();

-- Applications: a person can create one only when their profile is ready (85%+, CV uploaded, version 2).
drop policy if exists "own applications: create" on public.applications;
create policy "own applications: create" on public.applications for insert to authenticated
  with check ((select auth.uid()) = user_id and public.profile_ready((select auth.uid())));

comment on column public.jobseeker_profiles.rules_version is 'Strict profile rules version. 2 = checked and saved under the current rules. Old rows stay at 1 until the person fixes and saves the profile.';
