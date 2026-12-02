-- Etapa 166 (achado G22-6 / C-11): `qa-ingest-run` gravava em `qa_test_runs`
-- sem chave de idempotencia — uma nova tentativa do CI, ou um reenvio do mesmo
-- passo, criava um segundo registro e o painel de historico de QA passava a
-- contar a mesma suite duas vezes.
--
-- `run_key` e a chave natural montada pela function: identificador da execucao
-- do workflow + tipo + suite + rodada. O indice e unico, mas NULL e distinto
-- em Postgres: quem publica sem identificador de execucao continua inserindo
-- normalmente, sem conflito. Reenvio da mesma execucao atualiza a linha.

ALTER TABLE public.qa_test_runs
  ADD COLUMN IF NOT EXISTS run_key text;

CREATE UNIQUE INDEX IF NOT EXISTS qa_test_runs_run_key_key
  ON public.qa_test_runs (run_key);

COMMENT ON COLUMN public.qa_test_runs.run_key IS
  'Etapa 166: chave natural da execucao do CI (execucao|kind|suite|round). NULL = publicacao sem identificador de execucao, sem deduplicacao.';
