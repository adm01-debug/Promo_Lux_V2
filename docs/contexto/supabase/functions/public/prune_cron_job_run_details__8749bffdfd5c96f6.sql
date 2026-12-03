CREATE OR REPLACE FUNCTION public.prune_cron_job_run_details(_retention_days integer DEFAULT 30, _batch integer DEFAULT 20000)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_total integer := 0;
  v_batch integer := 0;
begin
  -- Guarda: cron nao tem auth.uid(), mas se alguem chamar pela API REST com
  -- papel de usuario a funcao nao pode servir de ferramenta de limpeza.
  if auth.uid() is not null and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Acesso negado: requer papel de administrador';
  end if;

  if _retention_days is null or _retention_days < 1 then
    raise exception 'retencao invalida: % (minimo 1 dia)', _retention_days;
  end if;

  if _batch is null or _batch < 1 or _batch > 200000 then
    raise exception 'lote invalido: % (entre 1 e 200000)', _batch;
  end if;

  loop
    delete from cron.job_run_details
    where runid in (
      select runid
      from cron.job_run_details
      where start_time < now() - make_interval(days => _retention_days)
      limit _batch
    );
    get diagnostics v_batch = row_count;
    v_total := v_total + v_batch;
    exit when v_batch < _batch;
  end loop;

  return v_total;
end;
$function$
