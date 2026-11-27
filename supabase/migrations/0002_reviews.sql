-- Reviews: anyone may submit (always 'pending'); the public sees only 'approved'.
-- Staff approve by setting status = 'approved' in Supabase (Table Editor → reviews).
create table if not exists public.reviews (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 1 and 80),
  country     text check (char_length(country) <= 60),
  service     text not null check (service in ('study','work','visa','flight','tour','other')),
  rating      smallint not null check (rating between 1 and 5),
  body        text not null check (char_length(body) between 20 and 1200),
  phone       text check (char_length(phone) <= 40),
  consent_at  timestamptz not null,
  status      text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at  timestamptz not null default now()
);
alter table public.reviews enable row level security;
create policy "website can submit reviews" on public.reviews for insert to anon with check (status = 'pending' and consent_at is not null);
create policy "public reads approved reviews" on public.reviews for select to anon using (status = 'approved');
revoke update, delete on public.reviews from anon;
revoke select on public.reviews from anon;
grant select (id, name, country, service, rating, body, created_at, status) on public.reviews to anon;
