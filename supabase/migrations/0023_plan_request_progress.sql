-- Plan request progress: 5 steps and the final result (23 Dec 2026).
-- Staff move a plan request through: new → contacted → in-progress → offer (Plan sent) → served | not-served.
-- 'closed' stays for a request the client closes.
-- Step times are saved by trigger; Served and Not served need a reply to the client.

alter table public.enquiries add column if not exists contacted_at timestamptz;
alter table public.enquiries add column if not exists in_progress_at timestamptz;
alter table public.enquiries add column if not exists offer_at timestamptz;
alter table public.enquiries add column if not exists served_at timestamptz;
alter table public.enquiries add column if not exists not_served_at timestamptz;
alter table public.enquiries add column if not exists closed_at timestamptz;

-- Older rows: use the last change time for the steps they already passed.
update public.enquiries
   set contacted_at = coalesce(contacted_at, updated_at, created_at)
 where status in ('contacted', 'in-progress', 'closed') and contacted_at is null;
update public.enquiries
   set in_progress_at = coalesce(in_progress_at, updated_at, created_at)
 where status = 'in-progress' and in_progress_at is null;
update public.enquiries
   set closed_at = coalesce(closed_at, updated_at, created_at)
 where status = 'closed' and closed_at is null;

alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries add constraint enquiries_status_check
  check (status in ('new', 'contacted', 'in-progress', 'offer', 'served', 'not-served', 'closed'));

alter table public.enquiries drop constraint if exists enquiries_final_reply_check;
alter table public.enquiries add constraint enquiries_final_reply_check
  check (status not in ('served', 'not-served') or (reply is not null and length(btrim(reply)) > 0));

create or replace function public.enquiries_progress() returns trigger
  language plpgsql set search_path = public as $$
declare
  t timestamptz := now();
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if new.status in ('served', 'not-served') and coalesce(btrim(new.reply), '') = '' then
    raise exception 'Write a reply to the client before you mark Served or Not served.' using errcode = '23514';
  end if;

  if new.status = 'new' then
    new.contacted_at := null; new.in_progress_at := null; new.offer_at := null;
    new.served_at := null; new.not_served_at := null; new.closed_at := null;
  elsif new.status = 'contacted' then
    new.contacted_at := t; new.in_progress_at := null; new.offer_at := null;
    new.served_at := null; new.not_served_at := null; new.closed_at := null;
  elsif new.status = 'in-progress' then
    new.contacted_at := coalesce(new.contacted_at, t); new.in_progress_at := t;
    new.offer_at := null; new.served_at := null; new.not_served_at := null; new.closed_at := null;
  elsif new.status = 'offer' then
    new.contacted_at := coalesce(new.contacted_at, t); new.in_progress_at := coalesce(new.in_progress_at, t);
    new.offer_at := t; new.served_at := null; new.not_served_at := null; new.closed_at := null;
  elsif new.status = 'served' then
    new.contacted_at := coalesce(new.contacted_at, t); new.in_progress_at := coalesce(new.in_progress_at, t);
    new.offer_at := coalesce(new.offer_at, t); new.served_at := t; new.not_served_at := null; new.closed_at := null;
  elsif new.status = 'not-served' then
    new.contacted_at := coalesce(new.contacted_at, t); new.in_progress_at := coalesce(new.in_progress_at, t);
    new.offer_at := coalesce(new.offer_at, t); new.served_at := null; new.not_served_at := t; new.closed_at := null;
  elsif new.status = 'closed' then
    new.contacted_at := coalesce(new.contacted_at, t); new.in_progress_at := coalesce(new.in_progress_at, t);
    new.offer_at := coalesce(new.offer_at, t); new.served_at := null; new.not_served_at := null; new.closed_at := t;
  end if;
  return new;
end $$;

drop trigger if exists enquiries_progress on public.enquiries;
create trigger enquiries_progress before update of status on public.enquiries
  for each row execute function public.enquiries_progress();

-- The client can close an open request only. Served and Not served are final results.
create or replace function public.close_my_enquiry(p_id bigint) returns void
  language plpgsql security definer set search_path = public as $$
begin
  update public.enquiries set status = 'closed', updated_at = now()
   where id = p_id and user_id = auth.uid() and status not in ('closed', 'served', 'not-served');
  if not found then raise exception 'Request not found or already closed.'; end if;
end $$;
grant execute on function public.close_my_enquiry(bigint) to authenticated;

-- Track without an account now also returns the time of each step.
create or replace function public.track_enquiry(p_ref text, p_phone text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'ref', ref, 'kind', kind, 'purpose', purpose, 'destination', destination,
    'travel_month', travel_month, 'status', status, 'reply', reply,
    'replied_at', replied_at, 'created_at', created_at, 'updated_at', updated_at,
    'contacted_at', contacted_at, 'in_progress_at', in_progress_at, 'offer_at', offer_at,
    'served_at', served_at, 'not_served_at', not_served_at, 'closed_at', closed_at)
  from public.enquiries
  where upper(trim(ref)) = upper(trim(coalesce(p_ref, '')))
    and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 7
    and regexp_replace(phone, '\D', '', 'g') = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
  limit 1;
$$;
revoke all on function public.track_enquiry(text, text) from public;
grant execute on function public.track_enquiry(text, text) to anon, authenticated;
