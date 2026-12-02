-- =============================================================================
-- Etapa 234/238-242 do plano de QA -- Etapa 238: deduplicar automation_execution_logs
-- =============================================================================
-- public.automation_execution_logs tem TRES indices com a MESMA definicao
-- (organization_id, created_at DESC), criados em migrations diferentes com
-- nomes diferentes:
--
--   idx_autoexec_org_created        20260712185444_c1c9c166-...sql:36  (mantido)
--   idx_automation_logs_org_date    20260715170411_d78dbcae-...sql:8-9 (removido)
--   idx_automation_logs_org_created 20260721202447_89e985ca-...sql:31  (removido)
--
-- Mantem-se o mais antigo, criado junto com a tabela. Nenhum dos tres nomes
-- aparece em scripts/schema-drift-baseline.txt, logo os tres existem no alvo
-- (o guarda de drift so lista o que o diff reporta como ausente).
--
-- Definicao exata dos removidos, para reverter:
--   CREATE INDEX idx_automation_logs_org_date
--     ON public.automation_execution_logs (organization_id, created_at DESC);
--   CREATE INDEX idx_automation_logs_org_created
--     ON public.automation_execution_logs (organization_id, created_at DESC);
--
-- Sem CONCURRENTLY: o CLI do Supabase aplica cada arquivo de migration dentro
-- de uma transacao (`supabase migration up` / integracao do GitHub) e
-- DROP INDEX CONCURRENTLY nao roda em bloco transacional. Nenhuma das 281
-- migrations do repo usa CONCURRENTLY, pelo mesmo motivo.
-- =============================================================================

DROP INDEX IF EXISTS public.idx_automation_logs_org_date;
DROP INDEX IF EXISTS public.idx_automation_logs_org_created;
