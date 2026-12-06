-- ---------------------------------------------------------------------------
-- Sincronizacao recorrente do espelho (Singu e Departamento Pessoal)
-- ---------------------------------------------------------------------------
-- A function `sync-espelho` copia fornecedores, transportadoras, contatos e
-- colaboradores das origens para as tabelas `mirror_*`. Ate aqui ela so rodava
-- sob demanda: sem invocador recorrente, o espelho envelhecia e a tela de
-- cadastros mostrava dado congelado no dia em que alguem rodou o sync a mao.
--
-- Este job dispara a cada 6 horas. Nao e mais frequente porque a origem muda
-- pouco (fornecedor e transportadora sao cadastro, nao operacao) e cada ciclo
-- le a origem inteira.
--
-- Todos os pre-requisitos sao checados antes de agendar. No replay do zero o
-- Vault esta vazio, a function nao existe e as tabelas do espelho podem nao ter
-- sido criadas: em qualquer desses casos o job NAO e agendado, em vez de nascer
-- quebrando a cada 6 horas com 401/404. Quando as pecas chegam, basta reexecutar
-- a migration (ela e idempotente pelo nome do job).
--
-- A chave NAO esta versionada: o job resolve o valor em tempo de execucao em
-- `vault.decrypted_secrets` (mesmo padrao de `20261121190000_version_crons_with_vault_key.sql`).
-- ---------------------------------------------------------------------------

do $$
declare
  v_job bigint;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron ausente: sync-espelho-6h nao agendado';
    return;
  end if;

  if not exists (select 1 from pg_namespace where nspname = 'vault') then
    raise notice 'schema vault ausente: sync-espelho-6h nao agendado';
    return;
  end if;

  if to_regclass('public.mirror_origins') is null then
    raise notice 'tabelas mirror_* ausentes: sync-espelho-6h nao agendado';
    return;
  end if;

  if not exists (
    select 1 from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'
  ) then
    raise notice 'secret SUPABASE_SERVICE_ROLE_KEY ausente: sync-espelho-6h nao agendado';
    return;
  end if;

  begin
    perform cron.unschedule('sync-espelho-6h');
  exception
    when others then
      null; -- job ainda nao existia
  end;

  v_job := cron.schedule(
    'sync-espelho-6h',
    '17 */6 * * *',
    $cron$
    select net.http_post(
      url := 'https://pttzwlbidamibjssqiqb.supabase.co/functions/v1/sync-espelho',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        -- `apikey` e `Authorization` juntos: e o padrao dos outros 47 crons do
        -- repo. Só o Bearer faz o gateway recusar antes de chegar na function.
        'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY'),
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'SUPABASE_SERVICE_ROLE_KEY')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000
    );
    $cron$
  );

  raise notice 'sync-espelho-6h agendado (job %)', v_job;
end
$$;