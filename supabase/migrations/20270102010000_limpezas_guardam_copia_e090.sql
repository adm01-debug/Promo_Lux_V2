-- E090: nenhuma limpeza automatica apaga sem antes guardar copia.
--
-- Rotinas ativas que apagavam sem copia (medido em producao em 2027-01-02):
--   * daily-rate-limit-retention       -> DESLIGADA. As janelas de limite somam
--     poucas linhas e o limitador nao depende da limpeza (compara a data).
--   * prune-cron-job-run-details-daily -> continua (o vigia de rotinas varre a
--     tabela inteira a cada poucos minutos), mas copia antes de apagar.
--   * cron-http-archive-10min          -> continua tirando da tabela quente o que
--     passou de 7 dias, agora com copia (gatilho).
-- O mesmo gatilho cobre as limpezas automaticas que rodam fora do cron (limite
-- por organizacao, cache da Apollo, estado de OAuth, assinatura de push, vinculo
-- de agenda, chave de idempotencia).
--
-- O arquivo so cresce: a API nao tem INSERT, UPDATE nem DELETE nele.

CREATE TABLE IF NOT EXISTS public.arquivo_de_linhas (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tabela       text        NOT NULL,
  linha        jsonb       NOT NULL,
  arquivado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS arquivo_de_linhas_tabela_idx
  ON public.arquivo_de_linhas (tabela, arquivado_em);

-- O texto do comando de uma rotina se repete em toda execucao: guardado uma vez.
CREATE TABLE IF NOT EXISTS public.arquivo_de_comandos (
  comando_md5  text        PRIMARY KEY,
  comando      text        NOT NULL,
  arquivado_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.arquivo_de_linhas   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.arquivo_de_comandos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.arquivo_de_linhas, public.arquivo_de_comandos
  FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.arquivo_de_linhas TO service_role;
GRANT SELECT ON public.arquivo_de_comandos TO service_role;

DROP POLICY IF EXISTS arquivo_de_linhas_leitura_servico ON public.arquivo_de_linhas;
CREATE POLICY arquivo_de_linhas_leitura_servico ON public.arquivo_de_linhas
  FOR SELECT TO service_role USING (true);
DROP POLICY IF EXISTS arquivo_de_comandos_leitura_servico ON public.arquivo_de_comandos;
CREATE POLICY arquivo_de_comandos_leitura_servico ON public.arquivo_de_comandos
  FOR SELECT TO service_role USING (true);

-- SECURITY DEFINER sem checagem de papel: so roda como gatilho (nao e chamavel
-- pela API) e precisa gravar mesmo quando quem apaga e a sessao do usuario.
CREATE OR REPLACE FUNCTION public.arquivar_linhas_apagadas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.arquivo_de_linhas (tabela, linha)
  SELECT TG_TABLE_NAME, to_jsonb(a) FROM apagadas a;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.arquivar_linhas_apagadas() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'auth_rate_limits', 'api_rate_limits', 'api_org_rate_limits',
    'oracle_rate_limits', 'org_function_rate_limits',
    'cron_http_archive', 'cron_http_pedidos',
    'apollo_search_cache', 'idempotency_keys', 'oauth_state_nonces',
    'push_subscriptions', 'deal_task_calendar_links'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS arquivar_antes_de_sumir ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER arquivar_antes_de_sumir AFTER DELETE ON public.%I '
      'REFERENCING OLD TABLE AS apagadas FOR EACH STATEMENT '
      'EXECUTE FUNCTION public.arquivar_linhas_apagadas()', t);
  END LOOP;
END $$;

-- cron.job_run_details e do pg_cron (nao recebe gatilho): a copia vai no proprio
-- comando que apaga. Copia e exclusao sao uma instrucao so: falhou, nada some.
CREATE OR REPLACE FUNCTION public.prune_cron_job_run_details(_retention_days integer DEFAULT 30, _batch integer DEFAULT 20000)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
    with apagadas as (
      delete from cron.job_run_details
      where runid in (
        select runid
        from cron.job_run_details
        where start_time < now() - make_interval(days => _retention_days)
        limit _batch
      )
      returning *
    ),
    comandos as (
      insert into public.arquivo_de_comandos (comando_md5, comando)
      select distinct md5(a.command), a.command from apagadas a where a.command is not null
      on conflict (comando_md5) do nothing
    )
    insert into public.arquivo_de_linhas (tabela, linha)
    select 'cron.job_run_details',
           (to_jsonb(a) - 'command') || jsonb_build_object('comando_md5', md5(a.command))
    from apagadas a;

    get diagnostics v_batch = row_count;
    v_total := v_total + v_batch;
    exit when v_batch < _batch;
  end loop;

  return v_total;
end;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.alter_job(j.jobid, active := false)
    FROM cron.job j WHERE j.jobname = 'daily-rate-limit-retention';
  END IF;
END $$;
