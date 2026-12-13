# Verificação banco × front — 2026-12-12

Documento de evidência, não de plano. Cada linha foi conferida contra o banco de produção
(`pttzwlbidamibjssqiqb`) e contra `main` neste dia. Substitui, para os itens listados, o status
"PARCIAL" de `04-qa-plano-148-300-achados-cenarios.md` e `06-backend-banco.md`.

Objetivo: impedir retrabalho. Se um item aparece aqui como **FECHADO**, ele já está no código ou
no banco — não abra correção nova sem antes comparar com a evidência citada.

## 1. Cobertura: todo objeto de banco tem consumidor ou é interno

- Objetos em `public` (tabelas + views): **145**.
- Sem nenhuma referência em `src/` (excluindo `types.ts`): **19**.

Os 19 são estado interno, cache ou auditoria — não são funcionalidade sem tela:

```
api_rate_limits          apollo_rate_state        apollo_search_cache
cnpj_enrich_cache        cnpj_enrich_rate_state   cron_http_archive
cron_job_esperado        oracle_v2_health         org_function_rate_limits
qa_ingest_tokens         robots_cache             sales_goal_progress
scrape_worker_state      sla_autotune_runs        v_extensions_audit
v_lusha_cache_stats      v_lux_enrichment_health  v_sec_definer_anon_grants
account_deletion_requests
```

`account_deletion_requests` é lida pelo próprio titular via RPC `titular_ve_andamento_dsar`
(`src/hooks/useAccountDeletion.ts`), por decisão de projeto — a tabela não é aberta direto.

## 2. Nada do front chama função inexistente

- RPCs chamadas pelo front (`supabase.rpc("..."`): **76**. Ausentes em produção: **0**.
- Edge functions invocadas pelo front (`functions.invoke("..."`): **19**. Ausentes no repo: **0**.

Consequência: nenhuma tela está quebrada por função que não existe.

## 3. Achados de QA confirmados como FECHADOS

| Achado | Evidência verificada |
|---|---|
| G1-2 cache de campanhas sem organização | `CampaignsView.tsx` com `activeOrgId` na chave — PR #573 |
| G1-4 papel desconhecido tratado como admin | `src/hooks/usePermissions.ts` `papelConhecido` (orgs pendentes/erro ⇒ false) |
| G4-2 rota admin sem guarda | `src/App.tsx` `AdminRoute` + `ProtectedRoute` com MFA e demo |
| G16-2 webhooks nunca saem sozinhos | cron `webhook-dispatcher-1min` (jobid 190, `* * * * *`, active) + `20261207213000_agenda_das_automacoes.sql:288` |
| G17-4 retry infinito | `instagram-worker` consome tentativa em toda falha (`attempt_consumed`) |
| G17-5 repetição em 4xx | `webhook-dispatcher` `isTransientFailure` + disjuntor por destino; `_shared/webhook-backoff.ts` (1/5/15/60/360 min) |
| G18-1 fetch sem timeout | `_shared/fetch-timeout.ts`; zero `fetch(` cru nas funções citadas |
| G18-4 nonce OAuth | tabela `oauth_state_nonces` |
| G19-1 listagem sem paginação | `.range()` em `CompaniesView` |
| G19-2 idempotência sem índice | `idempotency_keys_user_id_key_key` (UNIQUE) presente |
| G20-4 policy não filtra lixeira | 13 policies com `deleted_at`; query de tabelas com `deleted_at` sem filtro em SELECT/ALL devolve **0 linhas** |
| G22-6 detalhe interno vazando ao cliente | `respond()` (public-api:276) grava `error_message` **só** em `api_request_logs`; corpo da resposta não leva mensagem do Postgres |
| G22-7 formato de erro divergente | `_shared/erro-resposta.ts` — ponto único (`respostaDeErro`, `corpoDeErro`, `novaCorrelacao`) |
| G26-1 botão de ícone sem nome acessível | 57 `size="icon"`, **0** sem nome acessível (varredura consciente de chaves) |
| G29-1 `closed_at` nunca gravado | `src/lib/deal-stages.ts` (etapa 100); consumido em `useAtribuicao` e `companyTimeline` |
| G31-4 dashboard conta lixeira | `20261130000000_dashboard_stats_lixeira_fuso.sql:36-40` — todas as contagens com `deleted_at IS NULL` |
| G32-3 API pública escopada por usuário | `public-api/index.ts:516-517` usa `organization_id` quando a chave tem org |
| G33-2 DSAR sem prazo | `src/lib/dsar.ts` `diasDeAtraso` + testes |
| G34-1 link de pesquisa eterno | `satisfaction_responses.expires_at` default `now() + 30 days`; `attempts` cap 30; `get_survey_by_token` e `submit_survey_response` recusam expirado |
| G34-2 env inválido silencioso | `src/lib/validarEnv.ts` chamado em `src/main.tsx:9` |
| ST1 `lusha_credit_usage_log` morta | PR #539 grava consumo no teto da organização |
| ST2 `company_reviews` sem escritor | PR #550 registra/edita/exclui avaliações |
| E11 / D3-15 alerta `job_completed` só logava | `workflow-engine/execucao.ts:1316-1340` grava em `notifications` quando `delivery_method = 'in_app'` |
| D3-11 idempotência marginal | `public-api` e `gmaps-proxy` usam `idempotency_keys` |

## 4. Pendências reais confirmadas (não são ruído documental)

> Status atualizado em 2026-12-13 — ver seção 6 ao final do documento.

| Item | O que falta | Onde |
|---|---|---|
| G33-1 residual | `v_today timestamptz := (now() AT TIME ZONE 'America/Sao_Paulo')::date` — o cast assume fuso da sessão (UTC) e volta 3 h. Correto: `v_today date` | `20261130000000_dashboard_stats_lixeira_fuso.sql:26` |
| G20-2 status sem CHECK | `pg_constraint` não tem CHECK de `status` em `campaigns`, `scrape_jobs`, `webhook_deliveries` | migrations |
| AB2 / D3-4 guard inerte | `assert_service_or_admin()` existe e nunca é chamada | PR #535 |
| E1–E4 doc contra código | Doc afirma "todas as edges"; real: CORS `*` em 29, Zod em 16 de 63, `request_id` em 10 | `docs/edge-functions.md` |
| SC9 job de RLS não roda no diário | `if: github.event_name == 'workflow_dispatch'` | `.github/workflows/edge-tests-daily.yml:107` |
| D2-3 web scrape desligado | seed `web_scrape_enabled = false`, nenhuma migration liga | `20260721223228_*.sql:314` |
| AU12 SSO/SAML e billing por seat | decisão de negócio pendente | `docs/auditoria-planejado/02-gaps-enterprise.md` |

## 5. Como reconferir

```bash
# objetos sem consumidor no front
grep -rlF "\"<tabela>\"" src --include=*.ts --include=*.tsx | grep -v types.ts

# RPCs do front que não existem no banco
grep -rhoP '\.rpc\(\s*"\K[a-z0-9_]+' src | sort -u   # comparar com pg_proc em public
```

Banco: Management API (`POST /v1/projects/pttzwlbidamibjssqiqb/database/query`), uma instrução por chamada.

## 6. Reconferência 2026-12-13 — status de cada pendência da seção 4

Reconferido contra produção (`pttzwlbidamibjssqiqb`, 420/420 migrations aplicadas) e contra `main`. Cinco dos sete itens estão fechados; os dois restantes não são correção de código.

| Item | Status | Evidência |
|---|---|---|
| G33-1 residual `v_today timestamptz` | **FECHADO** | `20261212160000_dashboard_stats_fuso_moeda_qualificado.sql:25-26` — `v_today date` + `v_day_start timestamptz`; nenhuma função em produção contém `v_today timestamptz` |
| G20-2 status sem CHECK | **FECHADO — criar CHECK seria regressão** | `campaigns.status` é o enum `campaign_status` (inclui `archived`), `scrape_jobs.status` é `scrape_job_status`, `workflows.status` é `workflow_status`. Um CHECK com a lista de valores do front **removeria `archived`**. A validação de transição já existe em `campaigns_status_transicao_valida()` (`trg_campaigns_status_transicao`) |
| AB2 / D3-4 guard inerte | **FECHADO** | O guard em produção lê `session_user`, `request.jwt.claims ->> 'role'` e admin de organização antes de liberar; **4** funções o chamam (`evaluate_partition_policies`, `pg_catalog_rls_tables`, `pg_columns_for_insert`, `pg_net_health`) |
| E1–E4 doc contra código | **FECHADO** | `docs/edge-functions.md:7-23` traz a cobertura medida e declara explicitamente que é parcial. Números reconferidos em 2026-12-13 nos 72 `index.ts`: 47 com `auth.getUser()`, 31 com segredo de cron, 51 com `corsPara(req)`, 2 ainda com `*`, 20 com Zod, 10 com `request_id` |
| SC9 job de RLS no diário | **CORRIGIDO — PR #604** | `if:` passa a aceitar `schedule` além de `workflow_dispatch`; `actionlint` exit 0; `act` não instalado → dry-run **não executado** |
| D2-3 web scrape desligado | **INTENCIONAL — não é lacuna** | As 3 flags (`web_scrape_enabled`, `web_scrape_extract_enabled`, `chaos_web_enabled`) são seedadas `false` em `20260721223228_*.sql:313-316`. São kill-switches lidos em runtime: `web-scrape-worker/index.ts:380-382` responde `{processed:0, disabled:true}`, `web-scrape-extract/index.ts:51-53` responde 403 `extract_disabled`. A feature está inteira (6 edges `web-scrape-*` + `scrape-queue-worker` + `web_scrape_queue`/`web_scrape_results`); ligar é decisão de negócio (custo de scraping) |
| AU12 SSO/SAML e billing por seat | **ABERTO — decisão de negócio** | `docs/auditoria-planejado/02-gaps-enterprise.md` |

### 6.1 Objetos de banco sem menção no front — classificação final

Sete tabelas e seis views não aparecem em `src/` (fora de `types.ts`). Nenhuma delas é funcionalidade sem tela:

| Objeto | Consumidor real |
|---|---|
| `account_deletion_requests` | Lido indiretamente por `useAccountDeletion.ts` (RPCs `request_account_deletion`, `cancel_account_deletion`, `my_account_deletion_request`, `my_deletion_dsar_status`) |
| `apollo_rate_state` | `apollo_rate_consume`, `apollo_rate_disable` |
| `apollo_search_cache` | `apollo_cache_get`, `apollo_cache_put` |
| `cron_http_archive` | `archive_cron_http_results` (pg_cron) |
| `cron_job_esperado` | `verificar_crons_parados` (pg_cron) |
| `org_function_rate_limits` | `check_org_function_rate_limit` (edges) |
| `scrape_worker_state` | `worker_should_run`, `worker_report_batch` |
| `sales_goal_progress` (view) | `sales_goals_detailed` (view) → `useSalesGoals.ts:59` |
| `oracle_v2_health`, `v_extensions_audit`, `v_sec_definer_anon_grants`, `v_lusha_cache_stats`, `v_lux_enrichment_health` | Views de diagnóstico/auditoria do banco; sem tela dedicada. Não são lacuna de UI — são consulta de operação |

As ~110 funções sem menção no front são triggers, jobs de pg_cron e RPCs chamadas por outras funções (`pii_*`, `prune_*`, `tg_*`, `trg_*`, `validate_*`), não funcionalidades órfãs.

`web_scrape_results` (0 linhas hoje, feature desligada) não é órfã: `erase_subject_data` e `export_subject_data` a cobrem no fluxo LGPD/DSAR.

### 6.2 Branches arquivadas reconferidas

Todas preservadas como tag `arquivo/...` antes de sair do repositório; nada foi apagado sem cópia.

| Tag de arquivo | Veredito | Evidência |
|---|---|---|
| `arquivo/2026-12-04/importado-local-hermes-workspaces__run-h489700-*` e `.../branches-fix-hermes-h489700-next-themes-react19` | **superada** | Histórico não relacionado com `main` (import de 2026-10-29); a segunda tem diff vazio contra a `main`. Os 35 caminhos exclusivos do hermes têm equivalente mais novo na `main` (`MFAEnroll`, `useFeatureFlag`, `audit-logs-prune`, `latency-alerts`, `api-latency-alerts`, `check-function-grants`) ou são componentes shadcn nunca usados |
| `arquivo/2026-12-04/claude-chore-manutencao-261120-0905-f7e0989d-*` | **superada** | Branch de base antiga (~1000 arquivos de diferença). A parte "faltante" é prettier/reordenação de imports; além disso a branch **remove** `ChevronRight` e `isNavLink` de `AppBreadcrumbs`, que a `main` usa — aplicar regrediria |
| `arquivo/2026-12-04/branches-claude-recuperado-manutencao-local-261110-14e07e` e `...-bba53f98` | **superada** | `main` tem `scripts/maintenance` mais novo (`run.sh` + `config.example.json` + `lib.mjs`); a branch traz o `run.mjs` antigo |