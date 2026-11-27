-- Reviews can be about one trip (topic = tour slug).
alter table public.reviews add column if not exists topic text check (char_length(topic) <= 80);
grant select (topic) on public.reviews to anon;
create index if not exists reviews_topic_idx on public.reviews (topic) where status = 'approved';
