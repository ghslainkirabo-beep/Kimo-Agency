-- Account requests and progress tracking (16 Dec 2026).
-- 1. A request sent from a jobseeker account is linked to that account (user_id), so the
--    person can follow its progress and read the staff reply in "My requests" / "Messages".
-- 2. Signed-in people can create their own enquiry (this also fixes InsidePlan, which used
--    a column "source" that did not exist and had no insert policy).
-- 3. A person can close their own request with close_my_enquiry(id).
-- 4. staff_positions_open() now also returns each position's tools (rights), so the admin
--    can see what every position can do. Positions get distinct tool sets.
alter table public.enquiries add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.enquiries add column if not exists source text not null default 'website';
alter table public.enquiries add column if not exists reply text;
alter table public.enquiries add column if not exists replied_at timestamptz;
alter table public.enquiries add column if not exists replied_by text;
create index if not exists enquiries_user_idx on public.enquiries (user_id, created_at desc);

drop policy if exists "own enquiries: read" on public.enquiries;
create policy "own enquiries: read" on public.enquiries for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "own enquiries: create" on public.enquiries;
create policy "own enquiries: create" on public.enquiries for insert to authenticated
  with check (user_id = (select auth.uid()) and consent_at is not null
    and char_length(name) between 1 and 120 and char_length(phone) between 5 and 40);

revoke all on function public.close_my_enquiry(bigint) from public;
create or replace function public.close_my_enquiry(p_id bigint) returns void
  language plpgsql security definer set search_path = public as $$
begin
  update public.enquiries set status = 'closed', updated_at = now()
   where id = p_id and user_id = auth.uid() and status <> 'closed';
  if not found then raise exception 'Request not found or already closed.'; end if;
end $$;
grant execute on function public.close_my_enquiry(bigint) to authenticated;

create or replace function public.staff_positions_open() returns jsonb
  language sql stable security definer set search_path = public as
$$ select coalesce(jsonb_agg(jsonb_build_object('id', id, 'label', label, 'rights', rights) order by builtin desc, label), '[]'::jsonb) from public.staff_positions $$;
grant execute on function public.staff_positions_open() to authenticated;

-- One distinct tool set for each position.
update public.staff_positions set rights = array['overview', 'radar', 'tools', 'data', 'activity', 'team', 'pins'] where id = 'it_lead';
update public.staff_positions set rights = array['overview', 'radar', 'tools', 'activity', 'applications'] where id = 'it_assistant';
update public.staff_positions set rights = array['overview', 'followups', 'enquiries', 'applications', 'tools'] where id = 'call_center';
update public.staff_positions set rights = array['overview', 'radar', 'enquiries', 'followups', 'tools'] where id = 'receptionist';
