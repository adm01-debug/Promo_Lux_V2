-- ---------------------------------------------------------------------------
-- ETAPA 057 (achado G16-2) — levantamento, SOMENTE LEITURA
-- ---------------------------------------------------------------------------
-- Quantas entregas de webhook estao acumuladas, por estado e por idade, ANTES
-- de a etapa 056 ligar o agendamento do `webhook-dispatcher`.
--
-- Por que importa: o gatilho de banco enfileira a entrega com
-- `status = 'pending'` (`20260422203255_*.sql:113`, gatilhos em `:119-124`),
-- mas nenhuma migration agenda o entregador — o unico chamador no repositorio
-- e o botao de reenvio da interface (`src/hooks/useWebhooks.ts:125`). Se o
-- acumulo for grande e antigo, ligar o agendamento dispara avisos velhos nos
-- endpoints dos clientes de uma vez. O dono decide: descartar as antigas antes
-- de ligar, ou entregar tudo.
--
-- Rodar com (SOMENTE LEITURA, projeto OFICIAL pttzwlbidamibjssqiqb):
--   psql "$SUPABASE_DB_URL" -f scripts/sql/levantamento-057-entregas-webhook.sql
-- ---------------------------------------------------------------------------

\echo '== 057.1 — por estado e faixa de idade =='

SELECT
  d.status,
  CASE
    WHEN d.created_at >= now() - interval '24 hours' THEN '1. ate 24h'
    WHEN d.created_at >= now() - interval '7 days'   THEN '2. 1-7 dias'
    WHEN d.created_at >= now() - interval '30 days'  THEN '3. 7-30 dias'
    WHEN d.created_at >= now() - interval '90 days'  THEN '4. 30-90 dias'
    ELSE                                                  '5. mais de 90 dias'
  END                                   AS faixa_idade,
  count(*)                              AS entregas,
  count(DISTINCT d.webhook_id)          AS webhooks_distintos,
  count(DISTINCT d.user_id)             AS usuarios_distintos,
  min(d.created_at)                     AS mais_antiga,
  max(d.created_at)                     AS mais_recente,
  max(d.attempts)                       AS maior_numero_de_tentativas
FROM public.webhook_deliveries d
GROUP BY d.status, faixa_idade
ORDER BY d.status, faixa_idade;

\echo '== 057.2 — o que o agendamento pegaria no primeiro ciclo (pending + retrying) =='
-- `webhook-dispatcher` busca exatamente estes dois estados
-- (`supabase/functions/webhook-dispatcher/index.ts:136`, e o claim atomico
-- de `:162` confirma na hora de travar a linha).

SELECT
  count(*)                                                        AS a_entregar_agora,
  count(*) FILTER (WHERE d.created_at < now() - interval '7 days') AS mais_velhas_que_7_dias,
  count(*) FILTER (WHERE d.created_at < now() - interval '30 days')AS mais_velhas_que_30_dias,
  count(DISTINCT d.webhook_id)                                    AS endpoints_que_receberiam,
  min(d.created_at)                                               AS mais_antiga
FROM public.webhook_deliveries d
WHERE d.status IN ('pending', 'retrying');

\echo '== 057.3 — por organizacao dona do webhook (quem recebe a enxurrada) =='

SELECT
  coalesce(d.organization_id, w.organization_id) AS organization_id,
  o.name                                AS organizacao,
  count(*)                              AS a_entregar_agora,
  count(DISTINCT w.id)                  AS endpoints,
  min(d.created_at)                     AS mais_antiga
FROM public.webhook_deliveries d
LEFT JOIN public.webhooks w ON w.id = d.webhook_id
LEFT JOIN public.organizations o
       ON o.id = coalesce(d.organization_id, w.organization_id)
WHERE d.status IN ('pending', 'retrying')
GROUP BY coalesce(d.organization_id, w.organization_id), o.name
ORDER BY a_entregar_agora DESC;

\echo '== 057.4 — entregas presas em "enviando"/sem consumidor (etapa 058) =='
-- O estado de travamento do dispatcher nao e coberto por `reap_stuck_queue_tasks`
-- (ver etapa 058). Se existir estado fora da lista do CHECK original, aparece aqui.

SELECT
  d.status,
  count(*)        AS entregas,
  min(d.created_at) AS mais_antiga
FROM public.webhook_deliveries d
WHERE d.status NOT IN ('pending', 'retrying', 'success', 'failed')
GROUP BY d.status
ORDER BY entregas DESC;

\echo '== 057.5 — ha sinal de que o entregador JA rodou alguma vez? =='
-- `delivered_at` so e gravado pelo `webhook-dispatcher`. Zero aqui = o
-- entregador nunca entregou nada nesta base.

SELECT
  count(*) FILTER (WHERE d.delivered_at IS NOT NULL) AS entregas_concluidas,
  max(d.delivered_at)                                AS ultima_entrega,
  count(*)                                           AS total_de_entregas
FROM public.webhook_deliveries d;
