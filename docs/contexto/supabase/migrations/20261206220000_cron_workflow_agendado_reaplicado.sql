-- ---------------------------------------------------------------------------
-- Reaplica o cron do workflow agendado (item 22 — correcao de 2026-12-06)
-- ---------------------------------------------------------------------------
-- MEDIDO EM PRODUCAO: `pg_cron`, `vault`, o secret SUPABASE_SERVICE_ROLE_KEY e
-- `net.http_post` existem, 48 jobs rodam normalmente — e o job
-- `workflow-engine-scheduled-30min` NAO existe. A migration `20261206010000`
-- passou por todo o caminho de sucesso e terminou sem criar o job, entao os
-- workflows marcados como "ativo" continuaram sem rodar sozinhos: o botao
-- Executar era a unica porta, exatamente o bug que o item 22 fechava.
--
-- Aqui a criacao e conferida por FALHA, nao por notice: se o job nao existir ao
-- fim do bloco, a migration aborta. Um cron que "deu certo" sem existir e pior
-- que erro visivel, porque a tela continua dizendo que a automacao esta ligada.
--
-- EXCECAO — as PRE-CONDICOES (pg_cron, vault, secret, net.http_post) nao
-- abortam: num banco de preview/replay limpo elas nunca existem, e derrubar a
-- migration ali impede a CI de validar TODO o resto do schema. Quando faltar
-- pre-condicao, o bloco avisa por notice e nao agenda. Em producao as quatro
-- estao presentes (medido: 48 jobs rodando), entao la o caminho e o estrito e
-- o job ou existe ativo ou a migration falha.
--
-- Idempotente: remove qualquer versao anterior antes de recriar, entao rodar
-- de novo (replay do zero ou reaplicacao) nao duplica o job.
-- ---------------------------------------------------------------------------

do $$
declare
  v_job bigint;
  v_existe boolean;
begin
  -- Pre-condicoes: avisam e saem, nunca abortam (ver cabecalho).
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: workflow-engine-scheduled-30min nao agendado aqui';
    return;
  end if;

  if not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'schema vault ausente: workflow-engine-scheduled-30min nao agendado aqui';
    return;
  end if;

  if not exists (
    select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'
  ) then
    raise notice 'secret SUPABASE_SERVICE_ROLE_KEY ausente: workflow-engine-scheduled-30min nao agendado aqui';
    return;
  end if;

  -- `net` cresce por sobrecarga entre versoes (com e sem `content_type`).
  -- `to_regprocedure` com a assinatura exata devolve nulo em alguns desses
  -- casos — o catalogo por nome de funcao nao tem esse furo.
  if not exists (
    select 1 from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'net' and p.proname = 'http_post'
  ) then
    raise notice 'net.http_post ausente: workflow-engine-scheduled-30min nao agendado aqui';
    return;
  end if;

  for v_job in
    select jobid from cron.job
     where jobname = 'workflow-engine-scheduled-30min'
        or command ilike '%workflow-engine%run-scheduled%'
  loop
    perform cron.unschedule(v_job);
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

  select exists (
    select 1 from cron.job
     where jobid = v_job
       and jobname = 'workflow-engine-scheduled-30min'
       and active
  ) into v_existe;

  if not v_existe then
    raise exception 'workflow-engine-scheduled-30min nao ficou ativo (jobid %)', v_job;
  end if;

  raise notice 'workflow-engine-scheduled-30min ativo (jobid %)', v_job;
end $$
