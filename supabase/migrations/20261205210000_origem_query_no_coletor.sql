-- Origem "query" no coletor de erro do navegador (etapa 291).
--
-- O coletor so registrava erro nao tratado da janela e erro de renderizacao.
-- Falha de leitura de dados nao passa por nenhum dos dois: o React Query captura
-- e entrega no `onError`, entao a maior parte dos incidentes reais ficava fora do
-- painel. Com o `QueryCache` ligado no `App.tsx`, a edge `error-report` passa a
-- mandar essa origem -- e o CHECK precisa aceita-la, senao o insert falha e o
-- erro e perdido justamente no caminho que esta sendo instrumentado.

ALTER TABLE public.client_error_reports
  DROP CONSTRAINT IF EXISTS client_error_reports_origem_check;

ALTER TABLE public.client_error_reports
  ADD CONSTRAINT client_error_reports_origem_check
  CHECK (origem IN ('error', 'unhandledrejection', 'react', 'query'));

COMMENT ON COLUMN public.client_error_reports.origem IS
  'error | unhandledrejection | react (tela) | query (leitura de dados via React Query)';
