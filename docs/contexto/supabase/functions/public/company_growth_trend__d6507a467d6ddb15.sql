CREATE OR REPLACE FUNCTION public.company_growth_trend(_org_id uuid, _months integer DEFAULT 6)
 RETURNS TABLE(month_start date, new_companies bigint, enriched_companies bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_months integer;
begin
  if _org_id is null then
    raise exception 'org_id obrigatorio' using errcode = '22023';
  end if;
  if not public.is_org_member(_org_id, auth.uid()) then
    raise exception 'sem permissao na organizacao' using errcode = '42501';
  end if;

  v_months := least(greatest(coalesce(_months, 6), 1), 24);

  return query
  with bounds as (
    select (date_trunc('month', now()) - make_interval(months => v_months - 1))::date as first_month
  ),
  series as (
    select (generate_series(b.first_month::timestamp,
                            date_trunc('month', now()),
                            interval '1 month'))::date as month_start
    from bounds b
  ),
  base as (
    select date_trunc('month', c.created_at)::date as month_start, c.enriched
    from public.companies c, bounds b
    where c.organization_id = _org_id
      and c.deleted_at is null
      and c.created_at >= b.first_month
  )
  select
    s.month_start,
    count(b.month_start),
    count(b.month_start) filter (where b.enriched)
  from series s
  left join base b on b.month_start = s.month_start
  group by s.month_start
  order by s.month_start;
end;
$function$
