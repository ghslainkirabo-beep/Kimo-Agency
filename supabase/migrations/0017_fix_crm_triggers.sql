-- Fix CRM triggers: crm_stamp and crm_log referenced columns of other tables (done_at, status, ...)
-- in the same IF expression. Postgres can evaluate all parts, so every UPDATE on cases, case_docs,
-- clients or data_requests failed with "record new has no field done_at".
-- Each table now checks only its own columns.

create or replace function public.crm_stamp()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare who text := coalesce(public.staff_name(), 'system');
begin
  if tg_op = 'INSERT' then
    if tg_table_name in ('clients', 'cases', 'tasks', 'data_requests') then new.created_by := who; end if;
    if tg_table_name in ('case_notes', 'case_docs') then new.by := who; end if;
  else
    if tg_table_name in ('clients', 'cases', 'case_docs') then new.updated_at := now(); end if;
    if tg_table_name = 'case_docs' then new.by := who; end if;
    if tg_table_name = 'cases' then
      if new.status in ('done', 'lost') and old.status not in ('done', 'lost') then new.closed_at := now(); end if;
    end if;
    if tg_table_name = 'tasks' then
      if new.done_at is not null and old.done_at is null then new.done_by := who; end if;
    end if;
    if tg_table_name = 'data_requests' then
      if new.status <> 'open' and old.status = 'open' then new.handled_by := who; new.handled_at := now(); end if;
    end if;
    if tg_table_name = 'clients' then
      if old.erased_at is not null then raise exception 'This client was erased on request'; end if;
    end if;
  end if;
  return new;
end $function$;

create or replace function public.crm_log()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare who text := coalesce(public.staff_name(), 'system');
begin
  if tg_table_name = 'clients' then
    if tg_op = 'INSERT' then
      insert into public.activity (actor, action, target, detail) values (who, 'added a ' || new.kind, new.name, new.region);
    elsif new.archived is distinct from old.archived then
      insert into public.activity (actor, action, target, detail) values (who, case when new.archived then 'archived a client' else 'restored a client' end, new.name, null);
    elsif new.owner is distinct from old.owner then
      insert into public.activity (actor, action, target, detail) values (who, 'gave a client to', new.name, new.owner);
    end if;
  elsif tg_table_name = 'cases' then
    if tg_op = 'INSERT' then
      insert into public.activity (actor, action, target, detail) values (who, 'opened a case', coalesce(new.title, new.service), new.service);
    elsif new.stage is distinct from old.stage then
      insert into public.activity (actor, action, target, detail) values (who, 'moved a case', coalesce(new.title, new.service), 'step ' || (old.stage + 1) || ' → ' || (new.stage + 1));
      insert into public.case_notes (client_id, case_id, kind, body, by) values (new.client_id, new.id, 'stage', 'Step ' || (old.stage + 1) || ' → ' || (new.stage + 1), who);
    elsif new.status is distinct from old.status then
      insert into public.activity (actor, action, target, detail) values (who, 'changed a case', coalesce(new.title, new.service), old.status || ' → ' || new.status);
    elsif new.assigned_to is distinct from old.assigned_to then
      insert into public.activity (actor, action, target, detail) values (who, 'assigned a case', coalesce(new.title, new.service), new.assigned_to);
    end if;
  elsif tg_table_name = 'tasks' then
    if tg_op = 'UPDATE' then
      if new.done_at is not null and old.done_at is null then
        insert into public.activity (actor, action, target, detail) values (who, 'finished a task', new.title, null);
      end if;
    end if;
  elsif tg_table_name = 'data_requests' then
    if tg_op = 'INSERT' then
      insert into public.activity (actor, action, target, detail) values (who, 'logged a data request', new.name, new.kind);
    elsif new.status is distinct from old.status then
      insert into public.activity (actor, action, target, detail) values (who, 'closed a data request', new.name, new.status);
    end if;
  end if;
  return new;
end $function$;
