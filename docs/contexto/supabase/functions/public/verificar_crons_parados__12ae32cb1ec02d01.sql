CREATE OR REPLACE FUNCTION public.verificar_crons_parados()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_job       record;
  v_ultima    timestamptz;
  v_ultimas   jsonb;
  v_limite    integer;
  v_org       uuid;
  v_admin     uuid;
  v_avisos    integer := 0;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    return 0;
  end if;

  -- GUARD: cron.job_run_details nao tem indice em jobid e o schema do pg_cron nao
  -- recebe indice. Uma consulta por job custava 51 varreduras sequenciais de
  -- ~258 MB (~5,6 s por execucao); agregar tudo numa passada custa uma so.
  -- Nao volte a mover esta agregacao para dentro do laco.
  select coalesce(jsonb_object_agg(d.jobid::text, d.ultima), jsonb_build_object())
    into v_ultimas
  from (
    select jobid, max(start_time) as ultima
    from cron.job_run_details
    group by jobid
  ) d;

  for v_job in
    select j.jobid,
           j.jobname,
           j.schedule,
           e.intervalo_minutos,
           e.tolerancia_minutos
    from cron.job j
    left join public.cron_job_esperado e
      on e.jobname = j.jobname and e.ativo
    -- O proprio vigia e ignorado: ele so passa a ter execucao na hora
    -- seguinte ao agendamento, e acusar a si mesmo no primeiro ciclo geraria
    -- um aviso falso garantido em toda instalacao nova.
    where j.active and j.jobname is distinct from 'crons-parados-horario'
  loop
    -- E037: sem cadastro o limite caia no piso de 120 min, e todo job de hora
    -- fixa (diario, semanal, mensal) era acusado de parado.
    if v_job.intervalo_minutos is null
       and split_part(v_job.schedule, ' ', 2) <> '*'
       and v_job.schedule not like '%second%' then
      raise warning 'cron %: sem intervalo cadastrado (schedule %); nao avaliado',
        coalesce(v_job.jobname, 'job ' || v_job.jobid), v_job.schedule;
      continue;
    end if;

    v_limite := greatest(
      coalesce(v_job.intervalo_minutos * 3, 0),
      coalesce(v_job.tolerancia_minutos, 120),
      120
    );

    v_ultima := (v_ultimas ->> v_job.jobid::text)::timestamptz;

    -- Sem historico nenhum: o job nunca completou uma execucao.
    if v_ultima is not null and now() - v_ultima < make_interval(mins => v_limite) then
      continue;
    end if;

    if exists (
      select 1
      from public.notifications n
      where n.metadata->>'kind' = 'cron_parado'
        and coalesce(n.metadata->>'jobname', '') = coalesce(v_job.jobname, '')
        and n.created_at > now() - interval '12 hours'
    ) then
      continue;
    end if;

    for v_org in
      select organization_id from public.api_latency_alert_settings where enabled
    loop
      for v_admin in
        select user_id from public.organization_members
        where organization_id = v_org and role = 'admin'
      loop
        insert into public.notifications (user_id, organization_id, type, title, message, metadata)
        values (
          v_admin,
          v_org,
          'system',
          'Rotina agendada parou de rodar',
          format(
            '%s nao roda ha %s. O esperado era a cada %s min. Sem execucao nova o sistema nao avisa nada - verifique se o agendamento ainda existe.',
            coalesce(v_job.jobname, 'job ' || v_job.jobid),
            case
              when v_ultima is null then 'nenhuma execucao registrada'
              else age(now(), v_ultima)::text
            end,
            coalesce(v_job.intervalo_minutos::text, v_job.schedule)
          ),
          jsonb_build_object(
            'kind', 'cron_parado',
            'jobid', v_job.jobid,
            'jobname', v_job.jobname,
            'schedule', v_job.schedule,
            'ultima_execucao', v_ultima,
            'limite_minutos', v_limite
          )
        );
        v_avisos := v_avisos + 1;
      end loop;
    end loop;
  end loop;

  return v_avisos;
end
$function$
