-- `refresh_org_scores`: escopo por organizacao depois que o guard central passou a negar.
--
-- Corpo em producao (conferido em 2026-12-14):
--
--   if auth.uid() is not null and not public.has_org_role(_org_id, auth.uid(), 'admin') then
--     perform public.assert_service_or_admin();
--   end if;
--
-- Para um usuario logado que nao e admin daquela organizacao, o unico controle era
-- `assert_service_or_admin()`. Como aquele guard lia `current_user` dentro de uma funcao
-- SECURITY DEFINER (sempre 'postgres'), ele retornava sem negar. Resultado: qualquer
-- usuario autenticado de qualquer organizacao disparava o recalculo de score de TODAS as
-- organizacoes (a funcao e SECURITY DEFINER, entao o RLS de `stakeholders`/`deals` nao
-- filtrava nada dentro dela).
--
-- A #535 reescreve o guard e a #530 poe escopo por organizacao em `purge_dead_letter`;
-- `refresh_org_scores` ficou faltando. Esta migration fecha com o mesmo desenho da #530:
-- a decisao de acesso e tomada no corpo da propria funcao SECURITY DEFINER, sem depender
-- de outro SECURITY DEFINER para descobrir quem chamou.
--
-- Quem continua podendo chamar (nada muda para eles):
--   * cron `refresh-scores-daily` (session_user = postgres);
--   * service_role (edge function / chave de servico);
--   * admin de plataforma;
--   * MEMBRO da organizacao alvo.
--
-- Por que membro e nao admin: a UI chama esta RPC em `useLeadScores.refresh`, que e
-- disparada por `onSalvo` de `StakeholderEditDialog` em `StakeholderFinderView` e por
-- `DealsView`. Quem cria e edita stakeholder/deal e SDR+ (policies "SDR+ insert
-- stakeholders" / "SDR+ update stakeholders"), nao admin. Exigir admin aqui quebraria o
-- recalculo logo depois de salvar para todo SDR -- e `refresh_org_scores` esta concedida a
-- `authenticated` de proposito desde 20261204220000 e 20261207280000. O risco que existia
-- era cross-tenant (recalcular a organizacao alheia), e e exatamente esse que fecha aqui.
--
-- Quem perde acesso: usuario logado sem vinculo com `_org_id` -> 42501 (antes era aceito
-- em silencio e o RLS do chamador devolvia "0 atualizados").

CREATE OR REPLACE FUNCTION public.refresh_org_scores(_org_id uuid)
RETURNS TABLE(leads_atualizados integer, deals_atualizados integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
  v_leads int := 0;
  v_deals int := 0;
  r record;
  v_privileged boolean;
begin
  -- service_role publica a claim em request.jwt.claims; cron e migration abrem
  -- conexao como um dos papeis de sistema (session_user real).
  v_privileged :=
       coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') = 'service_role'
    OR coalesce(nullif(current_setting('request.jwt.role', true), ''), '') = 'service_role'
    OR session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin',
                        'supabase_storage_admin', 'supabase_realtime_admin')
    OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'admin'::public.app_role));

  -- GUARD: nao troque por current_user. Em SECURITY DEFINER current_user e o dono da
  -- funcao, nao quem chamou -- foi esse o defeito do guard central ate a #535.
  IF NOT v_privileged THEN
    IF auth.uid() IS NULL
       OR NOT EXISTS (
         SELECT 1 FROM public.organization_members om
          WHERE om.organization_id = _org_id
            AND om.user_id = auth.uid()
            AND om.deleted_at IS NULL
       ) THEN
      RAISE EXCEPTION 'Proibido: refresh_org_scores exige vinculo com a organizacao ou service_role'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  for r in select id from public.stakeholders
           where organization_id = _org_id loop
    perform public.refresh_lead_score(r.id);
    v_leads := v_leads + 1;
  end loop;

  for r in select id from public.deals
           where organization_id = _org_id and deleted_at is null loop
    perform public.refresh_deal_prediction(r.id);
    v_deals := v_deals + 1;
  end loop;

  return query select v_leads, v_deals;
end;
$function$;

COMMENT ON FUNCTION public.refresh_org_scores(uuid) IS
  'Recalcula score de lead e predicao de deal da organizacao alvo. Exige vinculo com a '
  'organizacao ou service_role (cron/edge); qualquer outro chamador recebe 42501.';

GRANT EXECUTE ON FUNCTION public.refresh_org_scores(uuid) TO authenticated, service_role;
