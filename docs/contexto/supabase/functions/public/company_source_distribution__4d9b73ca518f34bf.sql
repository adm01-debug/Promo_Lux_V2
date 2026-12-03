CREATE OR REPLACE FUNCTION public.company_source_distribution(_org_id uuid, _limit integer DEFAULT 7)
 RETURNS TABLE(source text, total bigint, enriched bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_limit integer;
begin
  if _org_id is null then
    raise exception 'org_id obrigatorio' using errcode = '22023';
  end if;
  if not public.is_org_member(_org_id, auth.uid()) then
    raise exception 'sem permissao na organizacao' using errcode = '42501';
  end if;

  v_limit := least(greatest(coalesce(_limit, 7), 1), 50);

  return query
  select
    coalesce(c.source, 'manual') as source,
    count(*),
    count(*) filter (where c.enriched)
  from public.companies c
  where c.organization_id = _org_id
    and c.deleted_at is null
  group by 1
  order by count(*) desc, 1 asc
  limit v_limit;
end;
$function$
