-- Public certificate verification (read-only)

create or replace function public.get_certificate_for_verification(p_code text)
returns table (
  verification_code text,
  issued_at timestamptz,
  course_title text,
  certificate_html text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_code is null or length(p_code) < 12 then
    return;
  end if;

  return query
  select
    c.verification_code,
    c.issued_at,
    coalesce(crs.title, 'YouTube Playlist Course') as course_title,
    c.certificate_html
  from public.certificates c
  join public.courses crs on crs.id = c.course_id
  where c.verification_code = p_code
  limit 1;
end;
$$;

grant execute on function public.get_certificate_for_verification(text) to anon, authenticated;

