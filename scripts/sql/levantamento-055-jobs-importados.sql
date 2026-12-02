-- ---------------------------------------------------------------------------
-- ETAPA 055 (achado G16-3) — levantamento, SOMENTE LEITURA
-- ---------------------------------------------------------------------------
-- Quantos `scrape_jobs` entraram na base de cada cliente pela listagem
-- COMPARTILHADA do fornecedor, antes da etapa 054.
--
-- O que o codigo antigo fazia: `gmaps-proxy` chamava
-- `GET https://gmaps.atomicabr.com.br/api/v1/jobs` (endpoint sem credencial,
-- compartilhado entre os clientes do fornecedor) e, para CADA job devolvido,
-- executava `insert({ user_id, organization_id, external_id: job.ID,
-- name: job.Name, config: job.Data })`. Hoje a listagem so ATUALIZA job que a
-- organizacao ja tem (`supabase/functions/gmaps-proxy/index.ts:286-324`).
--
-- Como um job importado se distingue de um job legitimo:
--   * `trace_id IS NULL` — o `create` local sempre grava `trace_id`
--     (`gmaps-proxy/index.ts:431`); a importacao nunca gravava.
--   * `external_id IS NOT NULL` — veio do fornecedor.
--   * `config` sem a chave `keywords` — o `create` local monta o `config` com
--     `keywords/lang/lat/lon/...` (`gmaps-proxy/index.ts:400-418`); a
--     importacao copiava o `Data` do fornecedor, com outras chaves.
--   * `started_at IS NULL` — a importacao nunca marcava inicio.
-- Os quatro sinais sao reportados separadamente: se divergirem, o dono ve a
-- divergencia em vez de um numero unico que esconde a duvida.
--
-- Rodar com (SOMENTE LEITURA, projeto OFICIAL pttzwlbidamibjssqiqb):
--   psql "$SUPABASE_DB_URL" -f scripts/sql/levantamento-055-jobs-importados.sql
-- ---------------------------------------------------------------------------

\echo '== 055.1 — por organizacao: jobs com cara de importados =='

SELECT
  j.organization_id,
  o.name                                                      AS organizacao,
  count(*)                                                    AS jobs_com_external_id,
  count(*) FILTER (WHERE j.trace_id IS NULL)                   AS sem_trace_id,
  count(*) FILTER (WHERE NOT (j.config ? 'keywords'))          AS config_fora_do_padrao_local,
  count(*) FILTER (WHERE j.started_at IS NULL)                 AS nunca_iniciados,
  count(*) FILTER (
    WHERE j.trace_id IS NULL
      AND NOT (j.config ? 'keywords')
  )                                                            AS suspeitos_pelos_dois_sinais,
  min(j.created_at)                                            AS mais_antigo,
  max(j.created_at)                                            AS mais_recente,
  coalesce(sum(j.results_count), 0)                            AS resultados_somados
FROM public.scrape_jobs j
LEFT JOIN public.organizations o ON o.id = j.organization_id
WHERE j.source = 'gmaps'
  AND j.external_id IS NOT NULL
GROUP BY j.organization_id, o.name
ORDER BY suspeitos_pelos_dois_sinais DESC, jobs_com_external_id DESC;

\echo '== 055.2 — total consolidado =='

SELECT
  count(*)                                                     AS jobs_com_external_id,
  count(DISTINCT j.organization_id)                            AS organizacoes_afetadas,
  count(*) FILTER (
    WHERE j.trace_id IS NULL
      AND NOT (j.config ? 'keywords')
  )                                                            AS suspeitos_pelos_dois_sinais
FROM public.scrape_jobs j
WHERE j.source = 'gmaps'
  AND j.external_id IS NOT NULL;

\echo '== 055.3 — mesmo external_id em mais de uma organizacao (vazamento cruzado) =='

SELECT
  j.external_id,
  count(DISTINCT j.organization_id)                            AS organizacoes,
  array_agg(DISTINCT j.organization_id)                        AS quais,
  min(j.created_at)                                            AS mais_antigo
FROM public.scrape_jobs j
WHERE j.source = 'gmaps'
  AND j.external_id IS NOT NULL
GROUP BY j.external_id
HAVING count(DISTINCT j.organization_id) > 1
ORDER BY organizacoes DESC, mais_antigo
LIMIT 100;

\echo '== 055.4 — empresas gravadas a partir desses jobs (o que chegou na carteira) =='

SELECT
  j.organization_id,
  count(DISTINCT r.id)                                         AS resultados,
  count(DISTINCT r.company_id)                                 AS empresas_vinculadas
FROM public.scrape_jobs j
JOIN public.scrape_results r ON r.job_id = j.id
WHERE j.source = 'gmaps'
  AND j.external_id IS NOT NULL
  AND j.trace_id IS NULL
  AND NOT (j.config ? 'keywords')
GROUP BY j.organization_id
ORDER BY empresas_vinculadas DESC;
