CREATE OR REPLACE FUNCTION public.prune_circuit_breaker_snapshots(_retention_days integer DEFAULT 30)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_count integer := 0;
begin
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Acesso negado: requer papel de administrador';
  end if;

  if _retention_days is null or _retention_days < 1 then
    raise exception 'retencao invalida: % (minimo 1 dia)', _retention_days;
  end if;

  with del as (
    delete from public.circuit_breaker_snapshots
    where captured_at < now() - make_interval(days => _retention_days)
    returning 1
  )
  select count(*) into v_count from del;

  return v_count;
end;
$function$
