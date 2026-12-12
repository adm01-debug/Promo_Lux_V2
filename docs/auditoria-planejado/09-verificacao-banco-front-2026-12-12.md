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