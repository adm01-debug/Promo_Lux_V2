-- =============================================================================
-- A-228 (achado novo em 2026-12-17) — o botão "Excluir" não exclui nada
-- =============================================================================
-- Sintoma: em Empresas, Negócios, Campanhas, Workflows, Chaves de API,
-- Webhooks, Contas de e-mail e Supressões, excluir devolve erro de permissão
-- para QUALQUER usuário, inclusive o admin da organização. A lixeira fica
-- sempre vazia porque nada chega nela.
--
-- Causa (medida, não suposta): essas oito tabelas usam exclusão reversível —
-- `db.delete()` de `src/integrations/supabase/withOrg.ts:…` vira
-- `UPDATE ... SET deleted_at = now()`. E o PostgreSQL, quando a tabela tem
-- policy de SELECT, exige que a LINHA RESULTANTE do UPDATE continue visível por
-- essa policy. Todas as policies de leitura dessas tabelas trazem
-- `deleted_at IS NULL`, então a linha recém-marcada deixa de ser visível e o
-- banco recusa a própria escrita com:
--     ERROR: new row violates row-level security policy for table "companies"
--
-- Evidência no Postgres 17.6 descartável (`supabase/postgres:17.6.1.147`):
--   * tabela de teste com policy de SELECT `deleted_at IS NULL` e policy de
--     UPDATE `WITH CHECK (true)` → `UPDATE ... SET deleted_at = now()` recusado;
--   * `companies` com as policies de produção → recusado para o admin da org;
--   * a mesma escrita passa assim que existe uma policy de SELECT que enxerga a
--     linha na lixeira.
-- Produção tem exatamente as mesmas policies: snapshot de `origin/contexto`
-- (`docs/contexto/supabase/snapshot.json`), 15 policies de leitura com
-- `deleted_at IS NULL`, entre elas as oito tabelas de exclusão reversível.
-- Nenhuma auditoria anterior registrou isto; A-194 só conferiu que a lixeira
-- esconde itens e que restaurar exige admin, o que continua valendo.
--
-- Correção: uma policy de leitura a mais por tabela, que mostra a linha JÁ na
-- lixeira só para quem pode mandá-la para lá. Com isso o UPDATE passa e o
-- `.select("id")` que o front encadeia volta a devolver a linha.
--
-- O que NÃO muda:
--   * listagens comuns continuam sem itens apagados — o próprio wrapper filtra
--     `deleted_at IS NULL` em todo SELECT dessas tabelas;
--   * restaurar segue só para admin (`guard_soft_delete_apenas_admin`,
--     `enforce_soft_delete_admin_only`, `lixeira_exige_admin`);
--   * quem não pode excluir continua sem ver nada da lixeira.
--
-- Fora deste arquivo de propósito: as outras sete tabelas com
-- `deleted_at IS NULL` na leitura (email_templates, incidents,
-- message_channels, organization_members, scheduled_reports, stakeholders,
-- teams). Nelas o front apaga de verdade (DELETE), não marca data, então não
-- existe escrita recusada para corrigir.
--
-- ⚠️ Merge em `main` aplica em produção pelo Supabase Branching. Decisão do dono.
-- =============================================================================

-- --- empresas, negócios, campanhas e workflows: quem a matriz deixa excluir ---
DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de companies" ON public.companies;
CREATE POLICY "Quem pode excluir enxerga a lixeira de companies" ON public.companies
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NOT NULL
    AND (
      public.has_permission(organization_id, auth.uid(), 'companies', 'delete')
      OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    )
  );

DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de deals" ON public.deals;
CREATE POLICY "Quem pode excluir enxerga a lixeira de deals" ON public.deals
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NOT NULL
    AND (
      public.has_permission(organization_id, auth.uid(), 'deals', 'delete')
      OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    )
  );

DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de campaigns" ON public.campaigns;
CREATE POLICY "Quem pode excluir enxerga a lixeira de campaigns" ON public.campaigns
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NOT NULL
    AND (
      public.has_permission(organization_id, auth.uid(), 'campaigns', 'delete')
      OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    )
  );

DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de workflows" ON public.workflows;
CREATE POLICY "Quem pode excluir enxerga a lixeira de workflows" ON public.workflows
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NOT NULL
    AND (
      public.has_permission(organization_id, auth.uid(), 'workflows', 'delete')
      OR public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
    )
  );

-- --- chaves de API e webhooks: continuam coisa de admin ---
DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de api_keys" ON public.api_keys;
CREATE POLICY "Quem pode excluir enxerga a lixeira de api_keys" ON public.api_keys
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NOT NULL
    AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
  );

DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de webhooks" ON public.webhooks;
CREATE POLICY "Quem pode excluir enxerga a lixeira de webhooks" ON public.webhooks
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NOT NULL
    AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
  );

-- --- contas de e-mail: mesmo escopo da policy de exclusão ---
DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de email_accounts" ON public.email_accounts;
CREATE POLICY "Quem pode excluir enxerga a lixeira de email_accounts" ON public.email_accounts
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NOT NULL
    AND (
      (scope_type = 'user' AND user_id = auth.uid())
      OR (
        scope_type = 'organization'
        AND public.has_org_role(organization_id, auth.uid(), 'admin'::public.app_role)
      )
    )
  );

-- --- supressões: qualquer membro da organização já podia remover ---
DROP POLICY IF EXISTS "Quem pode excluir enxerga a lixeira de email_suppressions" ON public.email_suppressions;
CREATE POLICY "Quem pode excluir enxerga a lixeira de email_suppressions" ON public.email_suppressions
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NOT NULL
    AND public.is_org_member(organization_id, auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Contatos acompanham a empresa mesmo quando quem exclui não mexe em contato
-- ---------------------------------------------------------------------------
-- `propaga_soft_delete_stakeholders` (gatilho de `companies`) roda com o
-- privilégio de quem chamou e, por isso, o UPDATE em `stakeholders` também
-- esbarrava na policy de leitura — a exclusão da empresa morria no gatilho. A
-- autorização já foi dada na empresa; a propagação passa a rodar com o dono da
-- função, limitada às linhas daquela empresa.
CREATE OR REPLACE FUNCTION public.propaga_soft_delete_stakeholders()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
    UPDATE public.stakeholders
       SET deleted_at = NEW.deleted_at
     WHERE company_id = NEW.id
       AND deleted_at IS NULL;
  ELSIF NEW.deleted_at IS NULL AND OLD.deleted_at IS NOT NULL THEN
    UPDATE public.stakeholders
       SET deleted_at = NULL
     WHERE company_id = NEW.id
       AND deleted_at = OLD.deleted_at;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.propaga_soft_delete_stakeholders() FROM public, anon, authenticated;

COMMENT ON FUNCTION public.propaga_soft_delete_stakeholders() IS
  'Gatilho de companies: leva deleted_at para os contatos da empresa. SECURITY DEFINER porque a autorizacao ja foi conferida na empresa e a policy de leitura de stakeholders esconde a lixeira (A-228). So pode ser chamada como gatilho.';
