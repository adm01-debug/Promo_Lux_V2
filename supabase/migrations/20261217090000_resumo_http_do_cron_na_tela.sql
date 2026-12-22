-- `public.cron_http_archive` guarda 7 dias do resultado HTTP de toda edge
-- function chamada pelo cron (ver 20261125123000). São ~85 mil linhas em
-- produção e nenhuma tela as lê: hoje a única saída do arquivo é a notificação
-- de 5xx/timeout, com dedupe de 1 h por jobname — quem quiser saber *qual*
-- rotina está quebrando e desde quando precisa abrir o banco.
--
-- Esta função devolve o resumo por rotina na janela pedida, para a tela de
-- Monitoramento. A tabela é de infraestrutura (RLS ligada, sem policy e sem
-- grant para authenticated, de propósito), por isso a leitura sai por função
-- SECURITY DEFINER com a mesma porteira das demais rotas de operação:
-- `public.assert_service_or_admin()` (service_role, cron ou admin — de
-- plataforma ou de organização). Nenhuma escrita.

CREATE OR REPLACE FUNCTION public.cron_http_resumo(p_horas integer DEFAULT 24)
RETURNS TABLE (
  jobname        text,
  chamadas       bigint,
  falhas         bigint,
  timeouts       bigint,
  ultimo_status  integer,
  ultimo_erro    text,
  ultima_chamada timestamptz,
  ultima_falha   timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  -- 1 h a 7 dias: acima disso não há dado (o arquivo poda em 7 dias).
  v_horas integer := least(greatest(coalesce(p_horas, 24), 1), 168);
  v_desde timestamptz;
BEGIN
  PERFORM public.assert_service_or_admin();
  v_desde := now() - make_interval(hours => v_horas);

  RETURN QUERY
  WITH janela AS (
    SELECT a.jobname,
           a.status_code,
           a.timed_out,
           a.error_msg,
           a.response_created,
           (a.status_code IS NULL OR a.status_code >= 400 OR a.timed_out) AS falhou
      FROM public.cron_http_archive a
     WHERE a.response_created >= v_desde
  )
  SELECT COALESCE(j.jobname, '(sem rotina)')::text,
         COUNT(*)::bigint,
         COUNT(*) FILTER (WHERE j.falhou)::bigint,
         COUNT(*) FILTER (WHERE j.timed_out)::bigint,
         (ARRAY_AGG(j.status_code ORDER BY j.response_created DESC))[1],
         (ARRAY_AGG(j.error_msg ORDER BY j.response_created DESC)
            FILTER (WHERE j.error_msg IS NOT NULL))[1],
         MAX(j.response_created),
         MAX(j.response_created) FILTER (WHERE j.falhou)
    FROM janela j
   GROUP BY COALESCE(j.jobname, '(sem rotina)')
   ORDER BY COUNT(*) FILTER (WHERE j.falhou) DESC, COUNT(*) DESC;
END;
$$;

COMMENT ON FUNCTION public.cron_http_resumo(integer) IS
  'Resumo por rotina das chamadas HTTP do cron nas ultimas p_horas (1..168), para a tela de Monitoramento. Requer service_role ou admin.';

REVOKE ALL ON FUNCTION public.cron_http_resumo(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cron_http_resumo(integer) TO authenticated, service_role;
