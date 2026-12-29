-- Volta da E156: o coletor volta a aceitar so origem de tela.
--
-- Ordem importa: primeiro tire a origem 'edge' do ar no codigo (a edge
-- `error-report` e o `registrarErroDaEdge`), senao o insert passa a falhar no
-- CHECK. So depois rode este arquivo, como migration nova em
-- supabase/migrations/, com aprovacao do dono.
--
-- As 3 colunas ficam: sao nulas nas linhas de tela e o codigo anterior as
-- ignora. Apagar coluna descarta dado por nada; o CHECK e o que devolve a regra.

ALTER TABLE public.client_error_reports
  DROP CONSTRAINT IF EXISTS client_error_reports_origem_check;

-- Linhas 'edge' ja gravadas voltam a ser erro de tela: nada e apagado, so a
-- origem e convertida, porque a constraint antiga nao tem essa opcao. O nome da
-- funcao e o rastreio ficam nas colunas da E156, que continuam na tabela.
UPDATE public.client_error_reports
   SET origem = 'error'
 WHERE origem = 'edge';

ALTER TABLE public.client_error_reports
  ADD CONSTRAINT client_error_reports_origem_check
  CHECK (origem IN ('error', 'unhandledrejection', 'react', 'query'));

COMMENT ON COLUMN public.client_error_reports.origem IS
  'error | unhandledrejection | react (tela) | query (leitura de dados via React Query)';

COMMENT ON TABLE public.client_error_reports IS NULL;
