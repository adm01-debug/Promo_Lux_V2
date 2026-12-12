-- Achado G20-3 (residual): `client_error_reports.organization_id` era a unica
-- coluna de organizacao do catalogo sem vinculo formal com `organizations`
-- (88 de 89 tabelas ja tinham FK). Verificado em producao 2026-12-12:
-- 12 linhas, todas com organization_id nulo, 0 orfas -> nada a corrigir antes.
--
-- ON DELETE SET NULL de proposito: o relatorio de erro do navegador e telemetria
-- de depuracao e nao deve desaparecer quando a organizacao e excluida.
ALTER TABLE public.client_error_reports
  ADD CONSTRAINT client_error_reports_organization_id_fkey
  FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE SET NULL NOT VALID;

ALTER TABLE public.client_error_reports
  VALIDATE CONSTRAINT client_error_reports_organization_id_fkey;

CREATE INDEX IF NOT EXISTS client_error_reports_organization_id_idx
  ON public.client_error_reports (organization_id, ocorrido_em DESC);