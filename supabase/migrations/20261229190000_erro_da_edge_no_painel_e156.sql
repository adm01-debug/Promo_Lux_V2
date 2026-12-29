-- =============================================================================
-- E156 (A-052, G02-J6): o erro das funcoes do servidor cai no mesmo painel
-- =============================================================================
-- Hoje o coletor `error-report` so aceita origem de tela (error, unhandledrejection,
-- react, query). Erro de funcao do servidor fica so no log do Supabase, sem
-- agrupamento, e o administrador nao ve onde ja olha.
--
-- Esta migracao aceita a origem 'edge' no CHECK e marca a linha com a funcao que
-- falhou e o rastreio da requisicao, para agrupar e para cruzar com o log.
--
-- So CHECK e 3 colunas novas: nenhuma estrutura existente, definicao de visao,
-- grant, policy ou dado muda. As colunas nascem nulas, entao as linhas antigas
-- continuam validas e o codigo antigo continua gravando.
--
-- Volta: docs/plano-execucao-2026-12-25/rollback/E156_volta.sql
-- =============================================================================

ALTER TABLE public.client_error_reports
  DROP CONSTRAINT IF EXISTS client_error_reports_origem_check;

ALTER TABLE public.client_error_reports
  ADD CONSTRAINT client_error_reports_origem_check
  CHECK (origem IN ('error', 'unhandledrejection', 'react', 'query', 'edge'));

ALTER TABLE public.client_error_reports
  ADD COLUMN IF NOT EXISTS edge_function text,
  ADD COLUMN IF NOT EXISTS trace_id uuid,
  ADD COLUMN IF NOT EXISTS codigo_http smallint;

COMMENT ON COLUMN public.client_error_reports.origem IS
  'error | unhandledrejection | react | query (tela) | edge (funcao do servidor)';

COMMENT ON COLUMN public.client_error_reports.edge_function IS
  'Nome da funcao do servidor que falhou. Preenchido so quando origem = edge.';

COMMENT ON COLUMN public.client_error_reports.trace_id IS
  'Rastreio da requisicao (traceparent) que chegou na funcao; serve para cruzar com o log estruturado e com api_request_logs.';

COMMENT ON COLUMN public.client_error_reports.codigo_http IS
  'Codigo HTTP devolvido pela funcao quando o erro foi respondido ao navegador.';

COMMENT ON TABLE public.client_error_reports IS
  'Erros nao tratados que o navegador e as funcoes do servidor (origem edge) reportam. Agrupados por fingerprint, com rastreio da requisicao.';
