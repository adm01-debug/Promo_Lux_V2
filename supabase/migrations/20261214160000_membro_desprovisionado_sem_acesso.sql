-- ─────────────────────────────────────────────────────────────────────────────
-- Desprovisionamento SCIM e remocao logica nao revogavam acesso.
--
-- CAUSA: `scim_active` (20261124040000_scim_provisioning.sql:8) marca quem o IdP
-- desprovisionou e a funcao `scim` escreve `false` nele
-- (`supabase/functions/scim/index.ts:276`). Mas `is_org_member` e `has_org_role`
-- — as duas funcoes usadas por todas as policies de RLS do produto — nao olham
-- essa coluna nem `deleted_at`: o membro desprovisionado continua enxergando e
-- alterando todos os dados da organizacao. O mesmo vale para uma linha marcada
-- por `deleted_at` (soft delete), que continua contando como vinculo ativo.
-- Producao em 2026-12-13: 8 vinculos, 0 desprovisionados, 0 com `deleted_at` —
-- o fix nao muda o resultado para nenhum usuario atual.
--
-- FIX: o vinculo so conta quando `deleted_at IS NULL` e `scim_active`. O dono da
-- organizacao fica de fora do filtro de proposito: se o IdP desprovisionar o
-- dono, ninguem conseguiria reativar ninguem (a propria RLS de UPDATE exige
-- `has_org_role(..., 'admin')`). Dono suspenso continua com acesso para poder
-- reverter.
--
-- Nao altera assinatura, nao altera grants, nao altera `ip_blocked_org`.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.is_org_member(_org_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT
    public.ip_blocked_org(_user_id) IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.organization_members m
      JOIN public.organizations o ON o.id = m.organization_id
      WHERE m.organization_id = _org_id
        AND m.user_id = _user_id
        AND (
          (m.deleted_at IS NULL AND m.scim_active)
          OR o.owner_id = _user_id
        )
    );
$fn$;

CREATE OR REPLACE FUNCTION public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT
    public.ip_blocked_org(_user_id) IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.organization_members m
      JOIN public.organizations o ON o.id = m.organization_id
      WHERE m.organization_id = _org_id
        AND m.user_id = _user_id
        AND (
          (m.deleted_at IS NULL AND m.scim_active)
          OR o.owner_id = _user_id
        )
        AND (
          _min_role = 'viewer'::app_role
          OR (_min_role = 'sdr'::app_role AND m.role IN ('sdr', 'admin'))
          OR (_min_role = 'admin'::app_role AND m.role = 'admin')
        )
    );
$fn$;

-- CREATE OR REPLACE preserva os grants, mas o repo repete o ajuste explicito
-- para a troca de corpo nao depender disso (mesmo padrao de 20261204190000).
REVOKE ALL ON FUNCTION public.is_org_member(uuid, uuid) FROM public, anon;
REVOKE ALL ON FUNCTION public.has_org_role(uuid, uuid, app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, uuid, app_role) TO authenticated, service_role;

COMMENT ON COLUMN public.organization_members.scim_active IS
  'Status de provisionamento SCIM; false = usuario desprovisionado pelo IdP. Vinculo inativo deixa de passar em is_org_member/has_org_role (exceto o dono da organizacao).';