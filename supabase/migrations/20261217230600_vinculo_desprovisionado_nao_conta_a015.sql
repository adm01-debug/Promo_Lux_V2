-- =============================================================================
-- A-015 — Membro excluído ou desligado pelo AD não pode continuar contando
-- -----------------------------------------------------------------------------
-- `is_org_member` e `has_org_role` ja ignoram vinculo com `deleted_at` ou
-- `scim_active = false` (PR #628). Mas seis funcoes continuavam lendo
-- `organization_members` cru — e uma delas e a mais perigosa agora:
--
--   * `has_permission`: desde a correcao A-008 as policies de INSERT/UPDATE/
--     DELETE de companies, stakeholders, deals, campaigns, workflows e
--     scrape_jobs chamam esta funcao. Sem o filtro, quem foi removido da
--     organizacao (ou desligado pelo provedor de identidade) continuava
--     ESCREVENDO nessas tabelas, mesmo sem enxergar nada (o SELECT usa
--     `is_org_member`, que ja filtra). Buraco aberto pela propria A-008.
--   * `default_org_for_current_user`: escolhia a organizacao "padrao" por
--     vinculo morto — e ela vira DEFAULT de coluna em tabelas antigas.
--   * `admin_mfa_policy`: tratava ex-admin como admin.
--   * `get_my_ip_status`, `touch_last_known_ip`: liam o vinculo mais antigo,
--     ativo ou nao.
--   * `ip_blocked_org`: bloqueava (ou nao) pela lista de IP de organizacao da
--     qual a pessoa ja nao faz parte.
--
-- Nenhum corpo muda alem do filtro `deleted_at IS NULL AND scim_active`.
--
-- ⚠️ Merge em `main` aplica em producao pelo Supabase Branching. Quem estiver
-- com vinculo removido ou desligado no AD perde a escrita na hora — e esse e o
-- objetivo.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.has_permission(_org_id uuid, _user_id uuid, _resource text, _action text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH papel AS (
    SELECT m.role
      FROM public.organization_members m
     WHERE m.organization_id = _org_id
       AND m.user_id = _user_id
       -- A-015: vinculo removido (lixeira) ou desligado pelo AD nao da papel.
       AND m.deleted_at IS NULL
       AND m.scim_active
  ),
  -- Linha editada pelo admin da organizacao, quando existe.
  editada AS (
    SELECT CASE lower(btrim(coalesce(_action, '')))
             WHEN 'view'   THEN rp.can_view
             WHEN 'create' THEN rp.can_create
             WHEN 'update' THEN rp.can_update
             WHEN 'edit'   THEN rp.can_update
             WHEN 'delete' THEN rp.can_delete
             WHEN 'manage' THEN rp.can_manage
           END AS permitido
      FROM public.role_permissions rp
      JOIN papel p ON p.role = rp.role
     WHERE rp.organization_id = _org_id
       AND rp.resource = _resource
  ),
  -- Organizacao sem linha semeada para (papel, recurso): vale o padrao, que e a
  -- copia canonica de PERMISSION_MATRIX (public.default_role_permissions()).
  padrao AS (
    SELECT CASE lower(btrim(coalesce(_action, '')))
             WHEN 'view'   THEN d.can_view
             WHEN 'create' THEN d.can_create
             WHEN 'update' THEN d.can_update
             WHEN 'edit'   THEN d.can_update
             WHEN 'delete' THEN d.can_delete
             WHEN 'manage' THEN d.can_manage
           END AS permitido
      FROM public.default_role_permissions() d
      JOIN papel p ON p.role = d.role
     WHERE d.resource = _resource
  )
  SELECT COALESCE(
    (SELECT permitido FROM editada),
    (SELECT permitido FROM padrao),
    false
  );
$function$;

CREATE OR REPLACE FUNCTION public.default_org_for_current_user()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT organization_id
  FROM public.organization_members
  WHERE user_id = auth.uid()
    -- A-015: vinculo morto nao escolhe a organizacao padrao.
    AND deleted_at IS NULL
    AND scim_active
  ORDER BY created_at ASC
  LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.admin_mfa_policy()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _enforced boolean;
  _is_admin boolean;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'nao autenticado' USING ERRCODE = '28000';
  END IF;

  SELECT COALESCE(
    (SELECT f.is_enabled FROM public.feature_flags f WHERE f.flag_key = 'require_admin_mfa'),
    false
  ) INTO _enforced;

  SELECT (
    public.has_role(_uid, 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.organization_members m
      WHERE m.user_id = _uid AND m.role = 'admin'::public.app_role
        -- A-015: ex-admin nao e admin.
        AND m.deleted_at IS NULL
        AND m.scim_active
    )
  ) INTO _is_admin;

  RETURN jsonb_build_object(
    'enforced', _enforced,
    'is_admin', _is_admin,
    'enrollment_required', (_enforced AND _is_admin)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.ip_blocked_org(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT o.id
  FROM public.organization_members m
  JOIN public.organizations o ON o.id = m.organization_id
  WHERE m.user_id = _user_id
    -- A-015: so vinculo vivo decide bloqueio por IP.
    AND m.deleted_at IS NULL
    AND m.scim_active
    AND COALESCE(o.ip_allowlist_enabled, false)
    AND NOT public.is_ip_allowed(o.id, public.current_request_ip())
  LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_ip_status()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _org_id uuid;
  _ip text;
  _enabled boolean;
  _total int;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('allowed', true, 'enabled', false, 'ip', null, 'rules', 0);
  END IF;

  SELECT organization_id, last_known_ip INTO _org_id, _ip
  FROM public.organization_members
  WHERE user_id = _uid
    -- A-015: vinculo morto nao define a organizacao desta tela.
    AND deleted_at IS NULL
    AND scim_active
  LIMIT 1;
  IF _org_id IS NULL THEN
    RETURN jsonb_build_object('allowed', true, 'enabled', false, 'ip', null, 'rules', 0);
  END IF;

  IF _ip IS NULL THEN
    SELECT last_known_ip INTO _ip FROM public.organizations WHERE id = _org_id;
  END IF;

  SELECT COALESCE(ip_allowlist_enabled, false) INTO _enabled
  FROM public.organizations WHERE id = _org_id;
  SELECT count(*) INTO _total FROM public.ip_allowlist WHERE organization_id = _org_id;

  RETURN jsonb_build_object(
    'allowed', public.is_ip_allowed(_org_id, _ip),
    'enabled', COALESCE(_enabled, false),
    'ip', _ip,
    'rules', _total
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.touch_last_known_ip()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _ip text;
  _uid uuid := auth.uid();
  _org_id uuid;
BEGIN
  IF _uid IS NULL THEN RETURN; END IF;

  _ip := public.current_request_ip();
  IF _ip IS NULL THEN RETURN; END IF;

  -- Por vinculo: cada usuario guarda o proprio IP.
  UPDATE public.organization_members
     SET last_known_ip = _ip
   WHERE user_id = _uid
     AND deleted_at IS NULL
     AND scim_active
     AND last_known_ip IS DISTINCT FROM _ip;

  -- Ultimo acesso da organizacao (compatibilidade com telas existentes).
  SELECT organization_id INTO _org_id
  FROM public.organization_members
  WHERE user_id = _uid
    AND deleted_at IS NULL
    AND scim_active
  LIMIT 1;
  IF _org_id IS NULL THEN RETURN; END IF;

  UPDATE public.organizations SET last_known_ip = _ip WHERE id = _org_id;
END;
$function$;

COMMENT ON FUNCTION public.has_permission(uuid, uuid, text, text) IS
  'Matriz de permissoes por papel (A-008). Vinculo com deleted_at ou scim_active=false nao da papel nenhum (A-015).';
