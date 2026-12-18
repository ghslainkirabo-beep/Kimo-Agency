-- Notifications for jobseekers (18 Dec 2026).
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'status',
  title text not null,
  body text,
  ref text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
drop policy if exists "own notifications: read" on public.notifications;
create policy "own notifications: read" on public.notifications for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "own notifications: change" on public.notifications;
create policy "own notifications: change" on public.notifications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "staff create notifications" on public.notifications;
create policy "staff create notifications" on public.notifications for insert to authenticated with check (public.is_staff());
revoke all on public.notifications from anon;
