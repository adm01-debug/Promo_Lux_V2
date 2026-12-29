-- E036 / A-036: o banco recriado pelas migrations tem de ser igual ao de producao.
--
-- 1) lss_select/lss_update/lss_delete: producao exige dono da busca ou admin da
--    organizacao (retrato de origin/contexto, 2026-12-27). A redeclaracao em
--    20260715164000 recriava com `organization_id = default_org_for_current_user()`,
--    ou seja, qualquer membro lia, alterava e apagava a busca do colega.
--    Em producao a expressao ja e esta: nada muda la.
-- 2) idx_qa_ingest_tokens_created_by existe em producao e nenhuma migration o criava.

DROP POLICY IF EXISTS lss_select ON public.lusha_search_sessions;
CREATE POLICY lss_select ON public.lusha_search_sessions
  FOR SELECT
  USING (user_id = auth.uid() OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS lss_update ON public.lusha_search_sessions;
CREATE POLICY lss_update ON public.lusha_search_sessions
  FOR UPDATE
  USING (user_id = auth.uid() OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role))
  WITH CHECK (user_id = auth.uid() OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS lss_delete ON public.lusha_search_sessions;
CREATE POLICY lss_delete ON public.lusha_search_sessions
  FOR DELETE
  USING (user_id = auth.uid() OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_qa_ingest_tokens_created_by
  ON public.qa_ingest_tokens (created_by);

-- Rollback (so faz sentido em banco recriado; em producao NAO aplicar, porque
-- afrouxa a regra que ja vale la): recriar lss_select/lss_update/lss_delete com
-- USING (organization_id = public.default_org_for_current_user()) e
-- DROP INDEX IF EXISTS public.idx_qa_ingest_tokens_created_by (nao em producao:
-- o indice ja existia antes desta migration).
