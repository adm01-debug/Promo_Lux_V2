-- =============================================================================
-- Etapa 239: os cinco indices recriados com sufixo _org_id
-- =============================================================================
-- 20260514211631_6b19ac15-...sql:10-14 recriou com sufixo `_org_id` cinco
-- indices que ja existiam com sufixo `_org` (20260422204526_286c913d-...sql).
-- Conferido migration por migration: os cinco JA FORAM removidos no
-- versionado, por migrations ja aplicadas em producao:
--
--   idx_deals_org_id         20260711192630_fcde3421-...sql:21  (par: idx_deals_org,         20260422204526:114)
--   idx_workflow_runs_org_id 20260711192630_fcde3421-...sql:22  (par: idx_workflow_runs_org, 20260422204526:240)
--   idx_companies_org_id     20260712115310_a6b5f87c-...sql:4   (par: idx_companies_org,     20260422204526:72)
--   idx_campaigns_org_id     20260712115533_494285b7-...sql:5   (par: idx_campaigns_org,     20260422204526:198)
--   idx_stakeholders_org_id  20260712115533_494285b7-...sql:6   (par: idx_stakeholders_org,  20260422204526:93)
--
-- Esta migration e, portanto, NO-OP no replay limpo. Ela existe para fechar a
-- etapa de forma verificavel sem acesso SQL ao projeto oficial
-- (pttzwlbidamibjssqiqb): se o alvo tiver drift e algum dos cinco ainda
-- existir lá, o DROP IF EXISTS o remove; se nao existir, nada acontece.
-- Os cinco pares `_org` continuam criados e nunca foram derrubados.
-- =============================================================================

DROP INDEX IF EXISTS public.idx_companies_org_id;
DROP INDEX IF EXISTS public.idx_deals_org_id;
DROP INDEX IF EXISTS public.idx_stakeholders_org_id;
DROP INDEX IF EXISTS public.idx_campaigns_org_id;
DROP INDEX IF EXISTS public.idx_workflow_runs_org_id;
