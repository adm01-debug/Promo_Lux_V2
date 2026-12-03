CREATE OR REPLACE FUNCTION public.company_sector_distribution(_org_id uuid, _limit integer DEFAULT 6)
 RETURNS TABLE(sector text, total bigint, pct numeric)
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

  v_limit := least(greatest(coalesce(_limit, 6), 1), 50);

  return query
  with base as (
    select coalesce(c.sector, 'Outros') as sector
    from public.companies c
    where c.organization_id = _org_id
      and c.deleted_at is null
  ),
  totals as (
    select count(*) as grand_total from base
  )
  select
    b.sector,
    count(*),
    round(100.0 * count(*) / nullif(t.grand_total, 0), 0)
  from base b, totals t
  group by b.sector, t.grand_total
  order by count(*) desc, b.sector asc
  limit v_limit;
end;
$function$
