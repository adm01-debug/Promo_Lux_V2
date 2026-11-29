-- Escopo por organizacao na exclusao de automation_execution_logs (etapa 019).
--
-- Causa: a policy de DELETE criada em 20260712185444 usa
--   USING (public.has_role(auth.uid(), 'admin'))
-- que e global: o administrador da organizacao A apagava registro de execucao da
-- organizacao B. As policies de SELECT e INSERT da mesma tabela ja sao escopadas
-- por organization_id; so a de DELETE ficou sem escopo. A coluna organization_id
-- existe e e NOT NULL, entao nao ha registro orfao a tratar.
--
-- O DROP e feito por definicao, nao por nome literal. O nome da policy original tem
-- acento e, se o arquivo for gravado em outro charset, o DROP por nome nao encontra a
-- policy antiga: ela sobrevive, e como policies permissivas do mesmo comando se somam
-- com OR, anula a nova. Foi esse exato padrao que gerou o achado da etapa 018.
--
-- Idempotente: pode rodar duas vezes sem erro.
--
-- Verificacao em PostgreSQL 15 (container descartavel, com SELECT global simulando o
-- estado anterior a etapa 018 para isolar o vetor do DELETE):
--   antes  -> admin de A apagando log de B: DELETE 1  (vazamento)
--   depois -> admin de A apagando log de B: DELETE 0
--             admin de A apagando log de A: DELETE 1  (comportamento preservado)
--             admin de B apagando log de A: DELETE 0
--             SDR apagando log:             DELETE 0
--             sem vinculo apagando log:     DELETE 0

ALTER TABLE public.automation_execution_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE r record;
BEGIN
  -- Remove qualquer policy de DELETE que nao tenha escopo de organizacao.
  FOR r IN
    SELECT p.polname
    FROM pg_policy p
    WHERE p.polrelid = 'public.automation_execution_logs'::regclass
      AND p.polcmd = 'd'
      AND coalesce(pg_get_expr(p.polqual, p.polrelid), '') NOT LIKE '%has_org_role%'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.automation_execution_logs', r.polname);
  END LOOP;

  -- Remove as demais para o CREATE abaixo ser idempotente.
  FOR r IN
    SELECT p.polname
    FROM pg_policy p
    WHERE p.polrelid = 'public.automation_execution_logs'::regclass
      AND p.polcmd = 'd'
  LOOP
    EXECUTE format('DROP POLICY %I ON public.automation_execution_logs', r.polname);
  END LOOP;
END $$;

CREATE POLICY "Admins removem logs de automacao escopado por organizacao"
  ON public.automation_execution_logs
  FOR DELETE TO authenticated
  USING (public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

COMMENT ON POLICY "Admins removem logs de automacao escopado por organizacao"
  ON public.automation_execution_logs IS
  'Exclusao restrita a organizacao do administrador. Nao recriar a versao global com has_role: policies permissivas se somam com OR.';

-- Guarda: falha a migration se sobrou qualquer policy de DELETE sem escopo.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policy p
    WHERE p.polrelid = 'public.automation_execution_logs'::regclass
      AND p.polcmd = 'd'
      AND coalesce(pg_get_expr(p.polqual, p.polrelid), '') NOT LIKE '%has_org_role%'
  ) THEN
    RAISE EXCEPTION 'restou policy de DELETE sem escopo de organizacao em automation_execution_logs';
  END IF;
END $$;
