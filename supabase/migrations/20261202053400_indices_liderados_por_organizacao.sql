-- =============================================================================
-- Etapa 242: indices liderados por organization_id
-- =============================================================================
-- Varredura sobre as 310 migrations: das 83 tabelas com coluna
-- organization_id (fonte: src/integrations/supabase/__tests__/
-- org-scoped-tables.fixture.json, gerada por
-- scripts/ci/gerar-org-scoped-fixture.mjs), 8 nao tem nenhum `CREATE INDEX`
-- cuja PRIMEIRA coluna seja organization_id. Conferindo tabela por tabela,
-- essas 8 se separam em tres casos:
--
-- (A) JA COBERTAS -- organization_id e a PRIMARY KEY da tabela, logo o indice
--     unico implicito da PK ja e liderado por ela. Nada a fazer; criar outro
--     indice seria desperdicio de espaco e escrita:
--       api_latency_alert_settings   20260712220855_4ed03020-...sql:28
--       org_violation_alert_settings 20260423143453_ee5b0d4b-...sql:14
--       org_scrape_rate_limits       20260721160317_0ec1e345-...sql:4
--       org_retry_policies           20260721204338_c3449eb5-...sql:15
--     (a contagem de 8 do achado olhou apenas `CREATE INDEX`.)
--
-- (B) DELIBERADAMENTE FORA -- feature_flags. A decisao registrada em
--     20261125170000_feature_flags_escrita_admin.sql:18 e que "as flags sao
--     globais (organization_id IS NULL)", e a policy de leitura e
--     `organization_id IS NULL OR organization_id = default_org_for_current_user()`
--     (20260513143000:46). Indice sobre uma coluna com um unico valor distinto
--     (NULL) numa tabela de poucas linhas nunca sera escolhido pelo planner.
--
-- (C) LACUNA REAL -- as tres abaixo. organization_id e NOT NULL (ou povoado
--     pelas edges) e nenhum indice e liderado por ela, enquanto a RLS
--     acrescenta o filtro por organizacao em toda leitura.
--
-- Coluna de ordenacao escolhida por tabela, com a evidencia da tela/edge:
--   campaign_replies        -> received_at DESC
--       src/components/lux/campaigns/CampaignTrackingDrawer.tsx:116-121
--       (.order("received_at", { ascending: false }).limit(50))
--   lusha_dm_search_history -> created_at DESC
--       src/components/lux/LushaIntelligenceView.tsx:120-125
--       (.order("created_at", { ascending: false }).limit(200))
--   campaign_messages       -> created_at DESC
--       sem tela de listagem hoje; created_at DESC e a convencao do repo para
--       o par (organization_id, data) e serve a leitura por organizacao mais
--       recente primeiro. O caminho por recipient_id/step_index continua
--       atendido por idx_campaign_messages_recipient_step_unique
--       (20260711164350:14-15).
--
-- Sem CONCURRENTLY: o CLI do Supabase aplica cada arquivo de migration dentro
-- de uma transacao e CREATE INDEX CONCURRENTLY nao roda em bloco
-- transacional. Consequencia a avaliar antes do merge: cada CREATE INDEX abaixo
-- bloqueia escrita na tabela durante a construcao.
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_campaign_messages_org_created
  ON public.campaign_messages (organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campaign_replies_org_received
  ON public.campaign_replies (organization_id, received_at DESC);

CREATE INDEX IF NOT EXISTS idx_lusha_dm_hist_org_created
  ON public.lusha_dm_search_history (organization_id, created_at DESC);
