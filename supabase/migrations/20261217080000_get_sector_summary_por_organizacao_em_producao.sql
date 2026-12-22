-- Reaplica o efeito de 20260718141000 em produção.
--
-- Aquela migration trocou `get_sector_summary(p_user_id uuid)` por
-- `get_sector_summary(p_org_id uuid)` (com checagem de
-- `organization_members`). O ledger de produção registra a versão
-- `20260718141000` como aplicada, mas o banco oficial ainda tem a assinatura
-- ANTIGA — é o mesmo caso de "registrada sem efeito" da reconciliação de
-- 2026-11-22 (a irmã `20260718140000` foi corrigida pela PR #108; esta passou).
-- Evidência: retrato ao vivo de 2026-12-17 03:09 UTC
-- (`origin/contexto:docs/contexto/supabase/snapshot.json`) traz
-- `get_sector_summary(p_user_id uuid)`; o replay das migrations do repo traz
-- `get_sector_summary(p_org_id uuid)`.
--
-- Efeito hoje: a edge `ai-agent` chama
-- `rpc("get_sector_summary", { p_org_id: organizationId })`
-- (supabase/functions/ai-agent/index.ts:244) e em produção isso não casa com a
-- assinatura existente, então a distribuição por setor volta vazia e o chat
-- responde sem ela, em silêncio (`sectorCounts ?? []`).
--
-- Além da assinatura, a checagem de acesso ganhou o caminho de servidor: a
-- versão de 20260718141000 exigia `auth.uid()` membro da organização, e
-- `auth.uid()` é NULL quando quem chama é a edge com service_role — ou seja,
-- mesmo com a assinatura certa a chamada do `ai-agent` morreria em "Acesso
-- negado à organização". Agora cron/service_role passam (mesmo critério de
-- `public.assert_service_or_admin`) e o usuário logado continua tendo de ser
-- membro da organização pedida.
--
-- Não há vazamento ativo para corrigir: em produção a função só tem EXECUTE
-- para `service_role`. A troca de `p_user_id` por `p_org_id` continua valendo
-- porque `companies` é dado da organização inteira: contar por usuário
-- sub-conta a resposta em qualquer organização com mais de um membro.
--
-- Idempotente: em banco que já tem a assinatura nova, o DROP + CREATE repõe a
-- mesma definição.

DROP FUNCTION IF EXISTS public.get_sector_summary(uuid);

CREATE FUNCTION public.get_sector_summary(p_org_id uuid)
RETURNS TABLE (sector text, count bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_login     text := session_user;
  v_raw       text;
  v_claims    jsonb;
  v_jwt_role  text;
  v_de_sistema boolean := false;
BEGIN
  -- Quem chama de servidor passa: cron e migration abrem conexao direta como
  -- superusuario; a edge `ai-agent` usa a chave service_role e o PostgREST
  -- publica o papel em request.jwt.claims. Mesmo criterio de
  -- public.assert_service_or_admin (20261212050000) -- `session_user`, nunca
  -- `current_user`, que em SECURITY DEFINER e sempre o dono da funcao.
  IF v_login IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                 'supabase_storage_admin', 'supabase_realtime_admin',
                 'service_role') THEN
    v_de_sistema := true;
  ELSE
    v_raw := nullif(current_setting('request.jwt.claims', true), '');
    IF v_raw IS NOT NULL THEN
      BEGIN
        v_claims := v_raw::jsonb;
      EXCEPTION WHEN others THEN
        v_claims := NULL;
      END;
    END IF;
    v_jwt_role := coalesce(v_claims ->> 'role',
                           nullif(current_setting('request.jwt.role', true), ''));
    v_de_sistema := (v_jwt_role = 'service_role');
  END IF;

  IF NOT v_de_sistema AND NOT EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_id = p_org_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Acesso negado à organização' USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(c.sector, 'Outros') AS sector,
    COUNT(*) AS count
  FROM public.companies c
  WHERE c.organization_id = p_org_id
    AND c.deleted_at IS NULL
  GROUP BY COALESCE(c.sector, 'Outros')
  ORDER BY count DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_sector_summary(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_sector_summary(uuid) TO service_role;
