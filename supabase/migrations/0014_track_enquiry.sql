-- Track a request without an account (17 Dec 2026).
-- A visitor types the KIMO reference and the phone number used on the request.
-- The function returns only status, reply and basic request details when both match.
-- It never returns the phone, email, name or message, and anonymous visitors cannot read the table.
create or replace function public.track_enquiry(p_ref text, p_phone text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'ref', ref, 'kind', kind, 'purpose', purpose, 'destination', destination,
    'travel_month', travel_month, 'status', status, 'reply', reply,
    'replied_at', replied_at, 'created_at', created_at, 'updated_at', updated_at)
  from public.enquiries
  where upper(trim(ref)) = upper(trim(coalesce(p_ref, '')))
    and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 7
    and regexp_replace(phone, '\D', '', 'g') = regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')
  limit 1;
$$;
revoke all on function public.track_enquiry(text, text) from public;
grant execute on function public.track_enquiry(text, text) to anon, authenticated;
