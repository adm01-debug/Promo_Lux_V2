-- ---------------------------------------------------------------------------
-- Execucao agendada dos workflows (reverificacao 2026-12-05, item 22)
-- ---------------------------------------------------------------------------
-- Medido em producao: 4 workflows, 2 deles `status = 'active'`
-- ("Prospecção SP — Brindes tech Q3" e "Reativação leads frios 2024"), com
-- `last_run_at` de julho e agosto. Nada no repositorio disparava workflow por
-- agenda: a unica porta de execucao era a action "run" do `workflow-engine`,
-- que exige o JWT de um usuario — o botao "Executar". Resultado: a pessoa
-- trocava o status para "ativo" acreditando que a automacao passaria a rodar
-- sozinha, e ela nunca rodava.
--
-- A correcao nao cria um segundo motor: `workflow-engine` passou a expor a
-- action `run-scheduled`, que reusa exatamente a funcao `executarWorkflow` do
-- run manual (mesmo claim com lease, mesmas fases, mesmos passos de acao e
-- mesmas notificacoes). O cron so decide quais workflows estao prontos:
--   * `status = 'active'` e `deleted_at is null`;
--   * sem run vivo (o indice `uq_workflow_runs_one_active` recusaria o insert);
--   * fora da janela de espera `config.schedule_minutes` (padrao 360 min).
-- Sem a janela, todo workflow ativo rodaria de hora em hora no mesmo minuto e
-- pagaria chamadas ao Google Maps sem razao.
--
-- A cada 30 min e nao de minuto em minuto porque um run completo (scrape,
-- enriquecimento, pontuacao e passos) leva minutos; o limite por invocacao e 5
-- workflows (`limit`), e o resto espera o proximo ciclo.
--
-- A chave e resolvida em tempo de execucao do job (subquery no vault), como
-- nos demais crons de 20261121190000: o replay do zero aplica sem erro e o job
-- so passa a autenticar quando o secret existir. A action rejeita quem nao
-- apresenta credencial de servico (`isCronAuthorized`), entao o cron precisa do
-- service role.
-- ---------------------------------------------------------------------------

do $$
declare
  v_job bigint;
  r record;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: workflow-engine-scheduled-30min nao agendado';
    return;
  end if;

  if not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'schema vault ausente: workflow-engine-scheduled-30min nao agendado';
    return;
  end if;

  -- pg_net pode chegar como extensao de outro schema: o que importa e o
  -- `net.http_post` existir quando o job rodar.
  if to_regprocedure('net.http_post(text, jsonb, jsonb, jsonb, integer)') is null then
    raise notice 'net.http_post ausente: workflow-engine-scheduled-30min nao agendado';
    return;
  end if;

  if not exists (select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY') then
    raise notice 'secret SUPABASE_SERVICE_ROLE_KEY ausente: workflow-engine-scheduled-30min nao agendado';
    return;
  end if;

  for r in select jobid from cron.job where command ilike '%workflow-engine%run-scheduled%' loop
    perform cron.unschedule(r.jobid);
  end loop;

  v_job := cron.schedule(
    'workflow-engine-scheduled-30min',
    '13,43 * * * *',
    $job$
      select net.http_post(
        url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/workflow-engine?action=run-scheduled&limit=5',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
        ),
        body := jsonb_build_object('trigger', 'cron', 'at', now()),
        timeout_milliseconds := 120000
      );
    $job$
  );

  raise notice 'workflow-engine-scheduled-30min agendado (jobid %)', v_job;
end $$;
