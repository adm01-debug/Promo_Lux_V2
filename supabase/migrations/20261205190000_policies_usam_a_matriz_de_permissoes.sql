-- Etapa 138 (continuacao): has_permission existia desde 20261202081000, mas
-- nenhuma policy chamava. Isso deixava admin da organizacao preso ao papel
-- fixo 'admin': quando o admin desmarcava "ver logs de auditoria" na matriz
-- (role_permissions), a policy continuava liberando, e a matriz parecia sem
-- efeito. Troca a checagem de papel por (papel admin E permissao na matriz):
-- continua fail-closed (sem linha, vale default_role_permissions, onde admin
-- tem tudo) e passa a respeitar o que o admin desmarcou.
--
-- Reversivel: a forma antiga esta em 20261202081000_has_permission_matriz_no_banco.sql
-- e nos arquivos originais de cada policy.

DROP POLICY IF EXISTS "Admins view audit logs" ON public.audit_logs;
CREATE POLICY "Admins view audit logs"
  ON public.audit_logs
  FOR SELECT
  USING (
    organization_id IS NOT NULL
    AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.has_permission(organization_id, auth.uid(), 'audit_logs', 'view')
  );

DROP POLICY IF EXISTS "Admins view org audit logs" ON public.audit_logs;
CREATE POLICY "Admins view org audit logs"
  ON public.audit_logs
  FOR SELECT
  USING (
    organization_id IS NOT NULL
    AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.has_permission(organization_id, auth.uid(), 'audit_logs', 'view')
  );

DROP POLICY IF EXISTS "Admins view org api_request_logs" ON public.api_request_logs;
CREATE POLICY "Admins view org api_request_logs"
  ON public.api_request_logs
  FOR SELECT
  USING (
    organization_id IS NOT NULL
    AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    AND public.has_permission(organization_id, auth.uid(), 'integrations', 'view')
  );
