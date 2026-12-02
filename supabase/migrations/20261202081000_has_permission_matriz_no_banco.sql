-- Etapa 138 (docs/qa/04-PLANO.md, achado G32-1): a matriz de permissoes passa a
-- existir como funcao do banco.
--
-- Estado antes desta migration: public.role_permissions (criada em
-- 20261121230000_scheduled_reports_bulk_imports_role_permissions.sql:116-128) e
-- lida SOMENTE pelo front (src/hooks/useRolePermissions.ts:46 e
-- src/hooks/usePermissions.ts:69). Nenhuma policy e nenhuma edge function a
-- consulta: todas decidem por papel fixo via public.has_org_role. Desmarcar uma
-- permissao na tela esconde o botao e nao bloqueia a operacao.
--
-- Esta migration entrega a opcao (a) do plano -- tornar a matriz real -- na sua
-- primeira metade: a funcao resolvedora. A troca das policies tabela por tabela
-- NAO esta aqui de proposito: o proprio plano manda nao comecar a trocar
-- policies antes de a funcao existir e estar testada, sob pena de deixar o
-- sistema com dois modelos de permissao ao mesmo tempo. O mapeamento de quais
-- policies ainda cobram papel fixo esta no corpo da PR.
--
-- Contrato:
--   _resource  -> role_permissions.resource (os 10 recursos de src/lib/permissions.ts)
--   _action    -> 'view' | 'create' | 'update' | 'edit' | 'delete' | 'manage'
--                 ('edit' e aceito porque e o nome da acao na UI; mapeia para
--                  can_update, igual ao FLAG de src/hooks/usePermissions.ts:8-14)
--
-- Falha fechada em todos os caminhos ambiguos: nao-membro da organizacao, acao
-- desconhecida, recurso desconhecido e organizacao sem linhas semeadas e sem
-- padrao -> false. Nunca NULL (policy com NULL nao libera, mas o chamador de
-- backend poderia tratar NULL como "nao sei" e seguir).

CREATE OR REPLACE FUNCTION public.has_permission(
  _org_id uuid,
  _user_id uuid,
  _resource text,
  _action text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH papel AS (
    SELECT m.role
      FROM public.organization_members m
     WHERE m.organization_id = _org_id
       AND m.user_id = _user_id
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
$$;

COMMENT ON FUNCTION public.has_permission(uuid, uuid, text, text) IS
  'Etapa 138: resolve a matriz public.role_permissions (fallback: default_role_permissions) para (org, usuario, recurso, acao). Falha fechada. Destinada a substituir has_org_role com papel fixo nas policies, etapa por etapa.';

-- ADR-009: SECURITY DEFINER em public exige search_path fixo (acima), EXECUTE
-- revogado de anon/PUBLIC e entrada em scripts/sql/security-definer-allowlist.txt.
-- O Supabase concede EXECUTE a anon/authenticated por default privileges, entao
-- revogar de PUBLIC nao basta.
REVOKE ALL ON FUNCTION public.has_permission(uuid, uuid, text, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_permission(uuid, uuid, text, text)
  TO authenticated, service_role;
