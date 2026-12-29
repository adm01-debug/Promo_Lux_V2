-- =============================================================================
-- A-015 (E008) — `has_org_role` igual em producao e no replay
-- =============================================================================
-- Duas migrations redefinem a funcao e foram aplicadas em producao em ordem
-- diferente da ordem dos nomes:
--   * 20261213150100 (degrau `manager`), sem filtro de vinculo morto;
--   * 20261214160000 (vinculo removido/desligado nao conta), sem o `manager`.
-- Resultado, comparando o retrato do banco vivo (branch `contexto`) com o
-- repositorio:
--   * producao ficou com o `manager` e SEM o filtro: quem foi removido da
--     organizacao (`deleted_at`) ou desligado pelo provedor de identidade
--     (`scim_active = false`) continuava passando nas policies de papel;
--   * um banco montado do zero ficou com o filtro e SEM o `manager`: o gerente
--     perdia o que e' de sdr e de gerente.
--
-- Este corpo junta os dois. Para vinculo ativo, a hierarquia e' a de producao
-- (viewer < sdr < manager < admin). O dono da organizacao segue fora do filtro,
-- como em `is_org_member` (20261214160000): desligar o dono pelo provedor de
-- identidade nao pode deixar a organizacao sem ninguem capaz de reativa-lo.
--
-- Mesma assinatura: CREATE OR REPLACE preserva os privilegios. As outras
-- funcoes de vinculo estao iguais no retrato e no repositorio.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.has_org_role(_org_id uuid, _user_id uuid, _min_role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
          OR (_min_role = 'sdr'::app_role AND m.role IN ('sdr', 'manager', 'admin'))
          OR (_min_role = 'manager'::app_role AND m.role IN ('manager', 'admin'))
          OR (_min_role = 'admin'::app_role AND m.role = 'admin')
        )
    );
$function$;
