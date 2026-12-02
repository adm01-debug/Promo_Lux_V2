-- =============================================================================
-- Etapa 250 — Medir e registrar o tamanho das maiores tabelas (achado G19-2)
-- =============================================================================
-- Levantamento, não correção: SÓ LEITURA. Nenhum statement aqui escreve, cria
-- objeto ou apaga linha. Pode rodar em produção.
--
-- Motivo: `docs/ESTADO_ATUAL.md` §R2 registra uma tabela de log que chegou a
-- 1 GB antes de ganhar política de retenção. Espaço é custo direto e tabela
-- grande sem limpeza só cresce. Cada retenção nova vira etapa própria, com
-- aprovação do dono, porque apaga dado.
--
-- Uso: bash scripts/medir-tamanho-relacoes.sh   (exige SUPABASE_DB_URL)
-- =============================================================================

\echo ''
\echo '=== 1. As dez maiores relacoes (tabela + indices + TOAST) ==================='

SELECT
  c.relname                                            AS relacao,
  pg_size_pretty(pg_total_relation_size(c.oid))        AS total,
  pg_size_pretty(pg_table_size(c.oid))                 AS dados,
  pg_size_pretty(pg_indexes_size(c.oid))               AS indices,
  pg_total_relation_size(c.oid)                        AS total_bytes,
  COALESCE(s.n_live_tup, 0)                            AS linhas_vivas,
  COALESCE(s.n_dead_tup, 0)                            AS linhas_mortas
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
LEFT JOIN pg_stat_all_tables s ON s.relid = c.oid
WHERE n.nspname = 'public'
  AND c.relkind IN ('r', 'p')
ORDER BY pg_total_relation_size(c.oid) DESC
LIMIT 10;

\echo ''
\echo '=== 2. Taxa de crescimento (desde a ultima zeragem de estatisticas) ========'
\echo '--- insercoes_por_dia e aproximacao: n_tup_ins / dias desde stats_reset.   '
\echo '--- Se stats_reset for recente, o numero subestima o historico.            '

WITH reset AS (
  SELECT GREATEST(
           EXTRACT(EPOCH FROM (now() - COALESCE(stats_reset, now() - interval '1 day'))) / 86400,
           0.01
         ) AS dias
  FROM pg_stat_database
  WHERE datname = current_database()
)
SELECT
  s.relname                                               AS relacao,
  pg_size_pretty(pg_total_relation_size(s.relid))         AS total,
  s.n_tup_ins                                             AS insercoes,
  s.n_tup_del                                             AS remocoes,
  round((s.n_tup_ins / reset.dias)::numeric, 1)           AS insercoes_por_dia,
  CASE
    WHEN s.n_tup_ins = 0 THEN 'sem insercao no periodo'
    WHEN s.n_tup_del = 0 THEN 'SO CRESCE: nenhuma remocao no periodo'
    ELSE round((100.0 * s.n_tup_del / s.n_tup_ins)::numeric, 1) || '% das insercoes foram removidas'
  END                                                     AS balanco
FROM pg_stat_all_tables s
CROSS JOIN reset
WHERE s.schemaname = 'public'
ORDER BY pg_total_relation_size(s.relid) DESC
LIMIT 10;

\echo ''
\echo '=== 3. Quais relacoes aparecem em alguma funcao de limpeza =================='
\echo '--- Procura DELETE/TRUNCATE no corpo das funcoes de public.               '
\echo '--- Ausencia aqui NAO prova que nao ha limpeza: a rotina pode estar numa  '
\echo '--- edge function ou num comando de cron (secao 4).                       '

WITH maiores AS (
  SELECT c.oid, c.relname
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
  ORDER BY pg_total_relation_size(c.oid) DESC
  LIMIT 10
),
limpadoras AS (
  SELECT p.proname, p.prosrc
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prosrc ~* '(delete\s+from|truncate)'
)
SELECT
  m.relname                                   AS relacao,
  pg_size_pretty(pg_total_relation_size(m.oid)) AS total,
  COALESCE(
    string_agg(DISTINCT l.proname, ', ' ORDER BY l.proname),
    '— NENHUMA funcao de limpeza encontrada —'
  )                                           AS funcoes_que_apagam
FROM maiores m
LEFT JOIN limpadoras l
  ON l.prosrc ~* ('(delete\s+from|truncate)[^;]{0,120}\m' || m.relname || '\M')
GROUP BY m.relname, m.oid
ORDER BY pg_total_relation_size(m.oid) DESC;

\echo ''
\echo '=== 4. Indices nunca usados nas dez maiores relacoes ======================='
\echo '--- Indice sem leitura desde o ultimo stats_reset: espaco pago e escrita  '
\echo '--- mais lenta sem retorno. Conferir antes de propor remocao.             '

WITH maiores AS (
  SELECT c.oid
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
  ORDER BY pg_total_relation_size(c.oid) DESC
  LIMIT 10
)
SELECT
  i.relname                                     AS relacao,
  i.indexrelname                                AS indice,
  pg_size_pretty(pg_relation_size(i.indexrelid)) AS tamanho,
  i.idx_scan                                    AS leituras
FROM pg_stat_all_indexes i
JOIN maiores m ON m.oid = i.relid
WHERE i.idx_scan = 0
ORDER BY pg_relation_size(i.indexrelid) DESC;
