# Auditoria bloco E — backend e dados (planejado nos docs × implementado)

Data: 2026-11-28 · Somente leitura · Sem acesso SQL ao banco de produção (`pttzwlbidamibjssqiqb`): estado de produção = NÃO VERIFICÁVEL salvo prova no repo. A branch `contexto` não tem `docs/contexto/supabase/` (snapshot do banco nunca gerado).

## Contagem por status (197 itens)

| Status | Qtd |
|---|---:|
| IMPLEMENTADO | 110 (66 em tabela + 44 tabelas na lista compacta de schema-tabelas-principais) |
| PARCIAL | 46 |
| AUSENTE | 17 |
| NÃO VERIFICÁVEL | 24 |

Muitos "IMPLEMENTADO" são **doc defasado** (o doc diz que falta, o código já tem): crons versionados, tracking de campanha, MFA, dependabot, `email-verify`/`deliverability-check` legíveis, `system-recovery-status`/`instagram-*` com chamador, optimistic locking, feature flags, REVOKEs.

## Documentos cobertos
1. docs/edge-functions.md
2. docs/openapi.ts
3. docs/AUDITORIA_BACKEND_SENIOR.md
4. docs/auditoria-backend-2026-07-12.md
5. docs/AUDITORIA_TECNICA_SCORECARD.md
6. docs/estado/02-backend-edge-functions.md
7. docs/estado/03-dados-e-runtime.md
8. docs/schema-tabelas-principais.md
9. docs/erd.md
10. docs/auth.md (texto puro, não base64)
11. docs/prod-readiness.md

## 10 gaps mais graves
1. `assert_service_or_admin()` criada e **nunca chamada** — guards SECURITY DEFINER seguem no padrão "auth.uid() IS NULL = confiável" (AB2/D3-4/AU14).
2. `exec_sql`/`_qa_run_test`/`mcp_exec` (RCE histórico) só revogadas, **nunca dropadas** e fora do schema versionado (PR12).
3. Registry RLS front × edge divergente: 7 tabelas só no front (`company_reviews, email_sync_log, lusha_credit_usage_log, lusha_search_sessions, org_proxies, org_retry_policies, org_scrape_rate_limits`) não são testadas pela `rls-tests`; sem teste de sincronia (BS5).
4. Auditoria por trigger só em 8 tabelas; tentativas de login não vão para `audit_logs` (D3-1/AU13).
5. CORS `*` em 29 edges e Zod em só 16/63, contra "todas" nos docs (E2/E3).
6. Alerta `job_completed` do workflow-engine não notifica nada (stub "In a real scenario") (E11).
7. `lusha_credit_usage_log` sem nenhum escritor — consumo de crédito Lusha não auditado (D2-8/ST1).
8. `rls-tests` no CI só em `workflow_dispatch`; cobertura % não é gate (SC9/SC4).
9. Sentry/error tracking inexistente, embora a auditoria sênior diga "disponível" (BS10/SC8).
10. `gmaps-places-search` órfã → `places_api_usage` nunca alimentada pelo caminho real; `company_reviews` sem escritor; A/B (`ab_assignments`) e `v_extensions_audit` mortos (D2-14/ST2/ST3/D3-5).

---

### docs/edge-functions.md

| # | Item planejado (como o doc descreve) | Fonte (doc:linha) | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| E1 | "Todas" as edges validam JWT via `auth.getClaims()` | docs/edge-functions.md:7 | PARCIAL (doc defasado) | `grep -rl getClaims supabase/functions/*/index.ts` = 0 arquivos; `auth.getUser` em 37 de 63 `index.ts` (ex.: supabase/functions/ai-agent/index.ts:79, gmaps-proxy/index.ts:226) | Nenhuma edge usa `getClaims`; 26 edges não chamam `getUser` (crons/endpoints públicos com `_shared/cron-auth.ts`, tracking etc.). Doc precisa dizer "getUser ou cron-auth conforme a edge". |
| E2 | CORS com whitelist dinâmico de origins em todas | :8 | PARCIAL | Whitelist (`ALLOWED_ORIGINS`/`getCorsHeaders`) em só 15 `index.ts`; `Access-Control-Allow-Origin: "*"` literal em 29 `index.ts` | 29 edges seguem com `*`. Não é "todas". |
| E3 | Zod para todo input | :9 | PARCIAL | `zod` importado em 16 de 63 `index.ts` | 47 edges sem schema Zod (muitas sem body, mas não "todo input"). |
| E4 | Logs JSON estruturados com `request_id` | :10 | PARCIAL | `request_id`/`requestId` aparece em só 10 `index.ts` | Maioria das edges loga sem `request_id`. |
| E5 | ai-agent: validação `message` min1/max2000 | :50-53 | IMPLEMENTADO | ai-agent/index.ts:46-47 | — |
| E6 | ai-agent: contexto (totais, enriquecidas, top10, últimas 5, setores, critérios IPC, workflows/jobs) | :35-41 | IMPLEMENTADO (com ressalva multi-tenant) | ai-agent/index.ts:105-123 (setor via RPC `get_sector_summary`, criada em supabase/migrations/20260521103730_*.sql) | Todas as consultas filtram por `user_id` (não por `organization_id`), com service_role: num org multi-usuário o agente só vê o que o próprio usuário criou. Gemini 2.5 Flash via Lovable Gateway (:164-166) confere. |
| E7 | ai-agent chamado pela UI | — | IMPLEMENTADO | src/components/lux/AIAgentView.tsx:20; nav src/components/lux/layout/nav-items.ts:66 | — |
| E8 | gmaps-proxy `list/create/delete/sync-results` | :63-125 | IMPLEMENTADO | gmaps-proxy/index.ts:117 (enum inclui também `export`, não documentado), :257, :354, :582, :618, :749; front src/lib/api/gmaps.ts:3 | Doc omite a ação `export`; mensagem de erro em :249 também omite `export`. |
| E9 | gmaps-proxy `create`: body plano (`name, keywords, lang, zoom...`) com limites (zoom 1–21, radius 100–100000, depth 1–10, proxies ≤10) | :77-106 | IMPLEMENTADO (doc defasado no formato) | Limites em supabase/functions/_shared/schemas.ts:3-24; mas o schema real é `{ name, auto_sync, config: {...} }` (schemas.ts:27-31; gmaps-proxy/index.ts:374,385) | O body documentado (plano) é rejeitado com 400 — os campos vão dentro de `config`. Doc também omite `auto_sync`, `extra_reviews`, campos omkar (`country`, `max_results`...). O `CreateJobSchema` local (gmaps-proxy/index.ts:98-111) sem limites parece código morto. |
| E10 | workflow-engine `list/create/run/toggle-status/delete` | :135-170 | IMPLEMENTADO | workflow-engine/index.ts:133, :205, :230, :378, :883, :919; front src/lib/api/workflows.ts:4 | Doc omite `retry-step` (:280, chamado em src/components/lux/monitoring/JobDetailsSheet.tsx:241). |
| E11 | workflow-engine `run`: 4 etapas scrape→enrich→IPC→finalize "e notifica" | :151-157 | PARCIAL | Etapas em workflow-engine/index.ts:478, :592, :715, :804; notificação: :863-875 só lê `automation_alerts` e loga — comentário "In a real scenario, we'd trigger an email function or push notification here" (:874) | O alerta `job_completed` configurado pelo usuário nunca é enviado (nem e-mail nem push). |
| E12 | rls-tests: cria 2 usuários temporários, 8 classes de teste, cleanup, resposta `{allPassed,total,passed,failed,results}` | :174-201 | IMPLEMENTADO | rls-tests/index.ts:150 (createUser), :178-220 (testes), :424-426 (cleanup), :473 (resposta); UI src/components/lux/settings/RLSVerificationPanel.tsx:172 | Não roda em CI de forma automática (excluída de edge-tests-daily.yml:57); só manual pela UI / smoke (production-smoke.yml:60). |
| E13 | Cobertura do doc: só 5 edges documentadas | todo o doc | PARCIAL | `ls supabase/functions` = 63 edges + `_shared` | 58 edges sem documentação (lusha-*, oracle-*, instagram-*, web-scrape-*, campaign-dispatch, public-api, scim, mcp etc.). |

### docs/openapi.ts

| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| O1 | Spec OpenAPI 3.0 "LUX IA Edge Functions" (objeto `LUX_OPENAPI_SPEC`) servida/consumida | docs/openapi.ts:6 | PARCIAL (código morto) | `rg "LUX_OPENAPI_SPEC\|docs/openapi" -g '!graphify-out'` → só citações em docs/agentes/servicos-externos.md:22 e docs/estado/04-integracoes.md:56; nenhum import em src/ ou functions | Ninguém importa nem serve a spec (sem Swagger UI, sem rota `/openapi.json`). Arquivo `.ts` dentro de `docs/` fora do `tsconfig` do app. |
| O2 | `GET /gmaps-proxy?action=list` | :14-23 | IMPLEMENTADO | gmaps-proxy/index.ts:257 | Spec não documenta resposta (`jobs`, `api_online`). |
| O3 | `POST /gmaps-proxy?action=create` com `CreateScrapeJob {name, auto_sync, config{keywords, radius}}` | :24-39, :65-79 | IMPLEMENTADO (spec incompleta) | schemas.ts:27-31 coincide com `name/auto_sync/config` | Spec lista só `keywords`/`radius` em `config`; faltam `lang, zoom, lat, lon, depth, email, fast_mode, max_time, proxies, extra_reviews, country...` (schemas.ts:3-24) e os limites. Faltam ações `delete`, `sync-results`, `export` (gmaps-proxy/index.ts:117). Resposta real é 200/400/403 + header `idempotency-key` — não documentados. |
| O4 | `POST /ai-agent` com `{message, context}` | :41-61 | PARCIAL | ai-agent/index.ts:46-48 aceita só `message` (Zod `z.object` descarta `context`); grep `context` na edge = só o contexto montado do banco | Campo `context` da spec é ignorado pela edge. Resposta `{reply}` não descrita. |
| O5 | Cobertura: spec diz descrever as "Edge Functions" | :2 | PARCIAL | Só 2 de 63 edges; a API pública REST real (`supabase/functions/public-api/index.ts`) não aparece na spec | docs/estado/04-integracoes.md:117 trata `docs/openapi.ts` como doc da API pública, mas ele não descreve `public-api`. |

### docs/AUDITORIA_BACKEND_SENIOR.md

| # | Item planejado / recomendação | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| BS1 | S-1: `REVOKE EXECUTE` em funções internas/admin (ex. `claim_scrape_tasks`, `capture_dlq_health_snapshots`) — "Recomendado" | docs/AUDITORIA_BACKEND_SENIOR.md:48-54, :110 | IMPLEMENTADO (doc defasado) | supabase/migrations/20260712215946_*.sql:7 (`REVOKE ... claim_scrape_tasks ... FROM anon, authenticated`); 20260712221625_*.sql:3,19; 131 `REVOKE EXECUTE ON FUNCTION` nas migrations; guarda `scripts/check-security-definer.sh` | Estado real dos grants em produção: NÃO VERIFICADO (sem acesso ao banco; a guarda sai verde sem `SUPABASE_DB_URL`). |
| BS2 | S-2: mover extensões (`pgcrypto`, `uuid-ossp`) para schema `extensions` | :56-59, :111 | PARCIAL | supabase/migrations/20260522142002_*.sql:2 cria o schema, mas :5-6 deixam `ALTER EXTENSION "uuid-ossp"/"pgcrypto" SET SCHEMA extensions` **comentados**; só `pg_net` movido (20260514211919_*.sql:7) e `pg_cron` criado em `extensions` (20260712184705_*.sql:196); 20260711153418_*.sql:1-2 cria `pg_cron`/`pg_net` sem schema | `pgcrypto`/`uuid-ossp` continuam em `public` (no repo). Estado no banco NÃO VERIFICADO. |
| BS3 | P-1: remover full-scan em ai-agent; `get_sector_summary` no `Promise.all` | :69-78, :109 | IMPLEMENTADO | ai-agent/index.ts:103-123 | — |
| BS4 | P-2: índices em `companies.user_id`, `companies.organization_id`, `scrape_queue(status,next_run_at)`, `dlq_health_snapshots(organization_id,captured_at)` | :82 | IMPLEMENTADO | 20260404152316_*.sql:2,10,11 (`companies(user_id,…)`); 20260422204526_*.sql:72 (`idx_companies_org`); 20260721202447_*.sql:35 (`scrape_queue(organization_id,status,next_run_at)`); 20260712195304_*.sql:13-14 (`idx_dlq_snapshots_org_time`) | Validação `EXPLAIN ANALYZE` em produção NÃO VERIFICADA. |
| BS5 | M-1: teste que compare `src/lib/rlsRegistry.ts` × `supabase/functions/_shared/rlsTableRegistry.ts` × `pg_catalog_rls_tables()` e falhe no CI | :89, :112 | AUSENTE (e o risco se materializou) | `rg -l rlsTableRegistry` só em src/lib/rlsRegistry.ts (comentário) e rls-tests/index.ts; nenhum teste importa os dois. Comparação feita agora: front tem 42 tabelas, edge 35; **7 só no front**: `company_reviews, email_sync_log, lusha_credit_usage_log, lusha_search_sessions, org_proxies, org_retry_policies, org_scrape_rate_limits`. Existe só comparação manual em runtime na UI (src/components/lux/settings/RLSRegistryCoverage.tsx:42) e e2e/rls-guarantees.spec.ts:86-89 (só checa sobreposição front×exempt) | Teste vitest/CI comparando as duas listas e o catálogo; e a edge `rls-tests` não testa essas 7 tabelas. |
| BS6 | O-1: painel/alerta p95 das edge functions | :96, :113 | IMPLEMENTADO (doc defasado) | Painel src/components/lux/monitoring/ScrapeLatencyPanel.tsx:28,40,69; alerta SQL `evaluate_api_latency_alerts` agendado em supabase/migrations/20261124125500_cron_evaluate_api_latency_15min.sql:32; consolidação 20261125120000_*.sql | Tráfego real em `api_latency_snapshots`: NÃO VERIFICADO. |
| BS7 | "RLS em 100% das tabelas públicas (52 tabelas)" | :13 | NÃO VERIFICÁVEL | 135 linhas `ENABLE ROW LEVEL SECURITY` vs ~124 nomes `public.<tabela>` em `CREATE TABLE` nas migrations; AGENTS.md fala em 95 tabelas | Contagem 52 defasada. 100% só verificável no banco (snapshot `docs/contexto/supabase/` não existe na branch `contexto`: `git ls-tree origin/contexto` sem a pasta). |
| BS8 | Edges com "JWT validado em código, CORS whitelist, Zod, logging estruturado" | :15 | PARCIAL | ver E1–E4 (CORS `*` em 29 edges; Zod em 16/63) | idem E1–E4. |
| BS9 | XSS: "sem `dangerouslySetInnerHTML` cru" | :65 | PARCIAL | src/components/ui/chart.tsx (shadcn) ainda usa `dangerouslySetInnerHTML`. O QR do MFA vai em `<img src>` (MFASetup.tsx:137-140), sem HTML cru. | Afirma??o absoluta falsa; risco baixo (fonte confi?vel). |
| BS10 | "Integração Sentry disponível" | :95, :124 | AUSENTE | `rg -i sentry package.json` = 0; em src só comentário (src/lib/orgErrorHandler.ts:581) | Nenhum SDK Sentry instalado/inicializado. |
| BS11 | "Pre-commit hook roda lint + tsc + test" | :87 | PARCIAL | .husky/pre-commit = `lint-staged`; package.json:61-67 → scripts/staged-autofix/run.mjs só roda ESLint --fix/format (run.mjs:4,39) | Sem `tsc` nem testes no pre-commit (AGENTS.md diz que usa bun, mas o hook atual usa node/lint-staged). |
| BS12 | `has_role()` + `user_roles`, `prevent_user_id_change`, `withOrg`, `SafeHTML` | :62-65 | IMPLEMENTADO | `has_role`/`prevent_user_id_change` em supabase/migrations/20260405144948_*.sql; `withOrg` em src/lib/api/workflows.ts; src/components/lux/SafeHTML.tsx | — |
| BS13 | Idempotência via `idempotency_keys` no gmaps-proxy; backoff+jitter `fail_scrape_task`; DLQ | :100-101 | IMPLEMENTADO | gmaps-proxy/index.ts:355-371 | Gravação da chave após sucesso não conferida linha a linha. |

### docs/auditoria-backend-2026-07-12.md

| # | Item / recomendação | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| AB1 | Revogar EXECUTE anônimo de 11 funções (`capture_db_health_snapshot`, `capture_dlq_health_snapshots`, `evaluate_dlq_alerts`, `prune_dlq_health_snapshots`, `log_automation_event`, `reset_circuit_breaker`, `evaluate_partition_policies`, `enqueue_scrape_task`, `replay_dead_letter`, `api_latency_stats`, `dlq_health_trend`) | docs/auditoria-backend-2026-07-12.md:37-54, :86 | IMPLEMENTADO (no repo) | Todas têm `REVOKE` em migration: 20260712183806_*.sql (capture_db_health_snapshot), 20260712221625_*.sql (evaluate_dlq_alerts, prune_dlq, reset_circuit_breaker, evaluate_partition_policies, enqueue_scrape_task, api_latency_stats, dlq_health_trend), 20260712192505_*.sql (replay_dead_letter), 20260712185444_*.sql (log_automation_event) | Grants vivos: NÃO VERIFICADO (sem acesso ao banco). |
| AB2 | Endurecer guards SECURITY DEFINER com checagem de role explícita / helper central `assert_service_or_admin()` | :57, :73, :87 | PARCIAL (código morto) | Função criada em supabase/migrations/20260721083823_A1-assert-service-or-admin-guard.sql:39-103, mas `rg "assert_service_or_admin" supabase/ src/` só encontra a própria migration — **nenhuma função a chama** (`PERFORM public.assert_service_or_admin()` = 0 ocorrências). O padrão antigo `auth.uid() IS NULL` continua em 20 pontos das migrations | Trocar o guard nas funções SECURITY DEFINER para `PERFORM public.assert_service_or_admin()`. Nota: a função lê `current_setting('request.jwt.role')` (:51), que o PostgREST atual não seta (usa `request.jwt.claims`->>'role') — NÃO VERIFICADO se o ramo service_role funciona. |
| AB3 | Ativar Leaked Password Protection (HIBP) e OTP expiry < 1h | :18, :60, :88 | NÃO VERIFICÁVEL | `supabase/config.toml` não tem bloco `[auth]` (`grep -n "password\|otp" supabase/config.toml` = 0); é config de painel | Ligar no painel Supabase Auth do projeto `pttzwlbidamibjssqiqb`. |
| AB4 | Sign-up anônimo desativado e Google provider configurado | :61 | NÃO VERIFICÁVEL | Config de painel; nada no repo | Conferir no painel. |
| AB5 | Índices em FKs `scrape_queue.scrape_job_id` e `partition_advisories.policy_id` | :66, :89 | IMPLEMENTADO | supabase/migrations/20260712221649_*.sql:1-2 | — |
| AB6 | Índices parciais em `status/next_run_at` das filas (claim `SKIP LOCKED`) | :68 | PARCIAL | `instagram_scrape_queue`: índice parcial 20260723105701_*.sql:44; `scrape_queue`: só `(organization_id,status,next_run_at)` não parcial (20260721202447_*.sql:35) | `scrape_queue` sem índice parcial `WHERE status IN (...)`; web_scrape queue não conferida. |
| AB7 | Mover extensões para `extensions` | :17, :90 | PARCIAL | ver BS2 | idem BS2. |
| AB8 | Ampliar testes de RLS por role e testes de contrato das RPCs sensíveis | :74, :91 | PARCIAL | Existem rls-tests (edge) + e2e/rls-guarantees.spec.ts + `npm run test:grants` (package.json:29, script SQL `scripts/sql/check-function-grants.sql`); `rg -l "rpc\(" src -g '*.test.ts*'` = 0 testes de contrato de RPC | Nenhum teste de contrato de RPC; test:grants sai verde sem `SUPABASE_DB_URL` (AGENTS.md). |
| AB9 | Cron de captura/prune de snapshots (15 min/diário) e retenção 30 dias | :78-79 | IMPLEMENTADO (no repo) | `capture_db_health_snapshot` agendado 20260712183806_*.sql:115; `capture_dlq_health_snapshots`/`prune_dlq_health_snapshots` 20261124010000_cron_snapshot_org_guard.sql:164-185 | Execução em produção NÃO VERIFICADA. |
| AB10 | Alertas de erro das edges e "concluir UI de configuração de thresholds por org" | :80 | IMPLEMENTADO | src/components/lux/monitoring/ApiLatencyAlertSettingsCard.tsx (tabela `api_latency_alert_settings`, :32) montado em src/pages/Monitoring.tsx; rota `/monitoring` em src/App.tsx:222; erro 5xx: migrations 20261124150000_api_error_rate_apenas_5xx.sql / 20261124240000_*.sql | Tráfego real: NÃO VERIFICADO. |
| AB11 | "55 tabelas, 100% com RLS; 0 policies para anon" | :9, :65 | NÃO VERIFICÁVEL | Contagem divergente (AGENTS.md: 95 tabelas; ~124 nomes em CREATE TABLE no repo) | Só verificável no banco. |

### docs/AUDITORIA_TECNICA_SCORECARD.md (itens pendentes / gaps / ações)

| # | Item pendente | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| SC1 | Merge PR #39 (`supabase db push --yes`) + aplicar migration `20261113185209` (revoke RCE `exec_sql`) → 217/217 | docs/AUDITORIA_TECNICA_SCORECARD.md:63-65, :131, :193 | IMPLEMENTADO no repo (doc defasado) | Migration existe: supabase/migrations/20261113185209_c8b5eb39-*.sql; .github/workflows/db-migrations.yml:215 `supabase db push --yes --linked`; AGENTS.md: ledger reconciliado (241 migrations) | Aplicação no banco: NÃO VERIFICADO (sem acesso SQL). |
| SC2 | Ruleset/branch protection em `main` | :70, :73, :194 | AUSENTE (declarado) | AGENTS.md "Não há branch protection (`branchProtectionRules` vazio)" — não reconsultei a API | Criar ruleset (decisão do dono). NÃO VERIFICADO ao vivo nesta sessão. |
| SC3 | `.github/dependabot.yml` (weekly npm+actions) | :71, :195 | IMPLEMENTADO (doc defasado) | .github/dependabot.yml:3-12 (npm weekly segunda 06:00) | — |
| SC4 | Cobertura % como gate no CI | :72, :135 | AUSENTE | `rg coverage .github/workflows/*.yml` só acha "queue_kind coverage" (ci.yml:151); nenhum `test:coverage` em workflow | **Fechado** — `quality-gate` roda `npm run test:coverage` (PR #394); o limiar virou catraca em `vitest.config.ts`. |
| SC5 | Atualizar `docs/prod-readiness.md` (95 tabelas, 255 policies, drift) | :196 | PARCIAL | ver seção prod-readiness abaixo | — |
| SC6 | MFA no login (admin) | :46-47, :197 | PARCIAL | MFA TOTP opt-in implementado: src/hooks/useMFA.ts, src/components/lux/settings/MFASetup.tsx, MFAVerify.tsx, src/components/lux/SettingsView.tsx:251 (`<MFASetup />`), elevação AAL2 em src/contexts/AuthContext.tsx:9-42 | Não é obrigatório para admin (`rg "requireMfa\|mfa_required"` = 0). Doc defasado ao dizer "sem MFA". |
| SC7 | Logout server-side + invalidação de sessão | :46 | IMPLEMENTADO (doc defasado) | supabase/migrations/20261122230000_session_management.sql; src/hooks/useActiveSessions.ts → src/components/lux/settings/ActiveSessionsPanel.tsx; signOut em src/contexts/AuthContext.tsx:64-74 | — |
| SC8 | Sentry (RUM + backend) / error tracking | :96-98, :198 | AUSENTE | `rg -i sentry package.json` = 0 | Instalar SDK e inicializar no front e nas edges (dependência nova). |
| SC9 | Job `rls-tests` no `edge-tests-daily.yml` | :57-58, :136, :199 | PARCIAL | Job existe em .github/workflows/edge-tests-daily.yml:107-111, mas `if: github.event_name == 'workflow_dispatch'` — **não roda no agendamento diário** | Tirar a condição (ou incluir `schedule`) para rodar sozinho. |
| SC10 | `noUnusedLocals/noUnusedParameters: true` e reavaliar `skipLibCheck` | :64, :107-108, :200 | AUSENTE | tsconfig.app.json:17-18 (`false`), :24 (`skipLibCheck: true`) | Ligar flags e corrigir o que quebrar. |
| SC11 | `docs/runbooks/INCIDENTE.md` (severidade/escala/post-mortem) | :112-113, :201 | AUSENTE | `ls docs/runbooks` = disaster-recovery.md, drift-reconciliacao-2026-11-13.md, migration-template.md, migrations.md | Criar runbook de incidente. |
| SC12 | Baseline Web Vitals + `docs/performance.md` (Lighthouse) | :117-118, :202 | AUSENTE | `ls docs/performance.md` → não existe; `rg -i "web-vitals\|lighthouse" package.json .github/workflows` = 0 | Medir e registrar. |
| SC13 | `docs/DATA_DICTIONARY.md` (negócio → tabelas) | :82-83 | AUSENTE | `ls docs/DATA_DICTIONARY.md` → não existe (parcialmente coberto pelo gerado `docs/contexto/regras/11-GLOSSARIO-E-LACUNAS.md` na branch `contexto`) | Criar dicionário ou apontar para o glossário gerado. |
| SC14 | Documentar ciclo de vida lead/deal/campaign | :102-103 | PARCIAL | Gerado em `origin/contexto:docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md` (estados automáticos); não há doc humano específico | Doc de state machine das 3 entidades. |
| SC15 | IaC / topologia versionada (`docs/infra`) e DR testado | :87-88 | PARCIAL | Só `vercel.json`; `docs/runbooks/disaster-recovery.md` existe; `docs/infra` inexistente; sem Dockerfile/terraform | Topologia (Vercel+Supabase+n8n+Cloudflare+Swarm) não versionada; DR nunca testado (NÃO VERIFICADO). |
| SC16 | Alertas/SLOs (erro rate, latência P99) | :92-93 | IMPLEMENTADO (parcial no P99) | Alertas de latência/5xx via `evaluate_api_latency_alerts` (20261124125500_*.sql:32, 20261124240000_api_alert_error_rate_5xx.sql); painel p50/p95/p99 ScrapeLatencyPanel.tsx:40 | Disparo real NÃO VERIFICADO. |
| SC17 | Feature flags para lançamento | :112 | IMPLEMENTADO (doc defasado) | tabela supabase/migrations/20260513142941_*.sql:5; src/hooks/useFeatureFlag.ts:85 usado em src/components/lux/LushaIntelligenceView.tsx; edges web-scrape-worker/index.ts:375, web-scrape-extract/index.ts:39 | — |
| SC18 | Idempotência em todos os webhooks (n8n/Bitrix) | :77-78 | NÃO VERIFICÁVEL | n8n fora do repo; no repo só `idempotency_keys` no gmaps-proxy (index.ts:355) | Auditar fluxos n8n (fora do repo). |
| SC19 | Optimistic locking ("não detectado") | :77 | IMPLEMENTADO (doc defasado) | coluna `version` em companies/deals (supabase/migrations/20260513140311_*.sql:2-3); uso `eq("version", ...)` em src/hooks/useDeals.ts:180-182, src/components/lux/EditCompanyDialog.tsx:271, src/integrations/supabase/withOrg.ts:364 | Só companies/deals. |
| SC20 | Validação Zod em 100% das edges / amostra de 5 | :140-146 | PARCIAL | Zod em 16/63 `index.ts` (ver E3) | Inventariar as 47 sem Zod. |
| SC21 | Pen test formal / revisão de segurança trimestral / SLA de code review no CONTRIBUTING | :130, :150-151 | AUSENTE | `rg -i "SLA\|revis" CONTRIBUTING.md` sem SLA de review; nenhum relatório de pen test em docs/ (só citações em GAPS-ENTERPRISE.md) | Processo, não código. |
| SC22 | Inventário Fase 0 (59 edges, 217 migrations, 6 workflows) | :22-32 | IMPLEMENTADO (doc defasado) | Hoje: 63 edges, 241 migrations, 9 workflows (AGENTS.md) | Atualizar números. |

### docs/estado/02-backend-edge-functions.md

Método desta auditoria: para cada pasta em `supabase/functions/` contei referências literais ao nome em `src/` (sem testes), em `supabase/migrations/` (`functions/v1/<nome>`/literal) e em outras edges. O inventário `inventario/estado/edges.json` está defasado (gerado 2026-11-24, total 65, ainda lista `api-latency-alerts`/`audit-logs-prune` que saíram do repo).

| # | Item afirmado pelo doc | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| D2-1 | "Nenhum dos 17 gatilhos de Edge Function nasce do repositório" (crons só no banco) | docs/estado/02-backend-edge-functions.md:18 | IMPLEMENTADO (doc defasado) | Crons HTTP agora versionados: supabase/migrations/20261121190000_version_crons_with_vault_key.sql (dlq-alerts, reaper-alerts, sla-alerts, pg-net-watchdog, retry-policy-tuner, sla-auto-tune...); `rg -l net.http_post supabase/migrations` = 6 arquivos; instagram-worker em 20261122280000_cron_instagram_worker.sql | Igualdade repo×`cron.job` em produção: NÃO VERIFICADA. |
| D2-2 | 6 edges de alerta (`dlq-alerts`, `latency-alerts`, `reaper-alerts`, `sla-alerts`, `retry-policy-tuner`, `sla-auto-tune`) rodam e nunca gravam linha | :31-47 | NÃO VERIFICÁVEL (causa parcialmente corrigida no repo) | Causa-raiz do `dlq-alerts`/latência corrigida em supabase/migrations/20261124010000_cron_snapshot_org_guard.sql:1-20 (snapshot abortava 100% por FK órfã); `latency-alerts` aposentada (supabase/functions/retired.txt) | Confirmar no banco que `dlq_health_snapshots`, `api_latency_snapshots`, `*_alert_history` passaram a receber linhas. `reaper-alerts`/`sla-alerts`/`retry-policy-tuner`/`sla-auto-tune` sem causa-raiz documentada. |
| D2-3 | `web-scrape-worker` roda a cada 30s com flag `web_scrape_enabled=false` | :31, :75-77 | PARCIAL | Seed `('web_scrape_enabled', false, NULL)` em supabase/migrations/20260721223228_*.sql:314; nenhuma migration liga a flag; UI pode ligar (admin UPDATE em feature_flags, 20261125170000_feature_flags_escrita_admin.sql:12-32) | Feature desligada; ligar é decisão do dono. Estado da flag em produção NÃO VERIFICADO. |
| D2-4 | `cnpj-enrich-worker`/`cnpj-enrich` nunca enriqueceram | :32, :69 | NÃO VERIFICÁVEL | Chamador existe: `useCnpjEnrich` (src=3 refs), cron em migration (mig=1) | Volume real só no banco. |
| D2-5 | `email-poll-replies`, `email-oauth-*` sem `email_accounts` | :34, :70-72 | NÃO VERIFICÁVEL | Chamadores: src/components/lux/integrations/EmailAccountsPanel.tsx; cron em migration | Depende de conta OAuth conectada (produção). |
| D2-6 | `campaign-dispatch` roda sem enviar | :35 | NÃO VERIFICÁVEL | cron em migration (mig=1) | Volume real só no banco. |
| D2-7 | `ai-agent` sem histórico (`agent_chat_messages`=0) | :61 | IMPLEMENTADO no código | src/components/lux/AIAgentView.tsx:130 grava `agent_chat_messages` | Dado em produção NÃO VERIFICADO. |
| D2-8 | `lusha-reveal` não popula `lusha_credit_usage_log` | :62 | AUSENTE (gravação) | `rg lusha_credit_usage_log src supabase` = só DDL/RLS/registries (supabase/migrations/20260715150000_lusha_credit_usage_log_redeclara.sql); lusha-reveal/index.ts:63,298 só devolve `creditsCharged` na resposta | Nenhum código escreve no log de créditos — tabela morta; consumo de crédito Lusha não é auditado. |
| D2-9 | `oracle-push-bitrix` "sem tabela de confirmação de push" | :67 | PARCIAL | Marca `enrichment_status='sent_to_bitrix'` em `lusha_contacts` e atualiza `lusha_search_sessions.total_inserted_bitrix` (oracle-push-bitrix/index.ts:370-378) | Não há tabela/log por push (ID Bitrix, payload, erro) — só status agregado. |
| D2-10 | `mcp` é stub de 8 linhas | :82 | IMPLEMENTADO (doc defasado) | supabase/functions/mcp/index.ts = 241 linhas (bundle das tools de src/lib/mcp/tools/*.ts) | — |
| D2-11 | `track-open`/`track-click`: ninguém gera a URL (tracking partido) | :46-47, :116-130 | IMPLEMENTADO no código (doc defasado) | supabase/functions/campaign-dispatch/index.ts:17 importa `applyEmailTracking` de `_shared/tracking-links.ts`; :398 monta pixel + links assinados; UI src/components/lux/CampaignsView.tsx monta `<CampaignTrackingDrawer>` | `campaign_events` com dado real: NÃO VERIFICADO. |
| D2-12 | `instagram-enqueue`/`instagram-worker`/`instagram-worker-health` sem chamador nem cron | :48-50 | IMPLEMENTADO (doc defasado) | src/components/lux/monitoring/InstagramEnqueuePanel.tsx:48 (`instagram-worker-health`), :61 (`instagram-enqueue`), montado em src/pages/Monitoring.tsx; cron supabase/migrations/20261122280000_cron_instagram_worker.sql | Uso real NÃO VERIFICADO. |
| D2-13 | `email-verify`/`deliverability-check` em base64, não deployáveis | :51-52 | IMPLEMENTADO (doc defasado) | Agora TS legível (email-verify/index.ts 291 L começa com `import { serve }`; deliverability-check/index.ts 298 L); chamadores src/components/lux/lusha/EmailVerifyBadge.tsx:49 (montado em OracleV2Panel.tsx) e src/components/lux/integrations/DeliverabilityCheckDialog.tsx:74 (montado em EmailAccountsPanel.tsx) | — |
| D2-14 | `gmaps-places-search` sem chamador, flag `use_places_api_new=false` | :53 | PARCIAL (sem chamador) | Única menção em src é a lista de latência src/components/lux/monitoring/ScrapeLatencyPanel.tsx:15; nenhuma outra edge chama (`rg gmaps-places-search supabase/functions -g '!gmaps-places-search/**'` = 0); flag semeada em 20260721160918_*.sql:4 | Edge órfã: nada invoca. Ou ligar no fluxo (ex. fallback do gmaps-proxy via `_shared/places-fallback.ts`) ou aposentar em retired.txt. |
| D2-15 | `health` sem chamador interno | :54 | IMPLEMENTADO | Referenciada em src (17 arquivos) e .github/workflows/production-smoke.yml:60 | — |
| D2-16 | `api-latency-alerts`, `audit-logs-prune` mortas | :108-109 | IMPLEMENTADO (removidas) | Pastas não existem mais; supabase/functions/retired.txt as lista para remoção do projeto | Remoção do projeto publicado depende do workflow "Functions Retirement" com aprovação (NÃO VERIFICADO). |
| D2-17 | `system-recovery-status` morta (0 refs) | :110 | IMPLEMENTADO (doc defasado) | src/components/lux/monitoring/SystemRecoveryPanel.tsx:187-190 invoca; montado em src/pages/Monitoring.tsx | — |
| D2-18 | `public-api` sem chave emitida | :80 | NÃO VERIFICÁVEL | Chamador ApiDocsCard (src=2), smoke cron em migrations (mig=4) | Uso só no banco. |
| D2-19 | `qa-ingest-run`, `org-violation-alerts`, `instagram-dlq-replay`, `web-dlq-replay`, `lusha-cookie-health`, `oracle-*` dormentes | :64-81 | NÃO VERIFICÁVEL | Todos têm chamador em src (contagem acima) | Volume só no banco. |
| D2-20 | Edges novas não inventariadas no doc (57 → 63): `conversation-intel`, `lead-score-ai`, `technographics-detect`, `hubspot-sync`, `export-scrape-job`, `scim`, `mcp-query`, `prune-job-exports`, `send-scheduled-reports` | — | IMPLEMENTADO (com chamador) / PARCIAL | conversation-intel ← src/components/lux/deals/DealDetailDrawer.tsx:47; lead-score-ai ← StakeholderFinderView.tsx:71; technographics-detect ← IntentSignalsView.tsx:135; hubspot-sync ← settings/HubSpotPanel.tsx:63; export-scrape-job ← ScrapeResultsView.tsx:218; prune-job-exports e send-scheduled-reports ← cron em migration; `mcp-query`: src=0, migrations=0, referida só por 1 outra edge | `mcp-query`: confirmar se a referência na outra edge é invocação real; doc não cobre essas 9. |

### docs/estado/03-dados-e-runtime.md

Contagens de linhas das tabelas são estado de produção (NÃO VERIFICÁVEL aqui). O que se verificou é se **existe código que escreve/lê** cada tabela dormente. Método: `rg` do nome entre aspas em `src/` (sem types/registries/testes), em `supabase/functions/` e `INSERT INTO` em migrations.

| # | Item afirmado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| D3-1 | Auditoria via trigger só em 8 de 95 tabelas (8,4%) | docs/estado/03-dados-e-runtime.md:37 | PARCIAL (confirmado no repo) | `CREATE TRIGGER *audit* ON <tabela>` nas migrations → **8 tabelas distintas**; guarda scripts/check-audit-triggers.sh:16 sai verde sem `SUPABASE_DB_URL` | Triggers de auditoria nas demais tabelas sensíveis (deals, campaigns, api_keys, organization_members...). |
| D3-2 | Ledger `supabase_migrations.schema_migrations` não existe | :39, :156-163 | IMPLEMENTADO (doc defasado) | AGENTS.md "Ledger reconciliado (2026-11-22): 241 migrations"; docs/AUDITORIA_TECNICA_SCORECARD.md:24 mediu 216 aplicadas; db-migrations.yml:215 `db push --yes` | Estado atual do ledger NÃO VERIFICADO por mim. |
| D3-3 | 4 migrations em base64 inexecutáveis; objetos ausentes | :165-178 | PARCIAL | Arquivos agora legíveis (ex. 20260721083823_A1-assert-service-or-admin-guard.sql). D18 reconstruída em supabase/migrations/20261124030000_d18_durable_workflow_execution.sql:1-8 e usada (`complete_workflow_step` em workflow-engine/index.ts:183) | Ver D3-4..D3-6. |
| D3-4 | `assert_service_or_admin()` nunca chegou a existir | :171 | PARCIAL (código morto) | Definida em 20260721083823_A1-*.sql:39; zero chamadas em qualquer função/edge (ver AB2) | Usar nos guards SECURITY DEFINER. |
| D3-5 | A/B testing: `ab_assignments`, `assign_ab_variant()`, `record_ab_event()` | :173-175 | PARCIAL (código morto) | Definidos só em 20260721235500_C14 (1 migration); `rg "ab_assignments\|assign_ab_variant\|record_ab_event" src supabase/functions` = 0 | Nenhum fluxo de campanha atribui variante ou registra evento A/B; UI/edge não existem. Existência no banco NÃO VERIFICADA. |
| D3-6 | `v_extensions_audit` (view) | :172 | PARCIAL (código morto) | Definida só em 20260721084800_A3A4; 0 usos em src/functions | Nenhuma tela consulta. |
| D3-7 | `workflow_run_events` (execução durável) | :176 | IMPLEMENTADO | Reconstruída em 20261124030000_d18_durable_workflow_execution.sql; workflow-engine/index.ts:177-189 usa `complete_workflow_step` | Aplicação no banco NÃO VERIFICADA. |
| D3-8 | Só 6 de 30 crons versionados; os 17 que chamam edge não estão no repo | :192-213 | IMPLEMENTADO (doc defasado) | Todos os 29 nomes de job listados no doc aparecem em migrations (`rg "'<job>'" supabase/migrations` ≥1 para cada um: process-scrape-queue, sync-gmaps-jobs, web-scrape-worker-30s, cnpj-enrich-worker-every-2min, campaign-dispatch-10min, dlq-alerts-15min...); edges HTTP em 20261121190000_version_crons_with_vault_key.sql | — |
| D3-9 | R4: `capture_dlq_health_snapshots` falha 100% por FK órfã (org `...0099`) | :73-104 | IMPLEMENTADO (fix no repo) | supabase/migrations/20261124010000_cron_snapshot_org_guard.sql:1-30 (JOIN com `organizations`) | Confirmar no banco que o job passou a ter sucesso; as 13 linhas órfãs em `scrape_dead_letter` continuam (não há limpeza nem FK) — NÃO VERIFICADO. |
| D3-10 | Crons agendados antes das funções existirem (`reap_stuck_queue_tasks(integer)` etc.) | :106 | NÃO VERIFICÁVEL | — | Depende de `cron.job_run_details`. |
| D3-11 | Idempotência com uso marginal (`idempotency_keys`=3) | :38 | PARCIAL | Só gmaps-proxy usa (`rg -l idempotency_keys supabase/functions` → gmaps-proxy) | Outras escritas externas (campaign-dispatch, oracle-push-bitrix, webhooks) sem chave de idempotência. |
| D3-12 | Tabelas dormentes — **sem nenhum escritor no código** | :139-148 | PARCIAL (tabela morta) | `lusha_credit_usage_log`: 0 refs em src/functions/INSERT (ver D2-8). `company_reviews`: só leitura em src/hooks/useCompanyReviews.ts:24 (UI src/components/lux/CompanyReviewsList.tsx em CompanyDetailModal), nenhum INSERT em src/edges/migrations — gmaps-proxy aceita `extra_reviews` (index.ts:417) mas não grava reviews | Criar escritor (lusha-reveal gravar consumo; sync do gmaps gravar reviews) ou remover. |
| D3-13 | Tabelas dormentes com escritor só via SQL/RPC | :147-148 | IMPLEMENTADO no código | `oracle_rate_limits` (RPC em 20260715170326_*.sql:45), `apollo_search_cache` (RPCs `apollo_cache_get/put` em supabase/functions/_shared/apollo-cache.ts:131,154, usada por oracle-search-decisors), `org_retry_policies` (20260721204338_*.sql:92), `partition_advisories`, `cnpj_enrich_rate_state` | Volume NÃO VERIFICADO. |
| D3-14 | Demais tabelas dormentes (alertas/SLA, web scrape, instagram, campanhas, e-mail, automações, CNPJ, observabilidade, config por org, api_keys, deal_tasks, invites, lusha_dm_search_history, job_exports, qa_test_runs, scrape_results, retry_policy_advisories) | :139-148 | NÃO VERIFICÁVEL (todas têm código que escreve) | Ex.: `lusha_dm_search_history` insert em src/components/lux/LushaIntelligenceView.tsx:171-176; `org_scrape_rate_limits` src/hooks/useOrgRateLimit.ts:25,50; `organization_invites` src/hooks/useOrganizations.ts:98-174; `oauth_sandbox_snapshots` src/hooks/useOAuthSandboxSnapshots.ts:52; `sla_autotune_runs` escrita pela edge sla-auto-tune; `web_scrape_results` pelas edges web-scrape-*; `api_request_logs` por public-api | Dormência é de uso/flag (web_scrape_enabled=false, OAuth nunca conectado), não de código ausente. |
| D3-15 | `automation_alerts` existe mas o alerta `job_completed` não notifica | :144 | PARCIAL | workflow-engine/index.ts:863-875 (comentário "In a real scenario...") | ver E11. |
| D3-16 | 107 funções SECURITY DEFINER não auditadas; `check-security-definer.sh` nunca executa | :220 | PARCIAL | scripts/check-security-definer.sh existe; exige `SUPABASE_DB_URL` (AGENTS.md) | Rodar com secret configurado. |
| D3-17 | Panorama (95 tabelas, 149 views, 255 policies, 30 crons) | :13-23 | NÃO VERIFICÁVEL | sem acesso ao banco; snapshot `docs/contexto/supabase/` inexistente na branch `contexto` | — |

### docs/schema-tabelas-principais.md (53 tabelas documentadas)

Verificação por tabela: `CREATE TABLE` em `supabase/migrations/` + referência em `src/` (sem types/registries/testes) e em `supabase/functions/`. **Todas as 53 têm `CREATE TABLE` em migration.** Colunas não foram conferidas uma a uma (o doc diz ter sido extraído de `information_schema` de produção, sem data — NÃO VERIFICADO coluna a coluna).

| # | Tabela | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| ST1 | `lusha_credit_usage_log` | docs/schema-tabelas-principais.md:576 | PARCIAL (tabela morta) | CREATE em 20260715150000_lusha_credit_usage_log_redeclara.sql; src=0, edges=0, INSERT=0 | Ninguém lê nem escreve. |
| ST2 | `company_reviews` | :150 | PARCIAL (sem escritor) | CREATE 20260721165045_*.sql:3; só leitura em src/hooks/useCompanyReviews.ts:24 | Nenhum código insere reviews; UI CompanyReviewsList sempre vazia. |
| ST3 | `places_api_usage` | :417 | PARCIAL | Escrita só via RPC `record_places_api_call` (20260721173318_*.sql:34) chamada apenas por supabase/functions/gmaps-places-search/index.ts:105 — edge sem chamador (D2-14); `_shared/places-fallback.ts` (usado por gmaps-proxy e scrape-queue-worker) não registra uso | Card src/components/lux/PlacesApiUsageCard.tsx nunca terá dado se o fallback for o caminho real. |
| ST4 | `api_latency_snapshots` | :1127 | IMPLEMENTADO (via SQL) | INSERT em 20261124010000_cron_snapshot_org_guard.sql:106 e 20261124150000_*.sql:30; leitura via RPC `api_latency_stats/trend` (comentário src/integrations/supabase/withOrg.ts:180) | — |
| ST5 | `campaign_messages` | :667 | IMPLEMENTADO (só edge) | edge campaign-dispatch escreve; src=0 (nenhuma tela lê mensagens individuais) | Sem UI de mensagens enviadas (só agregados). |
| ST6 | `api_request_logs`, `idempotency_keys`, `health_checks` | :987, :1009, :1094 | IMPLEMENTADO (só edge) | public-api, gmaps-proxy (index.ts:358), health/index.ts:132 | Sem UI (src=0) — ok para log. |
| ST7 | `user_roles` | :75 | IMPLEMENTADO (via edges/SQL `has_role`) | edges=5; src=0 | — |

**Tabelas IMPLEMENTADO (CREATE + leitura/escrita no código):** organizations, organization_members, organization_invites (src/hooks/useOrganizations.ts:98), profiles, companies, stakeholders, deals, deal_stages (src/hooks/useDeals.ts:49 + seed 20260422202642_*.sql:123), deal_tasks, deal_activities, intent_signals, scrape_jobs, scrape_queue, scrape_results, scrape_dead_letter, org_proxies, org_scrape_rate_limits (src/hooks/useOrgRateLimit.ts:25), job_exports, lusha_contacts, lusha_search_sessions, lusha_dm_search_history (LushaIntelligenceView.tsx:171), campaigns, campaign_recipients, campaign_events, campaign_replies (INSERT SQL 20260423104533_*.sql:147; UI CampaignTrackingDrawer.tsx:117), email_accounts, email_suppressions, email_sync_log, workflows, workflow_runs, automation_steps, automation_execution_logs, automation_alerts, api_keys, webhooks, webhook_deliveries, audit_logs, notifications, feature_flags, ipc_config, db_health_snapshots, dlq_health_snapshots, vault_cookie_snapshots, circuit_breakers.

### docs/erd.md

| # | Item (entidade/atributo/relação) | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| ER1 | `ORGANIZATIONS.plan` e `ORGANIZATIONS.settings jsonb` | docs/erd.md:27-28 | AUSENTE | CREATE em supabase/migrations/20260422201601_*.sql: colunas `id, name, slug, owner_id, created_at, updated_at`; `rg "ALTER TABLE ... organizations ... ADD COLUMN ... (plan\|settings)"` = 0 | Colunas não existem; ERD omite `slug`/`owner_id`. Não há conceito de plano/billing no schema. |
| ER2 | `ORGANIZATIONS \|\|--o{ PROFILES` com `PROFILES.organization_id FK` e `PROFILES.email` | :7, :32-37 | AUSENTE (modelo errado) | profiles (20260329230948_*.sql): `id→auth.users, full_name, avatar_url, skin, ...`; sem `organization_id` nem `email` (ALTER = 0). Vínculo real é N:N via `organization_members` | ERD deveria mostrar `ORGANIZATION_MEMBERS`. |
| ER3 | `PROFILES \|\|--o{ USER_ROLES` | :13 | IMPLEMENTADO | tabela `user_roles` + `has_role()` (ver BS12) | — |
| ER4 | `COMPANIES.version "Optimistic Locking"` e `DEALS.version` | :46, :63 | IMPLEMENTADO | 20260513140311_*.sql:2-3; uso src/hooks/useDeals.ts:182, EditCompanyDialog.tsx:271 | — |
| ER5 | `DEALS.stage string` | :61 | PARCIAL (doc defasado) | deals tem `stage_id uuid REFERENCES deal_stages` (20260422202642_*.sql) | ERD não mostra `DEAL_STAGES`. |
| ER6 | `COMPANIES \|\|--o{ DEALS` (`DEALS.company_id FK`) | :16, :60 | IMPLEMENTADO | `company_id uuid REFERENCES companies ON DELETE SET NULL` (20260422202642_*.sql) | — |
| ER7 | `COMPANIES \|\|--o{ SCRAPE_RESULTS` e `SCRAPE_JOBS \|\|--o{ SCRAPE_RESULTS` | :17, :22 | IMPLEMENTADO | scrape_results: `job_id→scrape_jobs`, `company_id→companies` (20260329204544_*.sql) | — |
| ER8 | `CAMPAIGNS \|\|--o{ WORKFLOW_RUNS` "executa" | :20 | AUSENTE | workflow_runs: `workflow_id→workflows` (20260329204931_*.sql); nenhuma coluna `campaign_id` | Relação inexistente; o certo é `WORKFLOWS \|\|--o{ WORKFLOW_RUNS`. |
| ER9 | `CAMPAIGNS \|\|--o{ CAMPAIGN_EVENTS` | :19 | IMPLEMENTADO | tabela campaign_events + UI CampaignTrackingDrawer | — |
| ER10 | `SCRAPE_JOBS.status pending/running/completed/failed`, `source 'gmaps'`, `config jsonb` | :52-54 | IMPLEMENTADO | 20260329204544_*.sql (`status DEFAULT 'pending'`, `source DEFAULT 'gmaps'`, `config JSONB`) | Sem CHECK de enum de status (NÃO VERIFICADO em migrations posteriores). |
| ER11 | `audit_logs`: "trilha imutável por organização" | :74 | IMPLEMENTADO (via RLS) | Só policies SELECT em audit_logs (20261126000000_audit_logs_escopo_organizacao.sql:12-27); nenhuma policy UPDATE/DELETE | service_role pode alterar; não há trigger de imutabilidade. |
| ER12 | "Gerado automaticamente" | :77 | PARCIAL | Nenhum script no repo gera `docs/erd.md` (`rg "erd.md" scripts` não encontrou gerador) | ERD escrito à mão e defasado (cobre 7 de ~95 tabelas). |

### docs/auth.md (arquivo em texto puro — não estava em base64)

| # | Item | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| AU1 | Senha mín. 8 + maiúscula + número + especial | docs/auth.md:8 | IMPLEMENTADO | src/lib/schemas/auth.ts:26-28, :44-46 (regex maiúscula/especial) | — |
| AU2 | `PasswordStrengthMeter` em tempo real | :10 | IMPLEMENTADO | src/components/lux/auth/PasswordStrengthMeter.tsx usado em src/components/lux/auth/LoginCard.tsx e src/pages/ResetPassword.tsx | — |
| AU3 | HIBP (leaked password protection) | :11, :21-24, :63 | NÃO VERIFICÁVEL | Config de painel; sem `[auth]` em supabase/config.toml | Ativar no painel do projeto `pttzwlbidamibjssqiqb`. |
| AU4 | OTP/Magic link expiry 3600s; Email confirm | :15-19, :66 | NÃO VERIFICÁVEL | Config de painel (nada no repo) | Conferir no painel. |
| AU5 | Rate limit client-side 5 tentativas (LocalStorage) | :28 | IMPLEMENTADO | src/hooks/useLoginForm.ts:23 `useRateLimit("login", { maxAttempts: 5, ... })` | — |
| AU6 | Rate limit server-side: edge `auth-rate-limit` → `auth_rate_limits` | :29, :67 | IMPLEMENTADO | supabase/functions/auth-rate-limit/index.ts:67,102; chamada via `checkServerRateLimit` (useLoginForm.ts:23) | — |
| AU7 | Supabase Auth bloqueio 15 min após 5 tentativas | :30 | NÃO VERIFICÁVEL | Config de painel; a janela de 15 min é da edge (AUDITORIA_TECNICA_SCORECARD.md:45), não do Supabase Auth | — |
| AU8 | MFA TOTP "integração futura" | :32-41, :68 | IMPLEMENTADO (doc defasado) | src/hooks/useMFA.ts, src/components/lux/settings/MFASetup.tsx, MFAVerify.tsx, src/components/lux/settings/MFASetup (SettingsView.tsx:251), AAL2 em src/contexts/AuthContext.tsx:9-42 | — |
| AU9 | MFA obrigatório por org (I41) | :69 | AUSENTE | `rg -i "mfa_required\|require_mfa" src supabase/migrations` = 0 | Coluna/flag por org + gate no AuthContext. |
| AU10 | Google OAuth "via Lovable AI Gateway" | :45 | IMPLEMENTADO (via lib Lovable) / NÃO VERIFICÁVEL em produção | src/hooks/useLoginForm.ts:70 `lovable.auth.signInWithOAuth("google")`; src/integrations/lovable/index.ts:14 | Depende do broker OAuth da Lovable — AGENTS.md diz que a hospedagem Lovable está morta e a produção está na Vercel; funcionamento do login Google em `promo-lux-v2.vercel.app` NÃO VERIFICADO. |
| AU11 | Sign-up anônimo desativado | :46, :65 | NÃO VERIFICÁVEL | Config de painel | — |
| AU12 | SSO/SAML (Okta, Azure AD...) — I42 | :48-51, :70 | AUSENTE | `rg -i "signInWithSSO\|saml" src supabase` = 0 (existe edge `scim` para provisionamento, não SSO) | Login SSO no front + config de provider. |
| AU13 | Login attempts auditados em `audit_logs` via trigger genérico | :55 | AUSENTE | Único trigger em `auth.users` é `AFTER INSERT` (cadastro) em supabase/migrations/20260329230948_*.sql:52; auth-rate-limit não grava em audit_logs | Nenhum registro de tentativa de login em audit_logs (só `auth_rate_limits`). |
| AU14 | Guards explícitos `assert_service_or_admin()` (ADR-009) | :56 | PARCIAL (código morto) | ver AB2 — definida, nunca chamada | — |
| AU15 | Monitoramento `v_sec_definer_anon_grants` (zero linhas = seguro) | :57 | IMPLEMENTADO (guarda condicional) | View em supabase/migrations/20260721083823_A1-*.sql; guarda scripts/check-anon-grants-view.sh rodando em .github/workflows/ci.yml:143 | Exige `SUPABASE_DB_URL`; sem ela sai verde sem consultar (AGENTS.md). |

### docs/prod-readiness.md (cada item de checklist)

| # | Item | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| PR1 | Gates locais: `tsc -b`, lint-ratchet 26/26, vitest 85 arq/922 testes, `vite build`, Deno 29 testes | docs/prod-readiness.md:13-19, :126 | NÃO VERIFICÁVEL nesta auditoria | Não executei (bloco só leitura, custo); números são de 2026-11-14 | Re-rodar `npx tsc --noEmit -p tsconfig.app.json`, `npm run lint`, `npm run test` para atualizar. |
| PR2 | `db-migrations` apply falhando (`db push` sem `--yes`) — fix PR #38 | :28, :38-52, :118, :127 | IMPLEMENTADO (doc defasado) | .github/workflows/db-migrations.yml:215 `supabase db push --yes --linked` | Run verde pós-fix: NÃO VERIFICADO. |
| PR3 | `edge-tests-daily` rls-tests com `SERVICE_ROLE_KEY` (PR #35) | :29, :33-36 | IMPLEMENTADO | .github/workflows/edge-tests-daily.yml:148,157 | Job só roda em `workflow_dispatch` (ver SC9). |
| PR4 | CodeQL "roda em PR" | :31 | NÃO VERIFICÁVEL | não conferi workflow/config de CodeQL nesta passada (AGENTS.md lista 9 workflows) | — |
| PR5 | Rotas: 10 listadas (`/login`, `/.lovable/oauth/consent`, `/reset-password`, `/invite/:token`, `/`, `/monitoring`, `/settings/cnpj`, `/admin/companies`, `/lusha`, `*`) | :58-71 | IMPLEMENTADO (doc defasado) | `rg 'path="' src/App.tsx` → as 10 + **`/status` e `/survey/:token`** (não documentadas) | Atualizar lista. |
| PR6 | 23 views em `src/lib/viewRegistry.ts` com lazy | :73 | IMPLEMENTADO | `rg -c "lazy\(" src/lib/viewRegistry.ts` = 23 | — |
| PR7 | 61 edge functions deployáveis | :75-77 | IMPLEMENTADO (doc defasado) | Hoje 63; faltam na lista `export-scrape-job` e `prune-job-exports` | Atualizar. |
| PR8 | Probes de produção (`/functions/v1/health` 200, admin-list-companies 401, REST anon 404) | :81-90 | NÃO VERIFICÁVEL | Sondagem de 14/11; não refeita | `gmaps_api unhealthy` (gmaps.atomicabr.com.br) registrado como dependência externa — estado atual NÃO VERIFICADO. |
| PR9 | "Lovable deploy em produção ✅ · Vercel não é produção" | :102 | PARCIAL (doc contraditório) | O próprio doc em :83 e AGENTS.md dizem o inverso: Vercel (`promo-lux-v2.vercel.app`, vercel.json) é produção e Lovable é legado morto | Corrigir :102. |
| PR10 | 217 migrations; 99 tabelas; 107 `enable RLS`; 401 policies | :94-96, :129 | IMPLEMENTADO (doc defasado) | Hoje 241 migrations (AGENTS.md); 135 linhas `ENABLE ROW LEVEL SECURITY` nas migrations | Atualizar números. |
| PR11 | Drift: `20261113185209` (revoke) não aplicada | :97, :130 | NÃO VERIFICÁVEL (provavelmente resolvido) | AGENTS.md: ledger reconciliado em 2026-11-22 | Confirmar `schema_migrations`. |
| PR12 | 3 funções SECURITY DEFINER órfãs (`exec_sql`, `_qa_run_test`, `mcp_exec`) — RCE via `exec_sql` | :98, :116, :131 | PARCIAL | supabase/migrations/20261113185209_c8b5eb39-*.sql:2-13 faz `REVOKE ALL ... FROM PUBLIC, anon, authenticated`, mas **não há `DROP FUNCTION`** para nenhuma das 3 (`rg "DROP FUNCTION[^;]*(exec_sql\|_qa_run_test\|mcp_exec)" supabase/migrations` = 0) | As funções continuam existindo no banco (executáveis por service_role/postgres) e fora do schema versionado. Remover com DROP (DDL → dono). |
| PR13 | Advisors: 2 ERROR falso-positivo (`v_sec_definer_anon_grants`/`v_extensions_audit`) | :97 | NÃO VERIFICÁVEL | Views definidas em 20260721083823_A1 e 20260721084800_A3A4 | `v_extensions_audit` sem nenhum uso no código (D3-6). |
| PR14 | TODO/FIXME reais = 2 em RLSDiscoveryView.tsx (gerador de snippet) | :109 | IMPLEMENTADO | src/components/lux/settings/RLSDiscoveryView.tsx:40, :97 (texto gerado para o dev) | — |
| PR15 | "Mock/hardcode/handler vazio: nenhum" | :110 | PARCIAL | Contra-exemplo: alerta `job_completed` só loga (workflow-engine/index.ts:874 "In a real scenario..."); org sentinela de teste `...0099` citada em src/pages/AdminCompanies.tsx:30 (segundo 20261124010000_cron_snapshot_org_guard.sql:7-8) | Afirmação absoluta não se sustenta. |
| PR16 | Integrações Lusha/Apify/Oracle/Instagram/Web scrape/e-mail com fila + DLQ + alertas | :105 | PARCIAL | Filas/DLQ existem (instagram_scrape_dead_letter, web_scrape_dead_letter, scrape_dead_letter); web scrape desligado por flag (D2-3); Lusha sem log de crédito (D2-8) | — |
| PR17 | Environment `production` com Required reviewers | :122, :132 | NÃO VERIFICÁVEL | Config do GitHub; não consultei a API | — |
| PR18 | `npm run build` falha no PowerShell por `&&` | :18 | PARCIAL | package.json:15 ainda usa `vite build && (...)` | Só afeta Windows/PowerShell antigo. |

