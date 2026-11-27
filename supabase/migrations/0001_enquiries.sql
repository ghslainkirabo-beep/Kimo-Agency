-- KIMO SAFARIS · website enquiries
-- The website's public (publishable) key may INSERT a row but can never read,
-- change or delete one. Staff read them from the back office with their own login.

create table if not exists public.enquiries (
  id           bigint generated always as identity primary key,
  ref          text not null unique,
  kind         text not null check (kind in ('plan','flight','contact','safety-report')),
  purpose      text,
  destination  text,
  travel_month text,
  name         text not null,
  phone        text not null,
  email        text,
  contact_via  text,
  message      text,
  details      jsonb,
  consent_at   timestamptz not null,
  status       text not null default 'new' check (status in ('new','contacted','in-progress','closed')),
  created_at   timestamptz not null default now()
);

alter table public.enquiries enable row level security;

drop policy if exists "website can add enquiries" on public.enquiries;
create policy "website can add enquiries"
  on public.enquiries for insert
  to anon
  with check (consent_at is not null and char_length(name) between 1 and 120 and char_length(phone) between 5 and 40);

-- No select / update / delete policy for anon: rows are invisible to the public key.
revoke select, update, delete on public.enquiries from anon;
