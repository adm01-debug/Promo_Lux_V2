-- Etapa 291 — monitoramento de erro do navegador, sem contratar servico.
--
-- Contexto: `src/main.tsx` captura `unhandledrejection` e `error` globais mas so
-- escreve no console do usuario. A PR #394 acrescentou `avisar-falha.yml`, que
-- cobre falha de CI, nao erro de navegador: um usuario com tela branca nao
-- deixava rastro nenhum. O plano pedia "instalar monitoramento de erro", o que
-- implicaria escolher fornecedor e cadastrar chave. A alternativa sem custo, sem
-- terceiro recebendo dado de usuario e sem segredo no bundle: coletor proprio.
--
-- Modelo: tabela `client_error_reports` (gravada pela edge `error-report`, que
-- e a unica com `service_role`), RLS ligada, sem policy para anon/authenticated
-- — nem leitura, nem escrita direta. A escrita passa por funcao de rate limit
-- por IP, para que um erro em laco nao inunde a tabela.

CREATE TABLE IF NOT EXISTS public.client_error_reports (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message       text NOT NULL,
  stack         text,
  origem        text NOT NULL CHECK (origem IN ('error', 'unhandledrejection', 'react')),
  url           text,
  user_agent    text,
  organization_id uuid,
  actor_id      uuid,
  ip            text,
  fingerprint   text,
  ocorrido_em   timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.client_error_reports IS
  'Etapa 291: erros nao tratados do navegador. Escrita so pela edge error-report (service_role); leitura so service_role.';

CREATE INDEX IF NOT EXISTS client_error_reports_ocorrido_em_idx
  ON public.client_error_reports (ocorrido_em DESC);
CREATE INDEX IF NOT EXISTS client_error_reports_fingerprint_idx
  ON public.client_error_reports (fingerprint, ocorrido_em DESC);

ALTER TABLE public.client_error_reports ENABLE ROW LEVEL SECURITY;

-- Sem policy para anon/authenticated: a tabela guarda stack, URL e user-agent de
-- usuario real. Nenhum cliente do app precisa ler de volta.
DROP POLICY IF EXISTS "Servico interno apenas" ON public.client_error_reports;
CREATE POLICY "Servico interno apenas" ON public.client_error_reports
  FOR ALL TO service_role USING (true) WITH CHECK (true);

REVOKE ALL ON public.client_error_reports FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.client_error_reports TO service_role;

-- Retencao: erro de navegador vale enquanto for recente para investigar. 90
-- dias e o mesmo horizonte usado pelas demais tabelas operacionais e mantem a
-- tabela pequena sem expurgo manual.
CREATE OR REPLACE FUNCTION public.prune_client_error_reports(p_dias integer DEFAULT 90)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_removidos integer;
BEGIN
  DELETE FROM public.client_error_reports
   WHERE ocorrido_em < now() - make_interval(days => greatest(coalesce(p_dias, 90), 1));
  GET DIAGNOSTICS v_removidos = ROW_COUNT;
  RETURN v_removidos;
END;
$function$;

REVOKE ALL ON FUNCTION public.prune_client_error_reports(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.prune_client_error_reports(integer) TO service_role;