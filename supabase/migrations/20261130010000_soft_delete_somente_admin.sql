-- =========================================================================
-- ETAPA 129 (G32-2, G20-4): so administrador manda registro para a lixeira.
--
-- O que acontecia: `withOrg.ts:344-353` converte exclusao em UPDATE de
-- `deleted_at`, e a politica "SDR+ update <tabela>" (`20260422204526_*.sql:84-86`
-- e equivalentes) permite UPDATE a partir de `sdr`. Resultado: um operador
-- comercial mandava a carteira inteira para a lixeira, contra o que
-- `src/lib/permissions.ts` declara (`delete: ADMIN_ONLY`).
--
-- Por que gatilho e nao politica separada: RLS nao vale para `service_role`
-- nem para funcoes `SECURITY DEFINER` do schema `public`, que sao justamente
-- por onde a automacao escreve (workflow-engine, campaign-dispatch). Um
-- BEFORE UPDATE cobre todas as vias, com uma unica regra para ler.
--
-- Regra de negocio implementada:
--   * usuario sem papel administrativo NAO pode preencher `deleted_at`
--     (nem por UPDATE, nem por INSERT)
--   * usuario sem papel administrativo NAO pode restaurar (de preenchido
--     para nulo), porque a lixeira e tela de administrador e o botao de
--     restaurar pode ser forjado por chamada direta
--   * administrador de organizacao pode excluir e restaurar
--   * automacao (`auth.uid()` nulo: service_role, cron, worker) passa livre
--
-- Idempotente: CREATE OR REPLACE TRIGGER (Postgres 14+) e DROP FUNCTION com
-- IF EXISTS; aplicar duas vezes nao duplica gatilho.
-- =========================================================================

CREATE OR REPLACE FUNCTION public.enforce_soft_delete_admin_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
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
  -- R1.7: `excluir_workspace` apaga o conteudo de uma organizacao inteira.
  -- Antes de apagar a organizacao, as tabelas com lixeira sao colocadas na
  -- lixeira em lote; sem esta saida o admin que pediu a exclusao levaria 42501
  -- em cada linha. O escape e um GUC de transacao que so a RPC seta.
  IF (NOT v_entrando AND NOT v_saindo) OR v_uid IS NULL
     OR current_setting('lux.exclusao_de_workspace', true) = 'on' THEN
    RETURN NEW;
  END IF;

  SELECT public.has_org_role(NEW.organization_id, v_uid, 'admin') INTO v_org_admin;

  IF COALESCE(v_org_admin, false) OR public.has_role(v_uid, 'admin') THEN
    RETURN NEW;
  END IF;

  IF v_entrando THEN
    RAISE EXCEPTION
      'Somente administrador da organizacao pode excluir registros de %', TG_TABLE_NAME
      USING HINT = 'A exclusao aqui e reversivel (lixeira) e exige papel admin.',
            ERRCODE = '42501';
  END IF;

  RAISE EXCEPTION
    'Somente administrador da organizacao pode restaurar registros de %', TG_TABLE_NAME
    USING ERRCODE = '42501';
END;
$$;

-- Sem SECURITY DEFINER de proposito: os helpers `has_org_role` e `has_role`
-- que ele chama ja sao DEFINER, e como INVOKER a funcao respeita o `search_path`
-- do chamador — nao ha o que escalar num corpo que so compara colunas de NEW/OLD.
--
-- Privilégios de EXECUTE deixados no padrao. Um REVOKE explicito nao serve:
-- `scripts/sql/check-function-grants.sql` derruba o build se `anon` executar
-- qualquer funcao OU se `service_role` deixar de executar alguma — os dois
-- lados acusam. O hardening desses grants e assunto dos guards, nao desta etapa.

CREATE OR REPLACE TRIGGER trg_soft_delete_admin_companies
  BEFORE INSERT OR UPDATE OF deleted_at ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.enforce_soft_delete_admin_only();

CREATE OR REPLACE TRIGGER trg_soft_delete_admin_deals
  BEFORE INSERT OR UPDATE OF deleted_at ON public.deals
  FOR EACH ROW EXECUTE FUNCTION public.enforce_soft_delete_admin_only();

CREATE OR REPLACE TRIGGER trg_soft_delete_admin_campaigns
  BEFORE INSERT OR UPDATE OF deleted_at ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.enforce_soft_delete_admin_only();

CREATE OR REPLACE TRIGGER trg_soft_delete_admin_workflows
  BEFORE INSERT OR UPDATE OF deleted_at ON public.workflows
  FOR EACH ROW EXECUTE FUNCTION public.enforce_soft_delete_admin_only();

-- Reverter: DROP TRIGGER trg_soft_delete_admin_<tabela> ON public.<tabela>
-- para cada uma das quatro, depois
-- DROP FUNCTION public.enforce_soft_delete_admin_only();