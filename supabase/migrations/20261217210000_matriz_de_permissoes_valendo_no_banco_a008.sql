-- =============================================================================
-- A-008 — a matriz de permissões passa a valer no banco
-- =============================================================================
-- Achado (auditoria 12, A-008): "Matriz de permissões só esconde botão; o banco
-- não obedece. O admin tira um poder do vendedor, o botão some, mas o banco
-- continua permitindo a ação. Só 3 regras de leitura de logs consultam a
-- matriz" — `has_permission` aparecia em 3 de 345 policies, todas de SELECT.
--
-- Como estava: as escritas das seis tabelas de negócio olhavam só o papel
-- (`has_org_role(org, uid, 'sdr')` para inserir e atualizar, admin para apagar).
-- O admin editava a matriz em Organizações › Permissões, a tela escondia o
-- botão e a mesma ação continuava aceita por chamada direta à API. Ou seja: a
-- matriz era enfeite.
--
-- Como fica: cada escrita chama `public.has_permission(org, uid, <recurso>,
-- <ação>)`, que já resolve, nesta ordem, a linha editada pelo admin
-- (`role_permissions`) e o padrão canônico (`default_role_permissions()`, cópia
-- de `src/lib/permissions.ts`). Quem não é membro continua fora: a função só
-- responde para papel existente em `organization_members`.
--
-- Soft delete entra pela porta certa: `db.delete()` de `withOrg.ts` grava
-- `deleted_at` por UPDATE. Por isso o WITH CHECK do UPDATE exige a ação
-- `delete` quando a linha sai com `deleted_at` preenchido — sem isso, quem não
-- pode apagar apagaria mesmo assim, só escrevendo a data.
--
-- ⚠️ MUDANÇA DE ACESSO, nos dois sentidos:
--   * restringe: SDR perde o que o admin tirar dele na matriz (hoje a API
--     aceita de qualquer jeito);
--   * amplia: `manager` passa a poder apagar dado de negócio, que é o que a
--     matriz padrão sempre mostrou na tela e `ROLE_DESCRIPTION` descreve
--     ("opera o negócio por completo, inclusive excluir"), mas o banco negava —
--     só admin apagava.
-- Merge em `main` aplica em produção pelo Supabase Branching. Decisão do dono.
--
-- Fora deste escopo de propósito: policies de `service_role` (servidor não tem
-- papel), leitura (`view`), e as tabelas de administração do workspace
-- (membros, convites, integrações), que a A-009 acabou de fechar com segundo
-- fator e seguem com regra por papel.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- companies (empresas)
-- `companies` tem soft delete: marcar `deleted_at` exige a ação 'delete'.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "SDR+ insert companies" ON public.companies;
DROP POLICY IF EXISTS "Matriz permite inserir companies" ON public.companies;
CREATE POLICY "Matriz permite inserir companies" ON public.companies
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, auth.uid(), 'companies', 'create'));

DROP POLICY IF EXISTS "SDR+ update companies" ON public.companies;
DROP POLICY IF EXISTS "Matriz permite atualizar companies" ON public.companies;
CREATE POLICY "Matriz permite atualizar companies" ON public.companies
  FOR UPDATE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'companies', 'update'))
  WITH CHECK (
    public.has_permission(organization_id, auth.uid(), 'companies', 'update')
    AND (
      deleted_at IS NULL
      OR public.has_permission(organization_id, auth.uid(), 'companies', 'delete')
    )
  );

DROP POLICY IF EXISTS "Admins delete companies" ON public.companies;
DROP POLICY IF EXISTS "Matriz permite apagar companies" ON public.companies;
CREATE POLICY "Matriz permite apagar companies" ON public.companies
  FOR DELETE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'companies', 'delete'));

-- ---------------------------------------------------------------------------
-- stakeholders (contatos)
-- `stakeholders` tem soft delete: marcar `deleted_at` exige a ação 'delete'.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "SDR+ insert stakeholders" ON public.stakeholders;
DROP POLICY IF EXISTS "Matriz permite inserir stakeholders" ON public.stakeholders;
CREATE POLICY "Matriz permite inserir stakeholders" ON public.stakeholders
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, auth.uid(), 'stakeholders', 'create'));

DROP POLICY IF EXISTS "SDR+ update stakeholders" ON public.stakeholders;
DROP POLICY IF EXISTS "Matriz permite atualizar stakeholders" ON public.stakeholders;
CREATE POLICY "Matriz permite atualizar stakeholders" ON public.stakeholders
  FOR UPDATE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'stakeholders', 'update'))
  WITH CHECK (
    public.has_permission(organization_id, auth.uid(), 'stakeholders', 'update')
    AND (
      deleted_at IS NULL
      OR public.has_permission(organization_id, auth.uid(), 'stakeholders', 'delete')
    )
  );

DROP POLICY IF EXISTS "Admins delete stakeholders" ON public.stakeholders;
DROP POLICY IF EXISTS "Matriz permite apagar stakeholders" ON public.stakeholders;
CREATE POLICY "Matriz permite apagar stakeholders" ON public.stakeholders
  FOR DELETE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'stakeholders', 'delete'));

-- ---------------------------------------------------------------------------
-- deals (negócios)
-- `deals` tem soft delete: marcar `deleted_at` exige a ação 'delete'.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "SDR+ insert deals" ON public.deals;
DROP POLICY IF EXISTS "Matriz permite inserir deals" ON public.deals;
CREATE POLICY "Matriz permite inserir deals" ON public.deals
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, auth.uid(), 'deals', 'create'));

DROP POLICY IF EXISTS "SDR+ update deals" ON public.deals;
DROP POLICY IF EXISTS "Matriz permite atualizar deals" ON public.deals;
CREATE POLICY "Matriz permite atualizar deals" ON public.deals
  FOR UPDATE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'deals', 'update'))
  WITH CHECK (
    public.has_permission(organization_id, auth.uid(), 'deals', 'update')
    AND (
      deleted_at IS NULL
      OR public.has_permission(organization_id, auth.uid(), 'deals', 'delete')
    )
  );

DROP POLICY IF EXISTS "Admins delete deals" ON public.deals;
DROP POLICY IF EXISTS "Matriz permite apagar deals" ON public.deals;
CREATE POLICY "Matriz permite apagar deals" ON public.deals
  FOR DELETE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'deals', 'delete'));

-- ---------------------------------------------------------------------------
-- campaigns (campanhas)
-- `campaigns` tem soft delete: marcar `deleted_at` exige a ação 'delete'.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "SDR+ insert campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Matriz permite inserir campaigns" ON public.campaigns;
CREATE POLICY "Matriz permite inserir campaigns" ON public.campaigns
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, auth.uid(), 'campaigns', 'create'));

DROP POLICY IF EXISTS "SDR+ update campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Matriz permite atualizar campaigns" ON public.campaigns;
CREATE POLICY "Matriz permite atualizar campaigns" ON public.campaigns
  FOR UPDATE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'campaigns', 'update'))
  WITH CHECK (
    public.has_permission(organization_id, auth.uid(), 'campaigns', 'update')
    AND (
      deleted_at IS NULL
      OR public.has_permission(organization_id, auth.uid(), 'campaigns', 'delete')
    )
  );

DROP POLICY IF EXISTS "Admins delete campaigns" ON public.campaigns;
DROP POLICY IF EXISTS "Matriz permite apagar campaigns" ON public.campaigns;
CREATE POLICY "Matriz permite apagar campaigns" ON public.campaigns
  FOR DELETE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'campaigns', 'delete'));

-- ---------------------------------------------------------------------------
-- workflows (automações)
-- `workflows` tem soft delete: marcar `deleted_at` exige a ação 'delete'.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "SDR+ insert workflows" ON public.workflows;
DROP POLICY IF EXISTS "Matriz permite inserir workflows" ON public.workflows;
CREATE POLICY "Matriz permite inserir workflows" ON public.workflows
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, auth.uid(), 'workflows', 'create'));

DROP POLICY IF EXISTS "SDR+ update workflows" ON public.workflows;
DROP POLICY IF EXISTS "Matriz permite atualizar workflows" ON public.workflows;
CREATE POLICY "Matriz permite atualizar workflows" ON public.workflows
  FOR UPDATE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'workflows', 'update'))
  WITH CHECK (
    public.has_permission(organization_id, auth.uid(), 'workflows', 'update')
    AND (
      deleted_at IS NULL
      OR public.has_permission(organization_id, auth.uid(), 'workflows', 'delete')
    )
  );

DROP POLICY IF EXISTS "Admins delete workflows" ON public.workflows;
DROP POLICY IF EXISTS "Matriz permite apagar workflows" ON public.workflows;
CREATE POLICY "Matriz permite apagar workflows" ON public.workflows
  FOR DELETE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'workflows', 'delete'));

-- ---------------------------------------------------------------------------
-- scrape_jobs (raspagens)
-- `scrape_jobs` não tem soft delete: só o DELETE físico.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "SDR+ insert scrape_jobs" ON public.scrape_jobs;
DROP POLICY IF EXISTS "Matriz permite inserir scrape_jobs" ON public.scrape_jobs;
CREATE POLICY "Matriz permite inserir scrape_jobs" ON public.scrape_jobs
  FOR INSERT TO authenticated
  WITH CHECK (public.has_permission(organization_id, auth.uid(), 'scrape_jobs', 'create'));

DROP POLICY IF EXISTS "SDR+ update scrape_jobs" ON public.scrape_jobs;
DROP POLICY IF EXISTS "Matriz permite atualizar scrape_jobs" ON public.scrape_jobs;
CREATE POLICY "Matriz permite atualizar scrape_jobs" ON public.scrape_jobs
  FOR UPDATE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'scrape_jobs', 'update'))
  WITH CHECK (
    public.has_permission(organization_id, auth.uid(), 'scrape_jobs', 'update')
  );

DROP POLICY IF EXISTS "Admins delete scrape_jobs" ON public.scrape_jobs;
DROP POLICY IF EXISTS "Matriz permite apagar scrape_jobs" ON public.scrape_jobs;
CREATE POLICY "Matriz permite apagar scrape_jobs" ON public.scrape_jobs
  FOR DELETE TO authenticated
  USING (public.has_permission(organization_id, auth.uid(), 'scrape_jobs', 'delete'));

COMMENT ON FUNCTION public.has_permission(uuid, uuid, text, text) IS
  'A-008: decide a permissao do papel do usuario na organizacao, com a linha editada em role_permissions na frente do padrao de default_role_permissions(). Chamada pelas policies de escrita de companies, stakeholders, deals, campaigns, workflows e scrape_jobs, e pelas de leitura de audit_logs e api_request_logs.';

-- ---------------------------------------------------------------------------
-- Gatilho da lixeira: também passa a consultar a matriz
-- ---------------------------------------------------------------------------
-- `enforce_soft_delete_admin_only()` (criado em 20261130010000, ligado em
-- campaigns, companies, deals e workflows) barrava quem não fosse admin ao
-- marcar ou limpar `deleted_at`, por cima da RLS. Sem mexer nele, a matriz
-- continuaria enfeite exatamente onde mais importa: o admin libera "excluir"
-- para `manager` na tela, a policy aceita e o gatilho recusa mesmo assim.
--
-- Agora o gatilho pergunta a mesma coisa que a policy: a matriz da organização
-- permite a ação `delete` nesta tabela para o papel de quem chamou? Admin da
-- organização e admin de plataforma seguem passando direto, como antes.
-- Restaurar da lixeira continua só para admin, como já exigem
-- `guard_soft_delete_apenas_admin` (20261202060900) e `lixeira_exige_admin`.
-- Chamada de automação/serviço (sem `auth.uid()`) segue liberada, como antes.
CREATE OR REPLACE FUNCTION public.enforce_soft_delete_admin_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid         uuid := auth.uid();
  v_entrando    boolean;
  v_saindo      boolean;
  v_org_admin   boolean;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_entrando := NEW.deleted_at IS NOT NULL;
    v_saindo   := false;
  ELSE
    v_entrando := NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL;
    v_saindo   := NEW.deleted_at IS NULL AND OLD.deleted_at IS NOT NULL;
  END IF;

  -- Nada a vigiar, ou chamada de automacao/servico.
  IF (NOT v_entrando AND NOT v_saindo) OR v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT public.has_org_role(NEW.organization_id, v_uid, 'admin') INTO v_org_admin;

  IF COALESCE(v_org_admin, false) OR public.has_role(v_uid, 'admin') THEN
    RETURN NEW;
  END IF;

  IF v_entrando THEN
    -- A-008: a matriz de permissoes editada pelo admin tambem decide aqui.
    IF public.has_permission(NEW.organization_id, v_uid, TG_TABLE_NAME, 'delete') THEN
      RETURN NEW;
    END IF;

    RAISE EXCEPTION
      'Sem permissao para excluir registros de % nesta organizacao', TG_TABLE_NAME
      USING HINT = 'A exclusao aqui e reversivel (lixeira) e exige a acao "excluir" na matriz de permissoes do seu papel.',
            ERRCODE = '42501';
  END IF;

  -- Restaurar segue sendo ato de admin, como em guard_soft_delete_apenas_admin
  -- (20261202060900) e em lixeira_exige_admin: a matriz nao abre esta porta.
  RAISE EXCEPTION
    'Somente administrador da organizacao pode restaurar registros de %', TG_TABLE_NAME
    USING ERRCODE = '42501';
END;
$function$;

REVOKE ALL ON FUNCTION public.enforce_soft_delete_admin_only() FROM public, anon;

COMMENT ON FUNCTION public.enforce_soft_delete_admin_only() IS
  'Vigia a coluna deleted_at (lixeira): excluir exige admin da organizacao, admin de plataforma ou a acao delete na matriz de permissoes; restaurar exige admin. Automacao/servico (auth.uid() nulo) passa direto. A-008.';
