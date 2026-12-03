CREATE OR REPLACE FUNCTION public.company_ipc_distribution(_org_id uuid)
 RETURNS TABLE(bucket text, bucket_pos integer, total bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if _org_id is null then
    raise exception 'org_id obrigatorio' using errcode = '22023';
  end if;
  if not public.is_org_member(_org_id, auth.uid()) then
    raise exception 'sem permissao na organizacao' using errcode = '42501';
  end if;

  return query
  with buckets(bucket, bucket_pos, low, high) as (
    values
      ('90-100', 1, 90, 100),
      ('75-89',  2, 75, 89),
      ('60-74',  3, 60, 74),
      ('< 60',   4, 0, 59)
  ),
  base as (
    select coalesce(c.ipc_score, 0) as score
    from public.companies c
    where c.organization_id = _org_id
      and c.deleted_at is null
  )
  select
    b.bucket,
    b.bucket_pos,
    count(x.score)
  from buckets b
  left join base x on x.score >= b.low and x.score <= b.high
  group by b.bucket, b.bucket_pos
  order by b.bucket_pos;
end;
$function$
