# Auditoria D — Integrações (planejado nos docs × implementado)

Repo: `o repositório` (HEAD da sessão, 2026-11-28). Somente leitura. Sem acesso SQL ao banco de produção
`pttzwlbidamibjssqiqb` e o snapshot `docs/contexto/supabase/` **ainda não existe** na branch `contexto`
(`git show origin/contexto:docs/contexto/00-INDEX.md` → "banco real … ainda não gerado"). Tudo que depende de estado
de produção, secrets configurados ou serviço externo = **NÃO VERIFICÁVEL**.

## Contagem por status

| Status | Qtd |
|---|---:|
| AUSENTE | 25 |
| PARCIAL | 36 |
| NÃO VERIFICÁVEL | 17 |
| IMPLEMENTADO | 47 |
| **Total** | **125** |

## Documentos cobertos
1. `docs/ORACLE_V2.md` (O)
2. `docs/LUSHA-INTEGRATION.md` (L)
3. `docs/AUDITORIA_FIRECRAWL.md` (F)
4. `docs/pesquisa-oss-linkedin-enrichment.md` (P)
5. `docs/apify-mock-mode.md` (A)
6. `docs/webhooks.md` (W)
7. `docs/estado/04-integracoes.md` (I)
8. `docs/agentes/servicos-externos.md` (S)
9. `docs/LGPD.md` (G)

Fontes de evidência auxiliares: `inventario/estado/edges.json` (gerado 2026-11-24, 65 edges), `rg` no repo,
`graphify query` para orientação.

---

## Itens AUSENTE / PARCIAL / NÃO VERIFICÁVEL (detalhados)

### docs/ORACLE_V2.md

| # | Item planejado (como o doc descreve) | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando e resultado) | O que falta exatamente |
|---|---|---|---|---|---|
| O1 | Vault self-hosted `supabase.atomicabr.com.br` guarda cookies `lusha`, `leadcontact`, `linkedin` renovados por automação externa | ORACLE_V2.md:13, 76-82 | NÃO VERIFICÁVEL | Código lê o vault: `supabase/functions/_shared/cookies.ts:7,74` (3 serviços); `lusha-search/index.ts:62` fallback hardcoded `https://supabase.atomicabr.com.br`. A automação de renovação vive fora do repo | Confirmar no self-hosted que a automação roda e que os 3 cookies estão `healthy` (fora do alcance do repo) |
| O2 | Unique **total** `(organization_id, linkedin_public_id)` — exigido pelo `onConflict` de `oracle-search-decisors/index.ts:626` e `lusha-search/index.ts:483` | ORACLE_V2.md:91-94 | PARCIAL | Produção tem o índice **total** (medido 2026-12-12: `UNIQUE (organization_id, linkedin_public_id)` sem `WHERE`), mas o **replay não chega nele**: `20260715164721_…sql:21-23` cria o índice **parcial** (`WHERE linkedin_public_id IS NOT NULL`), `20261205220000_indice_unico_linkedin_public_id.sql` tenta o total mas o guard é `IF NOT EXISTS` **por nome** — no replay o nome já existe (criado parcial) — e **nenhuma migration faz `DROP`** do parcial. Ou seja: `supabase db reset`, staging e ambiente novo terminam em **42P10 em todo upsert**, e produção diverge do histórico (correção manual). | Fix pronto na **PR #533** (`20261212030000_indice_lusha_total_no_replay.sql`): troca o parcial pelo total, idempotente e guardado contra duplicatas. Provado em Postgres 15 efêmero 5/5: replay reproduz o parcial → upsert falha 42P10 → após a migration índice total e upsert passa; várias linhas com `linkedin_public_id NULL` seguem aceitas; duplicata real rejeitada; reaplicar é no-op. |
| O3 | Constantes do pipeline (entityTypeId 1328, categoryId 284, estágios, enums de departamento) "vivem em `_shared/bitrix-constants.ts`" | ORACLE_V2.md:101-103 | PARCIAL | Arquivo não existe (`ls supabase/functions/_shared` → só `bitrix-client.ts`). Constantes estão em `_shared/bitrix-client.ts:6-13` | Funcional; doc aponta caminho errado (doc defasado) |
| O4 | Leads chegam ao Bitrix24 (contato + card CADASTRADO/DUPLICADO) | ORACLE_V2.md:45-55 | NÃO VERIFICÁVEL | Código completo (ver IMPLEMENTADO). Nenhuma tabela local prova entrega; `BITRIX_WEBHOOK_BASE` só existe como secret (`_shared/bitrix-client.ts:59-60`) | Checar no Bitrix (pipeline 1328/284) se há cards criados por `oracle-push-bitrix`, ou contar `lusha_contacts.enrichment_status in ('sent_to_bitrix','bitrix_duplicate')` em produção |
| O5 | Rollback: "edges antigas `lusha-decision-makers` / `lusha-reveal` seguem funcionando" | ORACLE_V2.md:122 | NÃO VERIFICÁVEL | Edges existem e têm chamador em `src/` (edges.json: `src:1` cada). Ambas leem `LUSHA_API_KEY` (API pública paga — edges.json `segredos_lidos`) | Se `LUSHA_API_KEY` está configurada e válida é estado de painel. Rollback consome crédito pago, ao contrário do Oracle v2 |

### docs/LUSHA-INTEGRATION.md

| # | Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| L1 | `SUPABASE_EXTERNAL_ANON_KEY` configurada via Lovable Settings → Secrets | LUSHA-INTEGRATION.md:60, 62-65 | NÃO VERIFICÁVEL | Lida em `lusha-search`, `lusha-cookie-health`, `vault-cookie-health`, `oracle-cookies-preflight` (edges.json). Doc ainda manda configurar no **Lovable**, que é legado/morto (AGENTS.md §Serviços) | Confirmar secret no projeto `pttzwlbidamibjssqiqb` (`supabase secrets list`); corrigir instrução para Supabase/Vercel |
| L2 | View `cookies_health_dashboard` no self-hosted para status/renovação de cookie | LUSHA-INTEGRATION.md:72-84, 145, 156-159 | NÃO VERIFICÁVEL | Não existe no repo LUX (`rg cookies_health_dashboard supabase/migrations` → 0); vive no banco self-hosted externo | Fora do repo |
| L3 | `lusha_search_sessions.enrichment_rate` é **GENERATED** | LUSHA-INTEGRATION.md:108 | PARCIAL | Coluna é `NUMERIC` comum: `supabase/migrations/20260715164000_search_sessions_redeclara.sql:36`; nenhuma edge grava `enrichment_rate` (`rg enrichment_rate supabase/functions` → 0) | Coluna nunca é preenchida (nem gerada, nem escrita). Ou gerar (DDL) ou calcular na view `…enrichment_rate_pct` (`20261124070000_baseline_drift_schema_logico.sql:345`) e corrigir doc |
| L4 | `lusha_contacts.first_name` é **GENERATED**; `enrichment_status` ∈ pending/found/not_found | LUSHA-INTEGRATION.md:118, 125 | PARCIAL | `first_name TEXT` comum (`20260715135053_…sql:22`); default `'pending'` (`:42`), mas o código usa `pending_enrichment`, `enriching`, `enriched`, `not_found`, `pushing_bitrix`, `sent_to_bitrix`, `bitrix_duplicate`, `error_*` (`oracle-enrich-contact/index.ts:292`, `oracle-push-bitrix/index.ts:69,178,255,278`) | Doc defasado (schema e máquina de estados) |
| L5 | Status "✅ Implementado (aguardando renovação de cookie Lusha)" | LUSHA-INTEGRATION.md:4 | NÃO VERIFICÁVEL | Saúde do cookie é estado do vault externo; LUX expõe via `lusha-cookie-health` (`src/components/lux/lusha/LushaCookieHealthBanner.tsx:28`) | Consultar `vault-cookie-health` em produção |
| L6 | Controle de crédito/histórico Lusha (`lusha_credit_usage_log`, `lusha_dm_search_history`) — citado em 04-integracoes #7 | 04-integracoes.md:54 | PARCIAL | **Nenhum escritor** em edges ou migrations (`rg "lusha_credit_usage_log\|lusha_dm_search_history" supabase/functions` → só `_shared/rlsTableRegistry.ts:87` de teste RLS; `rg "INSERT INTO .*lusha_(credit_usage_log\|dm_search_history)" supabase/migrations` → 0). O front **lê** `lusha_dm_search_history` com realtime (`src/components/lux/LushaIntelligenceView.tsx:120,146`) | Tela lê tabela que nada escreve → sempre vazia. Falta gravar histórico em `oracle-search-decisors`/`lusha-decision-makers` e consumo de crédito em `lusha-reveal`/`lusha-decision-makers` (as que usam `LUSHA_API_KEY`), ou remover a leitura |
| L7 | `lusha-search` usa cliente compartilhado (regra de `servicos-externos.md`: "não crie fetch solto") | servicos-externos.md:7-9 × LUSHA-INTEGRATION.md:27-34 | PARCIAL | `lusha-search/index.ts:105-111` faz `fetch` próprio para `dashboard-services.lusha.com/v2/filters/companyName`, duplicando `_shared/lusha-client.ts:21-22,180-229` que o Oracle usa | Duas implementações do mesmo cliente Lusha (divergência de headers/retry/circuit breaker). Migrar `lusha-search` para `_shared/lusha-client.ts` |

### docs/AUDITORIA_FIRECRAWL.md

| # | Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| F1 | G2 — Extract JSON estruturado (URL + schema → JSON via AI Gateway Gemini 2.5 Flash) | AUDITORIA_FIRECRAWL.md:38, 73, 117 | PARCIAL | Edge existe: `supabase/functions/web-scrape-extract/index.ts:15-18,77` (`google/gemini-2.5-flash`, lê `LOVABLE_API_KEY`). Hook `useWebScrapeExtract` (`src/hooks/useWebScrape.ts:123`) **não tem nenhum consumidor** (`rg useWebScrapeExtract src` → só a definição); `WebScrapeView.tsx` usa só enqueue/tasks/status/state | Sem UI para disparar extract. Saída do LLM não é validada com Zod `strict()` (mitigação exigida em AUDITORIA_FIRECRAWL.md:135) — o edge só valida o *input* (`:15-18`) |
| F2 | G3 — Map/Crawl restrito a domínio (BFS, descobrir `/contato`, `/equipe`) | AUDITORIA_FIRECRAWL.md:35-36, 74 | AUSENTE | `rg -n "maxDepth\|sitemap\.xml\|crawl\(" supabase/functions` → nada além de comentários de robots; worker processa 1 URL por task (`web-scrape-worker/index.ts:10-17`) | Edge/rotina de descoberta de URLs e enfileiramento recursivo com limite de profundidade |
| F3 | G4 — Search web + scrape top-N | AUDITORIA_FIRECRAWL.md:37, 75 | AUSENTE | Nenhum provedor de busca web no código | Provedor de search + edge + UI |
| F4 | G5 — Screenshot de página | AUDITORIA_FIRECRAWL.md:39, 76 | AUSENTE | `formats` aceita só `markdown\|html\|links` (`src/hooks/useWebScrape.ts:37`) | Headless browser (incompatível com Deno edge, ver doc §6) |
| F5 | Branding (cores/fontes/logo) | AUDITORIA_FIRECRAWL.md:40, 76 | AUSENTE | idem | — |
| F6 | Summary por página | AUDITORIA_FIRECRAWL.md:41 | AUSENTE | idem | — |
| F7 | Opção A (recomendação curto prazo): connector Firecrawl + 1 edge proxy + hook `useFirecrawl()` | AUDITORIA_FIRECRAWL.md:84-93, 124 | AUSENTE | `rg -il firecrawl src supabase/functions` → 0 | Foi seguida a Opção C (nativa) no lugar; Opção A nunca implementada (decisão de produto, não bug) |
| F8 | Feature flag `enable_web_scrape` por org para controlar custo | AUDITORIA_FIRECRAWL.md:124 | AUSENTE | `rg enable_web_scrape src supabase` → 0. `web-scrape-enqueue/index.ts` não consulta flag nem `org_rate_limits` | Gate por org e limite de taxa no enqueue |
| F9 | Médio prazo: enriquecimento em massa das empresas do GMaps a partir do site oficial | AUDITORIA_FIRECRAWL.md:126, 72-73 | AUSENTE | `web-scrape-worker` grava só em `web_scrape_results` (`index.ts:16,328-331`); nenhuma referência a `companies` (`rg "companies" supabase/functions/web-scrape-worker/index.ts` → 0); nenhum fluxo company→enqueue no front | Fio empresa(website) → `web-scrape-enqueue` → extract → atualizar `companies` |
| F10 | Fallback Firecrawl para páginas JS-heavy detectadas por heurística (HTML < 5 KB + root vazio) | AUDITORIA_FIRECRAWL.md:126 | PARCIAL | Heurística existe: `_shared/web-scrape/heuristics.ts` (`isEmptyShell`), usada em `web-scrape-worker/index.ts:304-305` — mas resulta em **falha permanente** `spa_empty_shell`, sem fallback | Fallback (Firecrawl ou outro renderizador) inexistente; SPA sempre falha |
| F11 | Proxy deve injetar `organization_id` e validar papel antes de gastar | AUDITORIA_FIRECRAWL.md:93, 137 | PARCIAL | `web-scrape-enqueue/index.ts:76` chama `default_org_for_current_user` com client **service_role** (auth.uid() nulo dentro da RPC) e cai no 1º `organization_members` do usuário (`:78-84`). Não usa a org ativa do front nem papel | Org resolvida pode não ser a org ativa do usuário; sem checagem de papel nem rate limit por org |
| F12 | Registrar base legal da coleta web genérica em `docs/LGPD.md` | AUDITORIA_FIRECRAWL.md:138 | AUSENTE | `docs/LGPD.md` §2.2 (`:16-18`) só cita raspagem Google Maps; nenhuma menção a coleta web, LinkedIn, Lusha ou Instagram (`rg -n "LinkedIn\|Lusha\|Instagram" docs/LGPD.md` → 0) | Seção de base legal para web scrape, enriquecimento de pessoas físicas e Instagram |

### docs/pesquisa-oss-linkedin-enrichment.md (o que foi recomendado implementar)

| # | Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| P1 | Cascata `[Lusha] → [Apollo ou PDL] → [LeadContact] → [Permutação+SMTP]` com validação SMTP/MX final | pesquisa-oss…md:136-148 | PARCIAL | Só a camada Apollo existe, e como fallback de **descoberta** por departamento: `oracle-search-decisors/index.ts:321-325,392-396` (`apolloFilterForLushaDepartments`, breaker `apollo_search`), coluna `lusha_contacts.contact_source` ('lusha'/'apollo') `20260726201409_…sql:2-8`. Enriquecimento email/telefone continua 100% LeadContact (`_shared/leadcontact-client.ts:130,168`) | Camadas PDL, permutação e validação final inexistentes; Apollo não é usado para email/telefone |
| P2 | PoC A — edge `email-validate` `{status: valid\|invalid\|catch_all\|unknown, mx_records, smtp_response}`, chamada pós-enriquecimento em `oracle-enrich-contact`, coluna `email_validation_status` | pesquisa-oss…md:156-161 | PARCIAL | Existe `email-verify` (nome diferente): sintaxe + descartável + role account + MX via `Deno.resolveDns` (`email-verify/index.ts:135-192`), **sem SMTP RCPT TO e sem catch-all**. Só chamada sob demanda pelo badge `src/components/lux/lusha/EmailVerifyBadge.tsx:49`, montado em `OracleV2Panel.tsx:563`. `oracle-enrich-contact` não chama (`rg "email-verify\|verify" oracle-enrich-contact/index.ts` → 0). `rg email_validation_status supabase src` → 0 | Sonda SMTP/catch-all, chamada automática pós-enriquecimento, persistência do resultado, métrica de bounce |
| P3 | PoC B — edge `oracle-enrich-pdl` (People Data Labs), secret `PDL_API_KEY`, coluna `enrichment_source`, badge de fonte | pesquisa-oss…md:163-168 | AUSENTE | `rg -i "peopledatalabs\|PDL_API_KEY\|oracle-enrich-pdl\|enrichment_source" supabase src` → 0 | Tudo (contrato PDL é decisão de custo do dono) |
| P4 | PoC C — `_shared/email-permutator.ts` (nome.sobrenome@, n.sobrenome@…) validado via PoC A | pesquisa-oss…md:170-173 | AUSENTE | `rg -i permutat supabase src` → 0 | Tudo |
| P5 | Rebaixar LeadContact a último recurso | pesquisa-oss…md:146, 179 | AUSENTE | LeadContact segue como único enriquecedor (`oracle-enrich-contact/index.ts:100` `Promise.allSettled([findEmailAll, findPhone])`) | Depende de P2-P4 |
| P6 | **Eliminar** uso automatizado de `li_at`/JSESSIONID (Categoria 1 — risco ToS/LGPD) | pesquisa-oss…md:113, 150 | AUSENTE | Uso automatizado persiste: `_shared/leadcontact-client.ts:169-171` lê cookie `linkedin` do vault e extrai JSESSIONID (`_shared/cookies.ts:112-116`) a cada `findPhone`; `oracle-cookies-preflight/index.ts:33` exige `linkedin` | Remover dependência do cookie LinkedIn no fluxo automático (decisão de negócio/jurídica) |
| P7 | Validação de celular BR (`ignorant`/`phoneintel`) | pesquisa-oss…md:111 | AUSENTE | `rg -i "ignorant\|phoneintel" supabase src` → 0. Só normalização `_shared/phone-br.ts` | Tudo |
| P8 | Canal de opt-out/exclusão para titulares brasileiros | pesquisa-oss…md:127 | PARCIAL | Ver G4/G6/G17 | Ver LGPD |

### docs/apify-mock-mode.md

| # | Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| A1 | `APIFY_MOCK_MODE=true` faz o wrapper `_shared/apify-gateway.ts` servir fixtures em vez de chamar `connector-gateway.lovable.dev/apify`, para validar o motor Instagram | apify-mock-mode.md:3-24 | PARCIAL | Wrapper e fixtures existem (`_shared/apify-gateway.ts:21,145,198-203`; `_shared/apify-fixtures.ts:79,121,222,292` — os 4 actors). **Nenhuma edge usa o cliente Apify**: `rg "apify-gateway" supabase/functions` → só `instagram-worker-health/index.ts:20` importando `getMockStats` e o próprio teste. O worker usa **HikerAPI**: `instagram-worker/index.ts:19` (`HikerClient`) | Mock Apify é código morto: ligar/desligar `APIFY_MOCK_MODE` não altera o motor. Ou o doc vira histórico, ou o worker volta a ter caminho Apify |
| A2 | Worker faz `startActorRun → getRunStatus → getDatasetItems` sem rede | apify-mock-mode.md:31-32 | IMPLEMENTADO (2026-12-12) | `supabase/functions/_shared/apify-gateway.ts` (428 linhas) expõe `startActorRun` (:269), `getRunStatus`, `getDatasetItems` com modo mock/fixtures (`apify-fixtures.ts`) e fault injection; usado por `instagram-worker-health`; testes `apify-gateway.test.ts` | — |
| A3 | Enfileirar via `enqueue-instagram-task` (4 `target_type`) | apify-mock-mode.md:30 | PARCIAL | Edge real chama-se `instagram-enqueue` e aceita os 4 tipos (`instagram-enqueue/index.ts:28,58-62`). **Sem chamador no front**: as menções em `InstagramConnectionPanel.tsx:227` são texto em `<code>`; edges.json conta `src:1` por esse texto | Nenhuma tela enfileira tarefa Instagram — motor só é exercitado por E2E/service role |
| A4 | Resultados em `instagram_scrape_results` com **`raw_items` preservado** e `normalized` populado | apify-mock-mode.md:33-34, 44-46 | PARCIAL | `instagram-worker/index.ts:88-95` grava `normalized: n` e **`raw: null`** | Payload bruto não é preservado (afeta reprocessamento/auditoria) |
| A5 | Limitação "não injeta falhas" | apify-mock-mode.md:46-47 | PARCIAL | Doc defasado: há injeção de falhas via `APIFY_MOCK_FAULTS` (`_shared/apify-gateway.ts:32-98,248,353`) com teste Deno `_shared/apify-gateway.test.ts` — porém sobre o cliente que ninguém usa (A1) | Corrigir doc; falhas reais do motor (Hiker) não têm mock de falha equivalente |

### docs/webhooks.md

| # | Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| W1 | Entrega dispara "quando os eventos selecionados ocorrem" (companies.*, deals.*) | webhooks.md:3, 10 | PARCIAL | Triggers `trg_wh_companies/deals/stakeholders` (`supabase/migrations/20260422203255_…sql:120-125`) chamam `enqueue_webhook_event()` que só seleciona `webhooks WHERE user_id = NEW.user_id` (`:109-111`) | Em org multi-usuário, o webhook só dispara para registros **criados pelo dono do webhook**; mudanças de outros membros da org são ignoradas. Filtro deveria ser por `organization_id` (DDL → dono) |
| W2 | Eventos oferecidos no painel: `scrape_jobs.completed/failed`, `workflows.completed/failed` | (UI do painel citado em webhooks.md:3) | IMPLEMENTADO (2026-12-12) | Painel lista em `src/hooks/useWebhooks.ts:40-41`; emissor no banco: `supabase/migrations/20261205180000_webhook_eventos_de_scrape_e_workflow.sql` | — |
| W3 | Retry: até 5 tentativas com backoff **1m, 5m, 15m, 1h, 6h** | webhooks.md:109 | PARCIAL | `MAX_ATTEMPTS = 5` ok (`webhook-dispatcher/index.ts:13`), mas `nextRetry` = `min(30, 4^n/8)` min → **30s, 2m, 8m, 30m** (`:28-31`) | Janela total ~40 min, não ~7h20 como prometido ao integrador. Ajustar código ou doc |
| W4 | Retentativa automática (entregas `pending`/`retrying` reprocessadas sozinhas) | webhooks.md:109-111 | PARCIAL | Dispatcher só processa lote quando chamado por cron/service_role (`webhook-dispatcher/index.ts:36-42,85-90` — usuário só pode `delivery_id` único). **Não há `cron.schedule` para `webhook-dispatcher` em nenhuma migration** (`rg "cron.schedule" supabase/migrations \| rg -i webhook` → 0; edges.json `migrations: 0`). O comentário `:78-83` presume um "agendamento (cron)" | **Medido 2026-12-12 em produção:** o cron **existe e roda** — `cron.job` tem `webhook-dispatcher-1min` (`* * * * *`, `net.http_post` para `/functions/v1/webhook-dispatcher`), entre 51 jobs ativos. Retry automático está ligado. O gap real mudou de lado: nenhuma migration agenda esse job, então ambiente novo (replay/DR) nasce sem retry (migration de cron → dono) |

### docs/estado/04-integracoes.md

| # | Item planejado / afirmado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| I1 | Inventário: 37 variáveis `Deno.env.get` distintas | 04-integracoes.md:6, 14-33 | PARCIAL | Hoje são **41** (script python sobre `supabase/functions/**/*.ts` sem `__tests__`); novas fora da tabela: `CRON_ANON_KEY`, `CRON_SERVICE_KEY`, `MCP_SECRET`, `PUBLIC_SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Doc defasado (commit `890c18d`, 2026-08-16) |
| I2 | Contagens de linhas em produção (webhook_deliveries 63, lusha_contacts 12, crons 17/28 etc.) | 04-integracoes.md:41-72 | NÃO VERIFICÁVEL | Sem acesso SQL e sem snapshot `docs/contexto/supabase/` | Rodar `npm run contexto:supabase` com `SUPABASE_DB_URL` |
| I3 | Lovable AI: "`agent_chat_messages` = 0, nenhuma conversa persistida" | 04-integracoes.md:50 | NÃO VERIFICÁVEL | Código **persiste**: `src/components/lux/AIAgentView.tsx:100,130,184` (`insert({ role, content })`) — doc defasado quanto ao código; uso real não verificável | Medir tabela em produção |
| I4 | GMaps: "`scrape_results` = 0 — resultado bruto nunca é persistido" | 04-integracoes.md:51 | NÃO VERIFICÁVEL | Código agora persiste: `gmaps-proxy/index.ts:48-49,530` (`saveScrapeResults`, `_shared/scrape-results-save.ts`), leitura `:641` — doc defasado quanto ao código | Medir tabela em produção |
| I5 | Gmail/Outlook OAuth: `email_accounts` = 0 | 04-integracoes.md:52-53 | NÃO VERIFICÁVEL | Fluxo completo no código (`email-oauth-connect/callback/disconnect`, chamadores `src:2`; envio `campaign-dispatch/index.ts:416-418`) | Depende de `GOOGLE_OAUTH_*`/`MS_OAUTH_*` configurados e de alguém conectar conta |
| I6 | CNPJá: worker com 12.460 execuções e filas vazias | 04-integracoes.md:55 | NÃO VERIFICÁVEL | `cnpj-enrich` chamado por `src/hooks/useCnpjEnrich.ts:124`; fila só recebe item quando não há slot (`cnpj-enrich/index.ts:6`); worker com cron (edges.json `migrations:1`) | Fila vazia pode ser normal (sem estouro de rate). Medir em produção |
| I7 | API pública: `api_keys` = 0, `api_request_logs` = 0 | 04-integracoes.md:56 | NÃO VERIFICÁVEL | UI de emissão existe (`src/components/lux/integrations/ApiKeysPanel.tsx`, `src/hooks/useApiKeys.ts:54`) e `public-api` (314 L) | Uso real |
| I8 | Google Places API (New): flag `use_places_api_new` = false, `requires_connector: google_maps` | 04-integracoes.md:66 | PARCIAL | Edge `gmaps-places-search` (122 L) + toggle `src/components/lux/PlacesApiNewToggle.tsx:11` montado em `GmapsScraperView.tsx`; flag semeada em `20260721160918_…sql:4`; fallback em `_shared/places-fallback.ts` usado por `gmaps-proxy`/`scrape-queue-worker` | Valor atual da flag e `GOOGLE_MAPS_API_KEY` = NÃO VERIFICÁVEL; integração desligada por padrão |
| I9 | Apollo.io: cliente + cache, consumido só por `oracle-search-decisors`, caches vazios | 04-integracoes.md:67 | PARCIAL | Confirmado: único consumidor `oracle-search-decisors/index.ts:29-39,321-396`; sem chave → `apollo_not_configured` (`:322`) | `APOLLO_API_KEY` configurada = NÃO VERIFICÁVEL; só fallback por departamento |
| I10 | Bitrix24: "guard SSRF" | 04-integracoes.md:68 | AUSENTE | `_shared/bitrix-client.ts` não importa `ssrf-guard` (`rg -l ssrf-guard supabase/functions` → só `webhook-dispatcher`, `web-scrape-worker`, `_shared/dns-guard.ts`); URL vem do secret (`:59-61`) | Afirmação falsa no doc (risco baixo: URL controlada por secret) |
| I11 | Apify: consumido por `instagram-connection-status` e `instagram-worker-health`, ambos sem chamador | 04-integracoes.md:69 | PARCIAL | Ambos agora têm chamador (`InstagramConnectionPanel.tsx:87` → `instagram-connection-status`; edges.json `instagram-worker-health src:1`). Mas nenhum usa o cliente Apify para raspar (só `getMockStats`, ver A1) | Apify continua sem tráfego possível |
| I12 | HikerAPI: "nenhum cron, nenhum chamador" | 04-integracoes.md:70 | PARCIAL | Doc defasado: cron `instagram-worker-1min` (`supabase/migrations/20261122280000_cron_instagram_worker.sql:24-31`); DLQ replay ligado ao front (`src/hooks/useDlqReplay.ts:47`). Ainda sem enqueue pelo front (A3) | Tela/ação que enfileire tarefa Instagram |
| I13 | BrightData | 04-integracoes.md:71 | AUSENTE | Só checagem de presença do secret `instagram-connection-status/index.ts:51-56` + dica no painel | Sem cliente, sem chamada, sem tabela |
| I14 | Propostas só em doc: Billing por seat (Stripe/Paddle) | 04-integracoes.md:83 | AUSENTE | `rg -il "paddle" src supabase` → 0; "Stripe" só como assinatura de tecnografia (`technographics-detect/index.ts:68`) | Tudo |
| I15 | ZoomInfo, Hunter, Snov, Cognism, Clearbit | 04-integracoes.md:84 | AUSENTE | `rg -il "zoominfo\|cognism\|hunter\.io\|snov"` → 0. Clearbit só como `<img src="https://logo.clearbit.com/…">` (`src/components/lux/CompanyDetailModal.tsx:243`) — dependência externa não declarada; se o serviço de logo responde hoje = NÃO VERIFICADO | Tudo (decisão de custo) |
| I16 | SSO Enterprise (SAML/OIDC) | 04-integracoes.md:85 | AUSENTE | `rg -il "saml\|signInWithSSO" src supabase` → 0 (há só SCIM: `supabase/functions/scim`) | Tudo |
| I17 | Modelos locais (Ollama) | 04-integracoes.md:86 | AUSENTE | `rg -il ollama` → 0 | Tudo |
| I18 | Data residency por organização | 04-integracoes.md:87 | AUSENTE | `rg -il residency` → 0 | Tudo |
| I19 | Lacuna declarada: "não sei quais secrets estão configurados" | 04-integracoes.md:124 | NÃO VERIFICÁVEL | Continua verdadeiro nesta sessão | `supabase secrets list --project-ref pttzwlbidamibjssqiqb` |

### docs/agentes/servicos-externos.md

| # | Item planejado / regra | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| S1 | "Toda chamada externa passa por `_shared/` — cliente dedicado por provedor; não crie `fetch` solto" | servicos-externos.md:7-9 | PARCIAL | `fetch` direto para provedores externos em `lusha-search/index.ts:105`, `lusha-reveal`, `lusha-decision-makers`, `technographics-detect/index.ts:134`, `cnpj-enrich`, `cnpj-enrich-worker`, `gmaps-places-search` (`rg -l "fetch\(" supabase/functions/*/index.ts`); não há `_shared/cnpja-client.ts` | Regra não é cumprida por ~7 edges |
| S2 | "Saída para host externo passa pelo `_shared/ssrf-guard.ts`" | servicos-externos.md:9 | PARCIAL | Só `webhook-dispatcher` e `web-scrape-worker` importam o guard. **`technographics-detect` faz `fetch(siteUrl, { redirect: "follow" })` com `website_url` vindo do corpo do usuário, sem guard** (`technographics-detect/index.ts:82-85,117-137`; chamado por `src/components/lux/IntentSignalsView.tsx:135`) | **Risco SSRF real**: usuário autenticado pode fazer a edge buscar IP interno/metadata. Aplicar `ssrf-guard` (e redirect manual) |
| S3 | Tabela "Quem está vivo de verdade" | servicos-externos.md:13-30 | PARCIAL | Copiada de 04-integracoes (defasada: tracking, Hiker cron, AI persistência, scrape_results — ver I3, I4, I12, IMPL-I16) | Atualizar junto com 04 |
| S4 | "O `edge-tests-daily.yml` já roda com os **três** [mocks] ligados" | servicos-externos.md:36-37 | PARCIAL | `.github/workflows/edge-tests-daily.yml:77-78`: só `APIFY_MOCK_MODE` e `HIKER_MOCK_MODE`; `APIFY_MOCK_FAULTS` ausente | Doc ou workflow (workflow → chamar o dono) |
| S5 | "Quatro arquivos são Deno-nativos e estão excluídos" do Vitest | servicos-externos.md:42-46 | PARCIAL | `vitest.config.ts:59-69` exclui **9**: + `places-fallback`, `companies-upsert`, `scim-core`, `scrape-results-save`, `selecao-de-orfaos` | Doc defasado |
| S6 | "Nunca ligue mock em produção" | servicos-externos.md:38-39 | NÃO VERIFICÁVEL | Valor de `APIFY_MOCK_MODE`/`HIKER_MOCK_MODE` nos secrets de produção | `supabase secrets list` |

### docs/LGPD.md

| # | Direito/controle prometido | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| G1 | DPO (Encarregado) identificado com contato | LGPD.md:8 | PARCIAL | Placeholder literal `[NOME DO DPO/CONTATO]`; nenhum canal do DPO no app (`rg -i dpo src` → 0) | Nome real + canal publicado (obrigação LGPD art. 41 §1º) — decisão do dono |
| G2 | Dados de prospecção = raspagem Google Maps de PJ; PF "acidental" | LGPD.md:16-18 | PARCIAL | Plataforma coleta **deliberadamente** dados de pessoas físicas: decisores Lusha/Apollo com e-mail/telefone/LinkedIn (`lusha_contacts`, `oracle-*`), Instagram (`instagram_scrape_results`), web scrape (`web_scrape_results`) | Inventário de dados (ROPA) e base legal por fonte; doc não reflete o produto |
| G3 | Base legal "Consentimento" para comunicações de marketing | LGPD.md:23 | AUSENTE | Nenhum registro de consentimento: `rg -il consent supabase/migrations` → 0; `campaign-dispatch` envia a destinatários sem checar base legal (só supressão, `:280-366`) | Tabela/coluna de consentimento (ou declarar legítimo interesse + opt-out), checagem no envio |
| G4 | Confirmação e Acesso: "**o usuário** pode visualizar seus dados e logs de auditoria" (via Configurações) | LGPD.md:27 | PARCIAL | DSAR (acesso/portabilidade/esquecimento/retificação) existe mas é **só admin**: `DsarPanel` montado dentro de `{isAdmin && …}` (`src/components/lux/SettingsView.tsx:288-295`); RPCs exigem `has_org_role(…,'admin')` (`20261126240000_…sql:7-8`; `20261122250000_dsar_lgpd.sql:51-58`). `audit_logs`: admin vê a org; ator comum só vê logs **sem org** (`20261126000000_audit_logs_escopo_organizacao.sql:17-30`) | Usuário comum não vê a própria trilha nem exporta os próprios dados; titular externo (lead) não tem canal — depende de pedido manual ao admin |
| G5 | Anonimização/Eliminação: função **"Excluir Conta"** que remove permanentemente (soft-delete 30d → hard-delete) | LGPD.md:29 | IMPLEMENTADO (2026-12-12) | `supabase/migrations/20261202084000_direito_eliminacao_conta.sql` (tabela `account_deletion_requests`), `supabase/functions/purge-soft-deleted` (hard-delete), `src/hooks/useAccountDeletion.ts` → `AccountDeletionPanel` montado em `SettingsView.tsx:261`, DSAR em `20261205171000_titular_ve_andamento_dsar.sql` | — | `rg -i "excluir conta\|delete account\|deleteAccount" src supabase` → 0; nenhuma edge apaga `auth.users`. O que existe: `erase_subject_data` (pseudonimiza, não apaga, admin) e `purge-soft-deleted` (lixeira de registros, não conta) | Fluxo self-service de exclusão de conta (front + edge com service_role + soft-delete 30d + purge) |
| G6 | MFA **obrigatório** para administradores | LGPD.md:36 | PARCIAL | TOTP opcional (`src/components/lux/settings/MFASetup`, `src/hooks/useMFA.ts`); AAL2 só é exigido de quem já cadastrou fator (`src/contexts/AuthContext.tsx:13-18`, `src/App.tsx:148-150`). Nenhuma regra papel admin ⇒ MFA (`rg -i "aal2\|require_mfa" supabase` → 0) | Forçar enrolamento/AAL2 para `admin`/`owner` (front + RLS com `auth.jwt()->>'aal'`) |
| G7 | Audit Logs de **todas** as ações sensíveis (acesso, alteração, exportação) | LGPD.md:37 | PARCIAL | Alteração: triggers em 13 tabelas (`20261125160000_auditoria_tabelas_criticas.sql:3-8,86-87`). **Sem trigger em `lusha_contacts`** (principal tabela de dados pessoais; `rg "lusha_contacts" 20261125160000_*.sql` → 0). Leitura/acesso não é logado. Exportações CSV (`src/lib/exportCSV.ts`, `useAuditLogExport.ts`) não gravam log; só DSAR grava (`20261122250000_dsar_lgpd.sql:325`) | Trigger de auditoria em `lusha_contacts`/`instagram_scrape_results`/`web_scrape_results`; log de export |
| G8 | Opt-out (titular de campanhas) | LGPD.md:23 (+ pesquisa-oss:127) | PARCIAL | Lista de supressão manual: `EmailSuppressionsView` (`src/lib/viewRegistry.ts:31,68`), respeitada no envio (`campaign-dispatch/index.ts:280-292,360-366`). **Sem link de descadastro no corpo, sem header `List-Unsubscribe`, sem endpoint público** (`rg -i "unsubscribe\|List-Unsubscribe" supabase/functions` → só lógica de supressão) | Link assinado de descadastro (há infra HMAC em `_shared/tracking-signature.ts`) + edge pública que insere em `email_suppressions` |
| G9 | Cobertura do DSAR sobre todos os dados do titular | LGPD.md:27-30 | PARCIAL | `export_subject_data`/`erase_subject_data` cobrem `stakeholders`, `lusha_contacts`, `email_suppressions`, `organization_members`, `profiles`, `deal_activities` (`20261122250000_dsar_lgpd.sql:181-209`; `20261126240000_…sql:118-135`). Não cobrem `campaign_recipients` (e-mail do lead), `instagram_scrape_results`, `web_scrape_results`, `scrape_results`, `companies` | Incluir as tabelas restantes que contêm e-mail/nome de PF |
| G10 | Criptografia em repouso AES-256 e trânsito TLS 1.3 | LGPD.md:34 | NÃO VERIFICÁVEL | Propriedade da infraestrutura Supabase/Vercel | — |
| G11 | Dados de CRM mantidos enquanto a conta estiver ativa | LGPD.md:41 | NÃO VERIFICÁVEL | Não há rotina de expurgo por inatividade/encerramento de conta; `data_subject_requests` tem `ON DELETE CASCADE` de `organizations` (`20261122250000_dsar_lgpd.sql:19`) | Política de encerramento de org não implementada/verificável |
| G12 | Backup pós-exclusão por até 90 dias (DR) | LGPD.md:42 | NÃO VERIFICÁVEL | Configuração de backup/PITR do Supabase | — |

---

## Itens IMPLEMENTADO (prova de cobertura)

| # | Item | Evidência curta |
|---|---|---|
| IMPL-O1 | `oracle-cookies-preflight` valida 3 cookies | `oracle-cookies-preflight/index.ts:33`; chamada `src/hooks/useOracleV2.ts:40` |
| IMPL-O2 | `oracle-search-decisors` (companyName → loop search-agent → dedup → insert) | `_shared/lusha-client.ts:21-22,180,229`; `oracle-search-decisors/index.ts:9,626`; `useOracleV2.ts:108` |
| IMPL-O3 | `oracle-enrich-contact` (lock `enriching`, `allSettled`, upsert parcial, normalização BR) | `oracle-enrich-contact/index.ts:6-10,100,289-295`; `_shared/leadcontact-client.ts:130,168`; `useOracleV2.ts:180` |
| IMPL-O4 | `oracle-push-bitrix` (lock `pushing_bitrix` só `enriched` sem `bitrix_contact_id`, guarda sem contato→`not_found`, dedup email→telefone→linkedin, DUPLICADO/CADASTRADO, `total_inserted_bitrix`) | `oracle-push-bitrix/index.ts:178-183,255,273,278,322,377`; `_shared/bitrix-client.ts:140-163,194,223` |
| IMPL-O5 | `OracleV2Panel` atrás da flag `oracle_v2` (+ seed da flag, rollback por UPDATE) | `LushaIntelligenceView.tsx:483,2011`; `20260715164721_…sql:56-58` |
| IMPL-O6 | Circuit breakers (5 semeados com threshold/reset do doc; `bitrix` auto-criado com default 5/60s = valor do doc) | `20260715164721_…sql:47-53`; `_shared/circuit-breaker.ts:45-48`; `20260513143216_…sql:7-8`; uso `oracle-*` |
| IMPL-O7 | `reset_circuit_breaker` só admin | `20260712193650_…sql:11-13` |
| IMPL-O8 | Vault: 3 tentativas 1s→3s→9s | `_shared/cookies.ts:4,31,61,81` |
| IMPL-O9 | Refetch do preflight 5 min | `src/hooks/useOracleV2.ts:46-47` |
| IMPL-O10 | Idempotência de sessão SHA-256(user+org+empresa+deps ordenados) | `oracle-search-decisors/index.ts:77-80,220-222` |
| IMPL-O11 | `BITRIX_WEBHOOK_BASE` ausente → `bitrix_not_configured` | `oracle-push-bitrix/index.ts:129-131` |
| IMPL-O12 | `linkedin_public_id` GENERATED ALWAYS (lowercase) | `20260715135053_…sql:33`; `20260718142849_…sql:1-7` |
| IMPL-O13 | Logs em `automation_execution_logs` com source/correlation | `_shared/oracle-logger.ts:3,52` |
| IMPL-O14 | `circuit_breakers` visível em Monitoring | `src/pages/Monitoring.tsx:43,430,699-700` |
| IMPL-O15 | Oracle não consome crédito pago (nenhuma edge `oracle-*` lê `LUSHA_API_KEY`) | `inventario/estado/edges.json` (`segredos_lidos`) |
| IMPL-L1 | `LushaIntelligenceView` → `lusha-search` | `LushaIntelligenceView.tsx:1202`; `SessionsPanel.tsx:82` |
| IMPL-L2 | JWT + Zod + vault + companyName + loop dept 1,5 s + upsert + sessions + notifications | `lusha-search/index.ts:50,62,105,242-256,291,334,442,483,511` |
| IMPL-L3 | Registro de view/menu/tipo | `src/lib/viewRegistry.ts:32,69`; `nav-items.ts:58`; `useNavigationHistory.ts:6,33`; `src/App.tsx:267` |
| IMPL-L4 | Alerta de cookie expirando (substitui alerta n8n): cron diário + banner + painel | `20261121190000_version_crons_with_vault_key.sql:90-92`; `LushaCookieHealthBanner.tsx:28`; `VaultCookiesPanel.tsx:214` |
| IMPL-L5 | Quota diária de busca | `lusha-search/index.ts:7` (`LUSHA_DAILY_QUOTA`, default 50) |
| IMPL-F1 | G1 scrape genérico URL→markdown/links (Opção C nativa) — doc defasado ("não existe") | `web-scrape-enqueue/worker/status`; `_shared/web-scrape/html-to-markdown.ts`; cron `web-scrape-worker-30s` (`20261121190000_…sql:96`); UI `WebScrapeView` em `Monitoring.tsx:62,752`; hook `useWebScrape.ts:67-120` |
| IMPL-F2 | Tabela espelho de `scrape_jobs` (como `web_scrape_queue` + `web_scrape_results`) | `20260721223228_…sql:11` |
| IMPL-F3 | robots.txt com cache 24h, SSRF guard, CB por host, timeout, max_bytes, 5 redirects | `web-scrape-worker/index.ts:10-17,40-41`; `_shared/web-scrape/robots.ts` |
| IMPL-F4 | DLQ web com replay | `web-dlq-replay`; `src/hooks/useDlqReplay.ts:47` |
| IMPL-F5 | Matriz de infra §2.2: `claim_scrape_tasks`, `fail_scrape_task(_transient)`, `replay_dead_letter`, `DlqTriageView`, `config_hash`, `traceOf`, `ScrapeLatencyPanel`, `OrgRateLimitsView`, `OrgProxiesView`, `retry-policy-tuner`/`org_retry_policies`, `chaos_scrape_enabled`, `worker_should_run`, simulador Monte Carlo + `public/reports/*.json` | `rg -l` ≥1 arquivo para cada termo; `scrape-queue-worker/index.ts:31-32,205`; `public/reports/{baseline,current,round18-preflight}.json` |
| IMPL-A1 | Fixtures dos 4 actors e `readApifyClientOptions` com erro explícito | `_shared/apify-fixtures.ts:79,121,222,292`; `_shared/apify-gateway.ts:198-203` (código existe; uso = A1) |
| IMPL-A2 | E2E Playwright valida aba Instagram em Monitoring (auto-skip sem credenciais) | `e2e/instagram-dlq-replay.spec.ts:22-24,207-211`; `e2e/instagram-worker-smoke.spec.ts` |
| IMPL-A3 | Worker Instagram com cron | `20261122280000_cron_instagram_worker.sql:24-31` |
| IMPL-W1 | HMAC-SHA256 do corpo com `secret` | `webhook-dispatcher/index.ts:16-25,182` |
| IMPL-W2 | Headers `Content-Type`, `X-Webhook-Event`, `X-Webhook-Signature: sha256=…`, `X-Webhook-Delivery` | `webhook-dispatcher/index.ts:207-212` |
| IMPL-W3 | Payload `{event, data, timestamp}` | `20260422203255_…sql:101-106` |
| IMPL-W4 | Secret visível em Integrações → Webhooks | `WebhooksPanel.tsx:135`; `IntegrationsView.tsx:46`; `viewRegistry.ts:25,62` |
| IMPL-W5 | Sucesso = 2xx em até 10 s | `webhook-dispatcher/index.ts:205,218` |
| IMPL-W6 | `failed` após limite + botão Replay (com checagem de admin da org) | `webhook-dispatcher/index.ts:194,227-236,85-125`; `WebhooksPanel.tsx:154-160`; `useWebhooks.ts:109-131`; policy `20260718140500_…sql:27-31` |
| IMPL-W7 | `X-Webhook-Delivery` estável entre retries/replays (id da entrega) | `webhook-dispatcher/index.ts:211`; replay reusa a linha `useWebhooks.ts:113-124` |
| IMPL-W8 | Claim atômico (`sending`) e guarda SSRF no destino | `webhook-dispatcher/index.ts:147-158,190-199` |
| IMPL-W9 | Evento `security.org_violation_threshold` emitido | `org-violation-alerts/index.ts:9,55` |
| IMPL-I1 | Tracking open/click — doc 04 #16 defasado ("fio partido") | `campaign-dispatch/index.ts:17,398-408` (`applyEmailTracking`, `TRACKING_SIGNING_SECRET`), multipart HTML `:694-711`; `track-open`/`track-click` (`outras_edges: 2`) — depende do secret estar setado (NÃO VERIFICÁVEL) |
| IMPL-I2 | Cron de campanhas sem duplicidade (job 31 desativado) | `20261121190000_…sql:12,101,108` |
| IMPL-I3 | Webhooks de saída: código ponta a ponta (ressalvas W1-W4) | ver IMPL-W* |
| IMPL-S1 | Nenhum segredo de provedor em `VITE_*` | `rg -o "VITE_[A-Z_]*(KEY\|SECRET\|TOKEN)" src` → só `VITE_SUPABASE_PUBLISHABLE_KEY` (pública por design) |
| IMPL-G1 | Correção: edição de perfil | `src/components/lux/SettingsView.tsx:76-134` (`profiles` select/update) |
| IMPL-G2 | Portabilidade CSV/JSON | CSV: `src/lib/exportCSV.ts`, `CompaniesView.tsx`, `ScrapeResultsView.tsx:218` (`export-scrape-job`); JSON: `export_subject_data` (`src/hooks/useDsar.ts:148`) |
| IMPL-G3 | DSAR admin (registro com prazo legal 30 d, acesso/portabilidade/esquecimento por pseudonimização/retificação, SLA) | `20261122250000_dsar_lgpd.sql:17-41,342-493`; `20261126240000_…sql:20,80`; `src/hooks/useDsar.ts:61-148`; `DsarPanel.tsx:17-30` |
| IMPL-G4 | Soft delete 30 d + hard-delete diário (lixeira) | `purge-soft-deleted/index.ts:5,28`; cron `purge-soft-deleted-daily` `20261121190000_…sql:61-62` |
| IMPL-G5 | Retenção de audit logs 5 anos (1.827 d) via `daily-log-retention` | `20261125150000_auditoria_retencao_5_anos.sql:19-28,57-59` |
| IMPL-G6 | Isolamento multi-tenant por RLS (não auditado a fundo neste bloco) | `src/integrations/supabase/withOrg.ts`; políticas `has_org_role` nas tabelas citadas |
