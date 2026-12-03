CREATE OR REPLACE FUNCTION public.company_analytics_summary(_org_id uuid)
 RETURNS TABLE(total_companies bigint, enriched_companies bigint, enriched_pct numeric, avg_ipc numeric, with_email bigint, with_phone bigint, with_website bigint, top_sector text)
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
  with base as (
    select c.enriched, c.ipc_score, c.email, c.phone, c.website, c.sector
    from public.companies c
    where c.organization_id = _org_id
      and c.deleted_at is null
  ),
  agg as (
    select
      count(*) as total,
      count(*) filter (where b.enriched) as enriched,
      avg(b.ipc_score) as avg_ipc,
      count(*) filter (where b.email is not null and btrim(b.email) <> '') as with_email,
      count(*) filter (where b.phone is not null and btrim(b.phone) <> '') as with_phone,
      count(*) filter (where b.website is not null and btrim(b.website) <> '') as with_website
    from base b
  ),
  top as (
    select coalesce(b.sector, 'Outros') as sector
    from base b
    group by 1
    order by count(*) desc, 1 asc
    limit 1
  )
  select
    a.total,
    a.enriched,
    round(100.0 * a.enriched / nullif(a.total, 0), 1),
    round(a.avg_ipc, 1),
    a.with_email,
    a.with_phone,
    a.with_website,
    (select t.sector from top t)
  from agg a;
end;
$function$
