-- KIMO client care (5 Dec 2026): one record per customer, employer or partner, in Rwanda or abroad,
-- with cases that follow a lifecycle, a timeline of contacts, a document checklist (status only, no files:
-- no uploads until NCSA authorises storage abroad), follow-up tasks and data-rights requests (Law 058/2021).
-- Staff only (RLS). Nothing is deleted: records are archived; an admin can erase a person's details on request,
-- which keeps the history but removes what identifies them, and is written to the activity log.

create table if not exists public.clients (
  id bigint generated always as identity primary key,
  kind text not null default 'customer' check (kind in ('customer', 'employer', 'partner')),
  name text not null check (char_length(name) between 2 and 160),
  org text check (char_length(org) <= 160),
  phone text check (char_length(phone) <= 40),
  email text check (char_length(email) <= 200),
  country_code text check (char_length(country_code) <= 3),
  city text check (char_length(city) <= 80),
  region text not null default 'rwanda' check (region in ('rwanda', 'abroad')),
  owner text,
  tags text[] not null default '{}',
  note text check (char_length(note) <= 4000),
  consent_at timestamptz,
  consent_source text check (char_length(consent_source) <= 120),
  enquiry_id bigint references public.enquiries (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  archived boolean not null default false,
  erased_at timestamptz,
  created_at timestamptz not null default now(),
  created_by text,
  updated_at timestamptz not null default now()
);
create index if not exists clients_kind_idx on public.clients (kind, archived);

create table if not exists public.cases (
  id bigint generated always as identity primary key,
  client_id bigint not null references public.clients (id),
  service text not null check (service in ('study', 'work', 'live', 'visit', 'job-rwanda', 'recruit', 'partner', 'documents', 'flight', 'tour')),
  region text not null default 'abroad' check (region in ('rwanda', 'abroad')),
  destination text check (char_length(destination) <= 80),
  title text check (char_length(title) <= 160),
  stage smallint not null default 0 check (stage between 0 and 20),
  status text not null default 'open' check (status in ('open', 'paused', 'done', 'lost')),
  assigned_to text,
  due_on date,
  created_at timestamptz not null default now(),
  created_by text,
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);
create index if not exists cases_client_idx on public.cases (client_id);
create index if not exists cases_status_idx on public.cases (status, service);

create table if not exists public.case_notes (
  id bigint generated always as identity primary key,
  client_id bigint not null references public.clients (id),
  case_id bigint references public.cases (id),
  kind text not null default 'note' check (kind in ('note', 'call', 'whatsapp', 'email', 'meeting', 'visit', 'stage')),
  body text not null check (char_length(body) between 1 and 4000),
  at timestamptz not null default now(),
  by text
);
create index if not exists case_notes_client_idx on public.case_notes (client_id, at desc);

create table if not exists public.case_docs (
  id bigint generated always as identity primary key,
  case_id bigint not null references public.cases (id),
  name text not null check (char_length(name) between 2 and 120),
  status text not null default 'needed' check (status in ('needed', 'seen', 'verified', 'expired', 'not-needed')),
  expires_on date,
  by text,
  updated_at timestamptz not null default now(),
  unique (case_id, name)
);

create table if not exists public.tasks (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 2 and 200),
  due_at timestamptz not null,
  client_id bigint references public.clients (id),
  case_id bigint references public.cases (id),
  assigned_to text,
  done_at timestamptz,
  done_by text,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists tasks_open_idx on public.tasks (done_at, due_at);

create table if not exists public.data_requests (
  id bigint generated always as identity primary key,
  client_id bigint references public.clients (id),
  name text not null check (char_length(name) between 2 and 160),
  contact text check (char_length(contact) <= 200),
  kind text not null check (kind in ('access', 'correct', 'erase', 'stop-contact')),
  detail text check (char_length(detail) <= 2000),
  status text not null default 'open' check (status in ('open', 'done', 'refused')),
  received_at timestamptz not null default now(),
  due_at timestamptz not null default now() + interval '30 days',
  handled_by text,
  handled_at timestamptz,
  response text check (char_length(response) <= 2000),
  created_by text
);

-- staff only: read, add, update. No delete policy, so nobody deletes from the website.
do $$ declare t text; begin
  foreach t in array array['clients', 'cases', 'case_notes', 'case_docs', 'tasks', 'data_requests'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "staff read" on public.%I', t);
    execute format('create policy "staff read" on public.%I for select to authenticated using (public.is_staff())', t);
    execute format('drop policy if exists "staff add" on public.%I', t);
    execute format('create policy "staff add" on public.%I for insert to authenticated with check (public.is_staff())', t);
    execute format('drop policy if exists "staff update" on public.%I', t);
    execute format('create policy "staff update" on public.%I for update to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

-- who and when are stamped by the database, never typed by the browser
create or replace function public.crm_stamp() returns trigger language plpgsql security definer set search_path = public as $$
declare who text := coalesce(public.staff_name(), 'system');
begin
  if tg_op = 'INSERT' then
    if tg_table_name in ('clients', 'cases', 'tasks', 'data_requests') then new.created_by := who; end if;
    if tg_table_name in ('case_notes', 'case_docs') then new.by := who; end if;
  else
    if tg_table_name in ('clients', 'cases', 'case_docs') then new.updated_at := now(); end if;
    if tg_table_name = 'case_docs' then new.by := who; end if;
    if tg_table_name = 'cases' and new.status in ('done', 'lost') and old.status not in ('done', 'lost') then new.closed_at := now(); end if;
    if tg_table_name = 'tasks' and new.done_at is not null and old.done_at is null then new.done_by := who; end if;
    if tg_table_name = 'data_requests' and new.status <> 'open' and old.status = 'open' then new.handled_by := who; new.handled_at := now(); end if;
    if tg_table_name = 'clients' and old.erased_at is not null then raise exception 'This client was erased on request'; end if;
  end if;
  return new;
end $$;

create or replace function public.crm_log() returns trigger language plpgsql security definer set search_path = public as $$
declare who text := coalesce(public.staff_name(), 'system');
begin
  if tg_table_name = 'clients' then
    if tg_op = 'INSERT' then insert into public.activity (actor, action, target, detail) values (who, 'added a ' || new.kind, new.name, new.region);
    elsif new.archived is distinct from old.archived then insert into public.activity (actor, action, target, detail) values (who, case when new.archived then 'archived a client' else 'restored a client' end, new.name, null);
    elsif new.owner is distinct from old.owner then insert into public.activity (actor, action, target, detail) values (who, 'gave a client to', new.name, new.owner);
    end if;
  elsif tg_table_name = 'cases' then
    if tg_op = 'INSERT' then insert into public.activity (actor, action, target, detail) values (who, 'opened a case', coalesce(new.title, new.service), new.service);
    elsif new.stage is distinct from old.stage then
      insert into public.activity (actor, action, target, detail) values (who, 'moved a case', coalesce(new.title, new.service), 'step ' || (old.stage + 1) || ' → ' || (new.stage + 1));
      insert into public.case_notes (client_id, case_id, kind, body, by) values (new.client_id, new.id, 'stage', 'Step ' || (old.stage + 1) || ' → ' || (new.stage + 1), who);
    elsif new.status is distinct from old.status then insert into public.activity (actor, action, target, detail) values (who, 'changed a case', coalesce(new.title, new.service), old.status || ' → ' || new.status);
    elsif new.assigned_to is distinct from old.assigned_to then insert into public.activity (actor, action, target, detail) values (who, 'assigned a case', coalesce(new.title, new.service), new.assigned_to);
    end if;
  elsif tg_table_name = 'tasks' then
    if tg_op = 'UPDATE' and new.done_at is not null and old.done_at is null then insert into public.activity (actor, action, target, detail) values (who, 'finished a task', new.title, null); end if;
  elsif tg_table_name = 'data_requests' then
    if tg_op = 'INSERT' then insert into public.activity (actor, action, target, detail) values (who, 'logged a data request', new.name, new.kind);
    elsif new.status is distinct from old.status then insert into public.activity (actor, action, target, detail) values (who, 'closed a data request', new.name, new.status); end if;
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['clients', 'cases', 'case_notes', 'case_docs', 'tasks', 'data_requests'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_stamp', t);
    execute format('create trigger %I before insert or update on public.%I for each row execute function public.crm_stamp()', t || '_stamp', t);
  end loop;
  foreach t in array array['clients', 'cases', 'tasks', 'data_requests'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_log', t);
    execute format('create trigger %I after insert or update on public.%I for each row execute function public.crm_log()', t || '_log', t);
  end loop;
end $$;

-- erase on request (Law 058/2021, right to erasure): admin only; keeps the case history, removes identity
create or replace function public.erase_client(cid bigint) returns void language plpgsql security definer set search_path = public as $$
declare nm text;
begin
  if not exists (select 1 from public.staff where user_id = auth.uid() and active and role = 'admin') then
    raise exception 'Only an admin can erase a client';
  end if;
  select name into nm from public.clients where id = cid;
  if nm is null then raise exception 'No such client'; end if;
  update public.case_notes set body = '[erased on request]' where client_id = cid;
  update public.clients set name = 'Erased client #' || cid, org = null, phone = null, email = null, city = null, note = null,
    tags = '{}', user_id = null, archived = true, erased_at = now() where id = cid;
  insert into public.activity (actor, action, target, detail) values (public.staff_name(), 'erased a client on request', 'client #' || cid, null);
end $$;
revoke all on function public.erase_client(bigint) from public;
grant execute on function public.erase_client(bigint) to authenticated;

-- table sizes for the Data page (staff only)
create or replace function public.staff_table_counts() returns table (tbl text, n bigint) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  return query
    select 'enquiries'::text, count(*) from public.enquiries union all
    select 'clients', count(*) from public.clients union all
    select 'cases', count(*) from public.cases union all
    select 'case_notes', count(*) from public.case_notes union all
    select 'case_docs', count(*) from public.case_docs union all
    select 'tasks', count(*) from public.tasks union all
    select 'data_requests', count(*) from public.data_requests union all
    select 'jobs', count(*) from public.jobs union all
    select 'jobseeker_profiles', count(*) from public.jobseeker_profiles union all
    select 'reviews', count(*) from public.reviews union all
    select 'activity', count(*) from public.activity;
end $$;
revoke all on function public.staff_table_counts() from public;
grant execute on function public.staff_table_counts() to authenticated;
