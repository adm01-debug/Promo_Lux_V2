-- E132 (A-148, A-144): o aviso de rotina com erro aponta a rotina que falhou e
-- sai tambem para recusa (4xx), falha de conexao e rotina SQL que falhou.
--
-- chamar_edge passa a guardar o numero do pedido junto do nome da rotina, e o
-- arquivo de respostas liga por esse numero. A ligacao por horario fica so para
-- rotina que ainda chama net.http_* direto.
--
-- Sem nenhuma empresa com o alerta ligado, o aviso vai para os administradores
-- da plataforma.
--
-- Volta atras: reaplicar chamar_edge da 20261227134012 e
-- archive_cron_http_results da 20261203150000 e, depois,
--   DROP TABLE public.cron_http_pedidos;

create table if not exists public.cron_http_pedidos (
  request_id bigint primary key,
  jobid      bigint,
  jobname    text not null,
  created_at timestamptz not null default now()
);

comment on table public.cron_http_pedidos is
  'E132: numero do pedido HTTP de cada rotina agendada (7 dias), para ligar a resposta a quem pediu.';

alter table public.cron_http_pedidos enable row level security;
revoke all on table public.cron_http_pedidos from public, anon, authenticated;
grant select, insert, delete on table public.cron_http_pedidos to service_role;

create or replace function public.chamar_edge(
  nome text,
  corpo jsonb default '{}'::jsonb,
  cabecalhos jsonb default null,  -- null = chave de servico do Vault
  timeout_milliseconds integer default 5000,
  metodo text default 'POST'      -- 'GET' ignora o corpo
)
returns bigint
language plpgsql
set search_path = ''
as $fn$
declare
  v_base text;
  v_url  text;
  v_cabecalhos jsonb := cabecalhos;
  v_pedido bigint;
  v_jobid bigint;
  v_jobname text;
begin
  select rtrim(decrypted_secret, '/') into v_base
    from vault.decrypted_secrets where name = 'SUPABASE_URL';
  if coalesce(v_base, '') = '' then
    return null;
  end if;
  v_url := v_base || '/functions/v1/' || nome;

  if v_cabecalhos is null then
    v_cabecalhos := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
    );
  end if;

  if metodo = 'GET' then
    v_pedido := net.http_get(url := v_url, headers := v_cabecalhos, timeout_milliseconds := timeout_milliseconds);
  else
    v_pedido := net.http_post(url := v_url, body := corpo, headers := v_cabecalhos, timeout_milliseconds := timeout_milliseconds);
  end if;

  -- O registro do pedido nunca pode impedir a rotina de chamar a funcao.
  begin
    -- Dentro do pg_cron, current_query() e o comando da propria rotina.
    select j.jobid, j.jobname into v_jobid, v_jobname
      from cron.job j
     where j.command = current_query()
     order by j.active desc, j.jobid
     limit 1;

    insert into public.cron_http_pedidos (request_id, jobid, jobname)
    values (v_pedido, v_jobid, coalesce(v_jobname, nome))
    on conflict (request_id) do update
      set jobid = excluded.jobid, jobname = excluded.jobname, created_at = now();
  exception when others then
    raise warning 'chamar_edge: pedido % sem registro (%)', v_pedido, sqlerrm;
  end;

  return v_pedido;
end
$fn$;

create or replace function public.archive_cron_http_results()
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_linhas integer := 0;
  v_falha  record;
begin
  if to_regclass('net._http_response') is null then
    raise notice 'pg_net ausente: nada a arquivar';
    return 0;
  end if;

  -- GUARD: cron.job_run_details nao tem indice em start_time e nao pode
  -- receber indice (schema do pg_cron). Nao reescreva esta juncao como
  -- correlacao por linha: volta a custar ~26 s por execucao.
  with resp as materialized (
    select r.id, r.created
    from net._http_response r
    where r.created > now() - interval '60 minutes'
  ),
  janela as (
    select min(created) - interval '10 seconds' as de,
           max(created) + interval '2 seconds'  as ate
    from resp
  ),
  runs as materialized (
    select x.jobid, x.start_time, j.jobname
    from cron.job_run_details x
    join cron.job j on j.jobid = x.jobid
    cross join janela w
    where x.start_time between w.de and w.ate
      -- E132: por horario so quem chama net.http_* sem passar por chamar_edge.
      and j.command ~* 'net\.http_'
  )
  insert into public.cron_http_archive
    (response_id, jobid, jobname, status_code, timed_out, error_msg, response_created)
  select
    r.id,
    case when p.request_id is null then d.jobid else p.jobid end,
    coalesce(p.jobname, d.jobname),
    r.status_code,
    coalesce(r.timed_out, false),
    r.error_msg,
    r.created
  from net._http_response r
  left join public.cron_http_pedidos p on p.request_id = r.id
  left join lateral (
    select x.jobid, x.jobname
    from runs x
    where p.request_id is null
      and x.start_time between r.created - interval '10 seconds' and r.created + interval '2 seconds'
    order by abs(extract(epoch from (x.start_time - r.created)))
    limit 1
  ) d on true
  where r.created > now() - interval '60 minutes'
  on conflict (response_id) do nothing;

  get diagnostics v_linhas = row_count;

  delete from public.cron_http_archive
  where response_created < now() - interval '7 days';
  delete from public.cron_http_pedidos
  where created_at < now() - interval '7 days';

  for v_falha in
    -- Recusa ou erro de HTTP, tempo esgotado e falha de conexao (sem status).
    select 'cron_http_error'::text as kind,
           a.jobname,
           null::bigint as runid,
           interval '1 hour' as silencio,
           'Edge function agendada falhando'::text as titulo,
           format(
             '%s: %s chamada(s) com %s nos ultimos 15 min.',
             coalesce(a.jobname, 'chamada sem rotina identificada'),
             count(*),
             case
               when bool_or(a.timed_out) then 'timeout'
               when max(a.status_code) is null then 'falha de conexao'
               else 'HTTP ' || max(a.status_code)::text
             end
           ) as mensagem,
           jsonb_build_object(
             'status_code', max(a.status_code),
             'timed_out', bool_or(a.timed_out),
             'calls', count(*)
           ) as extra
      from public.cron_http_archive a
     where a.response_created > now() - interval '15 minutes'
       and (a.status_code is null or a.status_code >= 400 or a.timed_out)
     group by a.jobname
    union all
    -- Rotina ativa cuja ultima execucao terminada falhou.
    select 'cron_run_failed',
           j.jobname,
           u.falhou,
           interval '12 hours',
           'Rotina agendada com erro',
           format('%s: a ultima execucao terminou com erro no banco.',
                  coalesce(j.jobname, 'job ' || j.jobid)),
           jsonb_build_object('jobid', j.jobid, 'runid', u.falhou)
      from (
        select d.jobid,
               max(d.runid) filter (where d.status = 'failed')    as falhou,
               max(d.runid) filter (where d.status = 'succeeded') as ok
          from cron.job_run_details d
         group by d.jobid
      ) u
      join cron.job j on j.jobid = u.jobid and j.active
     where u.falhou > coalesce(u.ok, 0)
  loop
    if exists (
      select 1
      from public.notifications n
      where n.metadata->>'kind' = v_falha.kind
        and coalesce(n.metadata->>'jobname', '') = coalesce(v_falha.jobname, '')
        and (n.created_at > now() - v_falha.silencio
             or n.metadata->>'runid' = v_falha.runid::text)
    ) then
      continue;
    end if;

    insert into public.notifications (user_id, organization_id, type, title, message, metadata)
    select d.user_id,
           d.organization_id,
           'system',
           v_falha.titulo,
           v_falha.mensagem,
           v_falha.extra || jsonb_build_object('kind', v_falha.kind, 'jobname', v_falha.jobname)
    from (
      select m.user_id, m.organization_id
        from public.api_latency_alert_settings s
        join public.organization_members m
          on m.organization_id = s.organization_id and m.role = 'admin'
       where s.enabled
      union all
      select ur.user_id, v.organization_id
        from public.user_roles ur
       cross join lateral (
         select m.organization_id
           from public.organization_members m
          where m.user_id = ur.user_id and m.deleted_at is null and m.scim_active
          order by m.created_at
          limit 1
       ) v
       where ur.role = 'admin'
         and not exists (select 1 from public.api_latency_alert_settings where enabled)
    ) d;
  end loop;

  return v_linhas;
end
$function$;

comment on function public.archive_cron_http_results() is
  'Copia net._http_response para cron_http_archive (7 dias), liga a resposta a rotina pelo numero do pedido (por horario so quem chama net.http_* direto) e avisa 4xx/5xx, timeout, falha de conexao e rotina SQL com erro.';
