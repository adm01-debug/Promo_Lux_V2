-- E011: segundo fator nas escritas de administrador que ainda faltavam.
--
-- A-009 (20261217200000) cobriu 6 tabelas. Aqui entram as demais tabelas cuja
-- escrita pelo aplicativo e so de administrador (ou de gestor, e entao so o
-- administrador precisa do codigo) e as funcoes SECURITY DEFINER de
-- administracao, que ignoram RLS. Leitura nao muda, quem nao e administrador
-- nao muda, e nada muda enquanto o interruptor `require_admin_mfa` estiver
-- desligado.
--
-- Fora daqui: tabelas em que perfil comum tambem grava e so parte das acoes e
-- de administrador, e as funcoes do servidor que usam a chave de servico.
--
-- Recuperacao (administrador sem o aparelho): docs/auth.md.
--
-- Rollback: recriar as politicas da secao 2 sem `aal2_quando_mfa_obrigatorio()`,
-- remover as politicas `mfa_admin_*` e redefinir `exigir_aal2_admin()` para
-- apenas `RETURN`.

-- ---------------------------------------------------------------------------
-- 1. A pergunta unica: "este usuario pode agir como administrador agora?".
-- Verdadeira para quem nao e administrador.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.aal2_se_administrador()
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN true
    WHEN public.aal2_quando_mfa_obrigatorio() THEN true
    ELSE NOT COALESCE((public.admin_mfa_policy() ->> 'is_admin')::boolean, false)
  END;
$$;

COMMENT ON FUNCTION public.aal2_se_administrador() IS
  'False apenas para administrador sem segundo fator com require_admin_mfa ligado. Usada nas politicas mfa_admin_* e em exigir_aal2_admin() (E011).';

REVOKE ALL ON FUNCTION public.aal2_se_administrador() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.aal2_se_administrador() TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 2. Escrita nas 4 tabelas do plano. Leitura continua como antes.
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "Admins insert webhooks" ON public.webhooks;
CREATE POLICY "Admins insert webhooks" ON public.webhooks
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
              AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS "Admins update webhooks" ON public.webhooks;
CREATE POLICY "Admins update webhooks" ON public.webhooks
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
         AND public.aal2_quando_mfa_obrigatorio())
  WITH CHECK (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
              AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS "Admins delete webhooks" ON public.webhooks;
CREATE POLICY "Admins delete webhooks" ON public.webhooks
  FOR DELETE TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
         AND public.aal2_quando_mfa_obrigatorio());

-- `org_integrations` tinha uma politica unica para tudo: separa a leitura.
DROP POLICY IF EXISTS "admins can manage integrations" ON public.org_integrations;
DROP POLICY IF EXISTS "admins view integrations" ON public.org_integrations;
CREATE POLICY "admins view integrations" ON public.org_integrations
  FOR SELECT TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role));

DROP POLICY IF EXISTS "admins insert integrations" ON public.org_integrations;
CREATE POLICY "admins insert integrations" ON public.org_integrations
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
              AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS "admins update integrations" ON public.org_integrations;
CREATE POLICY "admins update integrations" ON public.org_integrations
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
         AND public.aal2_quando_mfa_obrigatorio())
  WITH CHECK (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
              AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS "admins delete integrations" ON public.org_integrations;
CREATE POLICY "admins delete integrations" ON public.org_integrations
  FOR DELETE TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
         AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS "Admins insert role_permissions" ON public.role_permissions;
CREATE POLICY "Admins insert role_permissions" ON public.role_permissions
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
              AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS "Admins update role_permissions" ON public.role_permissions;
CREATE POLICY "Admins update role_permissions" ON public.role_permissions
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
         AND public.aal2_quando_mfa_obrigatorio())
  WITH CHECK (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
              AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS "Admins delete role_permissions" ON public.role_permissions;
CREATE POLICY "Admins delete role_permissions" ON public.role_permissions
  FOR DELETE TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
         AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS bi_embed_tokens_admin_insert ON public.bi_embed_tokens;
CREATE POLICY bi_embed_tokens_admin_insert ON public.bi_embed_tokens
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
              AND created_by = (select auth.uid())
              AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS bi_embed_tokens_admin_update ON public.bi_embed_tokens;
CREATE POLICY bi_embed_tokens_admin_update ON public.bi_embed_tokens
  FOR UPDATE TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
         AND public.aal2_quando_mfa_obrigatorio())
  WITH CHECK (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
              AND public.aal2_quando_mfa_obrigatorio());

DROP POLICY IF EXISTS bi_embed_tokens_admin_delete ON public.bi_embed_tokens;
CREATE POLICY bi_embed_tokens_admin_delete ON public.bi_embed_tokens
  FOR DELETE TO authenticated
  USING (public.has_org_role(organization_id, (select auth.uid()), 'admin'::public.app_role)
         AND public.aal2_quando_mfa_obrigatorio());

-- ---------------------------------------------------------------------------
-- 3. Demais tabelas de escrita restrita. Politicas RESTRITIVAS: somam-se (E) as
-- que ja existem, sem redefini-las e sem tocar na leitura.
-- ---------------------------------------------------------------------------

DO $$
DECLARE
  v_tabela text;
BEGIN
  FOREACH v_tabela IN ARRAY ARRAY[
    'api_latency_alert_settings',
    'circuit_breaker_alert_settings',
    'consent_records',
    'data_subject_requests',
    'deal_stages',
    'dlq_alert_settings',
    'email_accounts',
    'enrichment_provider_pricing',
    'lead_score_models',
    'message_channels',
    'oauth_sandbox_snapshots',
    'org_proxies',
    'org_scrape_rate_limits',
    'org_violation_alert_settings',
    'partition_advisories',
    'partition_policies',
    'pii_redaction_rules',
    'queue_sla_defaults',
    'reaper_alert_settings',
    'sla_alert_settings',
    'team_members',
    'teams',
    'warmup_profiles',
    'webhook_deliveries'
  ] LOOP
    IF to_regclass('public.' || v_tabela) IS NULL THEN
      RAISE WARNING 'E011: tabela % nao existe neste banco', v_tabela;
      CONTINUE;
    END IF;

    EXECUTE format('DROP POLICY IF EXISTS mfa_admin_insert ON public.%I', v_tabela);
    EXECUTE format(
      'CREATE POLICY mfa_admin_insert ON public.%I AS RESTRICTIVE FOR INSERT TO authenticated '
      'WITH CHECK ((SELECT public.aal2_se_administrador()))', v_tabela);
    EXECUTE format('DROP POLICY IF EXISTS mfa_admin_update ON public.%I', v_tabela);
    EXECUTE format(
      'CREATE POLICY mfa_admin_update ON public.%I AS RESTRICTIVE FOR UPDATE TO authenticated '
      'USING ((SELECT public.aal2_se_administrador()))', v_tabela);
    EXECUTE format('DROP POLICY IF EXISTS mfa_admin_delete ON public.%I', v_tabela);
    EXECUTE format(
      'CREATE POLICY mfa_admin_delete ON public.%I AS RESTRICTIVE FOR DELETE TO authenticated '
      'USING ((SELECT public.aal2_se_administrador()))', v_tabela);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 4. Funcoes de administracao.
--
-- Sem `auth.uid()` (service_role, pg_cron, painel) nao ha o que exigir. Quem nao
-- e administrador segue para a checagem propria de cada funcao.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.exigir_aal2_admin()
RETURNS void
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
BEGIN
  IF NOT public.aal2_se_administrador() THEN
    -- O texto e casado pelo front (src/lib/mensagensDeErro.ts).
    RAISE EXCEPTION 'segundo fator obrigatorio para administradores'
      USING ERRCODE = '42501';
  END IF;
END;
$$;

COMMENT ON FUNCTION public.exigir_aal2_admin() IS
  'Recusa administrador sem segundo fator quando require_admin_mfa esta ligado. Chamada no inicio das funcoes SECURITY DEFINER de administracao (E011).';

REVOKE ALL ON FUNCTION public.exigir_aal2_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.exigir_aal2_admin() TO service_role;

-- A chamada entra na primeira linha do corpo que estiver em vigor, sem recopiar
-- as definicoes: preserva o que ja esta no banco, e os grants nao mudam.
-- ATENCAO para quem redefinir uma destas funcoes depois: mantenha a chamada
-- (o bloco E011 de scripts/sql/check-auth-gates.sql cobra).
DO $$
DECLARE
  v_nome text;
  v_oid oid;
  v_def text;
  v_novo text;
BEGIN
  FOREACH v_nome IN ARRAY ARRAY[
    'admin_apagar_novidade',
    'admin_conceder_papel_global',
    'admin_revogar_papel_global',
    'admin_salvar_novidade',
    'apply_retry_advisory',
    'apply_sla_recommendation',
    'audit_stream_delete',
    'audit_stream_save',
    'create_dsar_request',
    'dismiss_retry_advisory',
    'evaluate_partition_policies',
    'excluir_workspace',
    'export_audit_logs',
    'export_subject_data',
    'fulfill_dsar_request',
    'generate_scim_token',
    'limpar_restos_de_empresa_apagada',
    'lixeira_excluir_definitivo',
    'lixeira_restaurar',
    'message_channel_save',
    'reatribuir_registros',
    'replay_web_dead_letter_batch',
    'reset_circuit_breaker',
    'rollback_retry_advisory',
    'set_org_cnpj_auto_enrich',
    'set_org_credit_budget',
    'set_org_mfa_required',
    'set_pii_rule',
    'set_places_api_new_flag',
    'set_require_admin_mfa_flag',
    'transferir_propriedade',
    'treinar_lead_score_modelo'
  ] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_proc p
                    WHERE p.pronamespace = 'public'::regnamespace AND p.proname = v_nome) THEN
      RAISE WARNING 'E011: funcao % nao existe neste banco', v_nome;
      CONTINUE;
    END IF;

    FOR v_oid IN
      SELECT p.oid FROM pg_proc p
       WHERE p.pronamespace = 'public'::regnamespace AND p.proname = v_nome
    LOOP
      v_def := pg_get_functiondef(v_oid);
      CONTINUE WHEN v_def ILIKE '%exigir_aal2_admin%';

      v_novo := regexp_replace(
        v_def, '(\n[ \t]*begin[ \t\r]*\n)', E'\\1  PERFORM public.exigir_aal2_admin();\n', 'i');
      IF v_novo = v_def THEN
        RAISE WARNING 'E011: nao achei o inicio do corpo de %; funcao sem o segundo fator', v_nome;
        CONTINUE;
      END IF;
      EXECUTE v_novo;
    END LOOP;
  END LOOP;
END $$;
