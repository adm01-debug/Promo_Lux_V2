CREATE OR REPLACE FUNCTION public.reenfileirar_enriquecimento(p_dias integer DEFAULT 90, p_limite integer DEFAULT 200)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_total integer;
begin
  with alvo as (
    select distinct regexp_replace(c.cnpj, '\D', '', 'g') as cnpj_limpo
    from public.companies c
    where c.deleted_at is null
      and c.cnpj is not null
      and length(regexp_replace(c.cnpj, '\D', '', 'g')) = 14
      and (
        coalesce(c.enriched, false) = false
        or c.updated_at < now() - make_interval(days => greatest(p_dias, 1))
      )
      and not exists (
        select 1
        from public.cnpj_enrich_queue q
        where q.cnpj = regexp_replace(c.cnpj, '\D', '', 'g')
          and q.status in ('pending', 'processing')
      )
    limit greatest(p_limite, 1)
  ), inseridos as (
    insert into public.cnpj_enrich_queue (cnpj, status, source)
    select a.cnpj_limpo, 'pending', 'refresh-automatico'
    from alvo a
    returning 1
  )
  select count(*) into v_total from inseridos;

  return v_total;
end;
$function$
