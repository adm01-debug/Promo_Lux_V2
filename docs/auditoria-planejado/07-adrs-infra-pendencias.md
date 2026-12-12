# Bloco F — Decisões (ADR), infra, runbooks e pendências × código

Auditoria somente leitura em `o repositório` (HEAD local, 2026-11-28). Evidência = arquivo:linha, comando ou API do GitHub (MCP FOREVER, leitura).
`node_modules` ausente: **nenhuma suíte vitest/playwright foi executada** aqui; afirmações sobre testes = "arquivo existe e cobre X", não "passa".
Comandos executados de fato: `node scripts/automation.mjs doctor --static` (ok/healthy) e `node scripts/ci/check-claude-md-integrity.mjs` (OK).
Sem acesso a banco de produção nem a rede externa (curl → 000): estado de produção = NÃO VERIFICÁVEL.

## Contagem (linhas das tabelas de detalhe + tabela compacta)

| Status | Qtde |
|---|---:|
| AUSENTE | 19 |
| PARCIAL | 66 |
| NÃO VERIFICÁVEL | 23 |
| IMPLEMENTADO | 87 |
| **Total** | **195** (108 linhas de detalhe + 87 na tabela compacta) |

Obs.: "PARCIAL (doc defasado)" = o doc afirma algo que o código já mudou/corrigiu ou contradiz; o item conta como PARCIAL porque o doc de agente induz erro.

## Documentos cobertos
- `docs/adr/001…029` (29 arquivos; há **dois ADR-007** e **não existe ADR-010**, citado por ADR-011:51)
- `docs/runbooks/disaster-recovery.md`, `drift-reconciliacao-2026-11-13.md`, `migration-template.md`, `migrations.md`
- `docs/pendencias/_backlog-verificado.md`, `_estado-itens-1-3.md`, `_linha-de-base.md`
- `docs/AUTOMACAO_LOCAL.md`, `docs/estado/05-infra-ci-testes.md`
- `docs/agentes/banco.md`, `github-ci.md`, `lovable-deploy.md`, `mapa-repo.md`, `regras-dominio.md`, `servicos-externos.md`
- `CONTRIBUTING.md`

## Fatos transversais (provados, usados em vários itens)
- **Nenhum guard de banco roda de verdade no CI.** O job `db-guards` (`.github/workflows/ci.yml:94-155`) não declara `environment:` e lê `secrets.SUPABASE_DB_URL`; a API do GitHub lista só 5 secrets de repositório (`E2E_TEST_EMAIL`, `E2E_TEST_PASSWORD`, `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`) e os Environments `staging`/`Production` têm só `SUPABASE_ACCESS_TOKEN` + `SUPABASE_DB_PASSWORD`. Sem a variável, os 5 scripts fazem `exit 0` (`check-function-grants.sh:13-18`, `check-audit-triggers.sh:13-18`, `check-anon-grants-view.sh:14-20`, `check-security-definer.sh:15-18`, `check-queue-kind-coverage.sh:7-11`). O snapshot do banco (`contexto.yml:238-244`) também nunca rodou: `origin/contexto:docs/contexto/00-INDEX.md` diz "`docs/contexto/supabase/` (ainda não existe — o produtor não rodou)".
- **Nenhum workflow executa Playwright.** `rg -n "e2e|playwright" .github/workflows/` → só um comentário em `ci.yml:90`. Todos os "guard-rails E2E" das rodadas 24–33 são arquivos sem runner.
- **CI está vivo e verde hoje** (contradiz vários docs): `CI Pipeline` push main `success` em 2026-11-28 17:44 e 17:52; `Edge Functions Daily Tests (Deno)` `success` (340 runs, últimas 5 OK); `Production Smoke Test` `success` 24–28/11; `ci.yml` tem 155 linhas de YAML.
- **11 workflows** existem (`automation-local, ci, contexto, db-migrations, dependency-review, deploy-watchdog, edge-functions-deploy, edge-tests-daily, functions-retirement, inventario-estado-semanal, production-smoke`); AGENTS.md diz 9, `github-ci.md:43` diz 5.

---

### ADR-001 Design system
| # | Item planejado | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 1 | Primary gold `#D4A520` em HSL sobre fundo ~#0A0D14 | 001:10,14 | PARCIAL | `src/index.css:20` `--primary: 45 100% 55%` (≈#FFC21A, não #D4A520); existem ainda temas extra com `--primary: 210 100% 58%` (`index.css:93`) | Alinhar token ao valor decidido ou atualizar o ADR (há multi-tema não documentado) |
| 2 | Utilitários globais `.gold-glow` e `.card-glass` | 001:15 | AUSENTE | `grep` em `src/index.css`: só `.glass` (:459,507,534) e `@keyframes gold-glow-pulse` (:788); `rg "card-glass\|gold-glow" src/**/*.tsx` → 0 | Definir as classes ou corrigir o ADR para `.glass` |
| 3 | Regra: nunca cor hardcoded | 001:20 | PARCIAL | 11 ocorrências `text-white`/`bg-black` em 7 arquivos (ex.: `monitoring/JobDetailsSheet.tsx:642,685`, `GradientAvatar.tsx:79`); 425 classes de paleta Tailwind crua (`text-red-500`, `bg-emerald-…`) em `src/` | Lint/regra que barre paleta crua; migração para tokens semânticos |

### ADR-002 RLS por user_id
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 4 | RLS por `user_id = auth.uid()` em "12 tabelas"; "todo novo dado inclui user_id" | 002:10-11,21 | PARCIAL (doc defasado) | Modelo real é `organization_id` + `is_org_member(_org_id,_user_id)` (`withOrg.ts:87-129`, migration `20260422201601:67`); ADR não marcado como substituído pelo ADR-007 | Marcar ADR-002 como "Substituído por ADR-007" |

### ADR-003 Edge como proxy seguro
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 5 | CORS com whitelist em todas as edges | 003:13 | PARCIAL | `ALLOWED_ORIGINS` em 15 arquivos; `"Access-Control-Allow-Origin": "*"` em 29 (ex.: `system-recovery-status/index.ts:7`, `public-api/index.ts:23`, `mcp-query/index.ts:11`) | Whitelist nas edges chamadas pelo browser que hoje usam `*` (ou documentar quais são públicas por desenho) |
| 6 | Input validado com Zod | 003:12 | PARCIAL | `rg -l zod supabase/functions --glob '**/index.ts'` → 16 de 63 edges | Zod nas demais entradas HTTP |

### ADR-004 Realtime privado
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 7 | Todo canal com user_id/org no nome **e** no filtro | 004:10-12,18 | PARCIAL | `LushaIntelligenceView.tsx:143-147` canal fixo `"lusha-dm-history-sync"` sem filtro em `lusha_dm_search_history`; `useRealtimeJobDetails.ts:15` `job-details:${jobId}` sem user/org | Nomear e filtrar por org esses 2 canais |
| 8 | "Canais privados" | 004:9 | PARCIAL | `rg "private: true" src` → 0; o prefixo `private:` (ex.: `NotificationsPanel.tsx:90`) é só nome — não usa Realtime Authorization; isolamento depende só do RLS de `postgres_changes` | Ativar `config: { private: true }` + policies em `realtime.messages`, ou corrigir o ADR |

### ADR-005 AI Gateway
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 9 | Contexto com dados reais do tenant | 005:12-17 | PARCIAL | `ai-agent/index.ts:116-123` filtra tudo por `.eq("user_id", userId)` — ignora `organization_id` (dados da org de outros membros não entram) e não filtra `deleted_at` (conta empresas na lixeira) | Trocar escopo para org + `.is("deleted_at", null)` |

### ADR-006 Logging estruturado
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 10 | Edges emitem JSON com `request_id`; "nunca console direto — sempre `createLogger()`" | 006:10-21,30 | PARCIAL | `createLogger` é função **local copiada** em só 5 edges (`ai-agent:34`, `gmaps-proxy:77`, `lusha-search:34`, `rls-tests:27`, `workflow-engine:34`); +3 usam `_shared/oracle-logger.ts`; não há `createLogger` em `_shared`; 31 `index.ts` com `console.(log\|error\|warn)` direto (ex.: `health/index.ts:139`, `track-click/index.ts:42,64`) | Logger compartilhado em `_shared` e migração das ~55 edges restantes |
| 11 | Front: `console.error` só em DEV | 006:22,24 | PARCIAL | 25 `console.*` em 12 arquivos; `src/main.tsx:7,12` sem guarda `import.meta.env.DEV` | Guardar por DEV ou logger do front |
| 12 | Guarda de CI do ADR-006 | 006 (+ci) | PARCIAL | `ci.yml:58-80` só procura `console.log` (ignora error/warn) e isenta `console.log(JSON.stringify(` | Estender a error/warn ou aceitar oficialmente |

### ADR-007 (dois arquivos) withOrg
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 13 | Numeração de ADR íntegra | `docs/adr/` | PARCIAL | `007-multi-tenant-defense-in-depth.md` e `007-org-isolation-proxy.md` tratam do mesmo tema; `010` não existe mas é citado (`011:7,51`) | **FEITO 2026-12-07**: 007 fundido em `007-multi-tenant-defense-in-depth.md` (conteúdo dos dois preservado), `010-motor-de-scrape-web-nativo.md` escrito, e ADR-002 marcado como substituído pelo 007 |
| 14 | Regra: preferir `db.from()` a `supabase.from()` em tabela escopada | 007-org:22 | PARCIAL | Varredura: 27 `supabase.from("<tabela ORG_SCOPED>")` em 14 arquivos — `ScrapeResultsView.tsx:69,81,134,177,184`, `useStatusPage.ts:102-157` (incidents), `CampaignTrackingDrawer.tsx:82,101,116`, `useIpAllowlist.ts:38,88,105`, `CompanyDetailModal.tsx:188` (update de `companies` sem org e sem `version`) | Migrar para `db` ou listar como exceção consciente |

### ADR-008 Soft delete e retenção
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 15 | `api_keys` e `webhook_deliveries` com hard delete imediato | 008:18 | PARCIAL (divergente) | Código aplica **soft delete** em `api_keys` e `webhooks` (`withOrg.ts:141-150`; migration `20261121083400:8-9,38-39`) | Atualizar ADR ou voltar a hard delete |
| 16 | Chave de API excluída deixa de autenticar | 008 (implícito) | PARCIAL — **BUG** | `useApiKeys.ts:82` `db.from("api_keys").delete()` vira `UPDATE deleted_at` (`withOrg.ts:375-380`) sem `active=false`; `authenticate_api_key` só checa `key_hash` + `active = true` + `expires_at` (`20261124180000:16,46-47`) → chave "excluída" ativa autentica a `public-api` por até 30 dias (até o purge) | Filtrar `deleted_at IS NULL` na função (DDL) ou setar `active=false` ao excluir |
| 17 | Webhook excluído para de receber eventos | 008 (implícito) | PARCIAL — **BUG** | `enqueue_webhook_event` (última definição `20260422203255:110-111`) seleciona `WHERE user_id=… AND active = true` sem `deleted_at`; `webhook-dispatcher/index.ts:172-173` só checa `wh.active` → webhook na lixeira continua disparando | Filtro `deleted_at IS NULL` no trigger e no dispatcher |

### ADR-009 Security baseline
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 18 | `check-security-definer.sh` "executa no CI e falha o build" | 009:38 | PARCIAL | Step existe (`ci.yml:145-149`), allowlist com 27 entradas (`scripts/sql/security-definer-allowlist.txt`), mas sem `SUPABASE_DB_URL` em lugar nenhum → `exit 0` (`check-security-definer.sh:15-18`) | Criar secret `SUPABASE_DB_URL` (dono) e fazer o guard **falhar** em push sem ele |
| 19 | 19/20 warnings do linter são baseline; `pg_net` em public | 009:7,30-32 | NÃO VERIFICÁVEL | Estado do linter de produção | — |

### ADR-011 Rodada 17
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 20 | Linter 35→28 WARNs após `search_path` | 011:24,41-43 | NÃO VERIFICÁVEL | Linter de produção | — |
| 21 | Referência ao ADR-010 (motor de scrape web) | 011:7,51 | AUSENTE | `ls docs/adr` → não há 010 | Escrever ADR-010 ou remover referência |

### ADR-012 Rodada 18
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 22 | CI guard `queue_kind` falha o build | 012:27-32 | PARCIAL | `check-queue-kind-coverage.sh:7-11` sai 0 sem DB_URL; secret inexistente | Ver item 18 |
| 23 | Preflight escreve `public/reports/web-scrape-round18.json` | 012:34-36 | PARCIAL | `gen-round18-preflight.ts:55` grava `round18-preflight.json`; o arquivo citado não existe | Corrigir nome no ADR |
| 24 | Deno tests de `dlq-alerts` e `retry-policy-tuner` (Rodada 19 → 20) | 012:49-50; 013:50-51 | AUSENTE | `ls supabase/functions/dlq-alerts supabase/functions/retry-policy-tuner` → só `index.ts`; `rg` em testes → 0 | Extrair lógica para `_shared` e testar |
| 25 | Crons `round18-*` ativos em produção | 012:22-25 | NÃO VERIFICÁVEL | Repo: `20261124010000_cron_snapshot_org_guard.sql:146-169` (registra que `round18-capture-dlq-snapshots-10m` teve 2.486 falhas, :14) | Conferir `cron.job_run_details` |

### ADR-013 Rodada 19
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 26 | (Escopo R20) partições nativas em `web_scrape_results` | 013:52 | AUSENTE | `rg -i "partition of\|partition by range" supabase/migrations` → só window functions | — (roadmap) |
| 27 | (Escopo R20) worker web em streaming | 013:53 | PARCIAL | `web-scrape-worker/index.ts:144` usa `res.body?.getReader()` (leitura limitada), sem rewrite de pipeline | Decidir se ainda é objetivo |
| 28 | Validação B9/B10/E (cron ativo, grants) | 013:69-71 | NÃO VERIFICÁVEL | Produção | — |

### ADR-014 Rodada 20
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 29 | Teste E2E de concorrência real de claim (2 workers) para R21 | 014:31 | AUSENTE | R21 só fez Monte Carlo (`gen-round21-preflight.ts`); `rg "SKIP LOCKED\|concurren" src/tests supabase/functions/**/test* e2e` → 0 | Teste contra Postgres descartável com 2 conexões |
| 30 | Camadas C/D/G: 40 execuções de cron 100% succeeded | 014:13-17 | NÃO VERIFICÁVEL | Produção | — |

### ADR-015/016/017 Rodadas 21–23
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 31 | Testes de `permission denied` (fila, regressão, anon) | 015:14-23 | NÃO VERIFICÁVEL | Feitos à mão em produção, sem script no repo | Transformar em teste de grants (depende do item 18) |
| 32 | Preflight Monte Carlo 400 cenários (R22) | 016:15-17 | AUSENTE | Não há `gen-round22-*` em `scripts/` nem relatório em `public/reports/` | — |
| 33 | `pg_trgm` → schema `extensions` "na próxima rodada" | 016:30 | AUSENTE | Nenhuma migration move `pg_trgm` (só `20260721084800:43` classifica como "movível") | Janela de manutenção (dono) |
| 34 | "CI guard (`ci.yml`) continua bloqueando PRs que introduzam ERRORs" do linter | 017:53 | AUSENTE | `ci.yml` não tem step de linter/advisors Supabase (jobs: quality-gate, security-scan, db-guards) | Step de advisors com DB_URL/token |
| 35 | "security-memory" atualizado | 017:52 | NÃO VERIFICÁVEL | Fora do repo (memória da plataforma) | — |

### ADR-018/019/020 Rodadas 24–26
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 36 | Allowlist SD bidirecional "bloqueia PR" | 018:32-38 | PARCIAL | Lógica NEW/STALE existe (`check-security-definer.sh:46-57`), mas guard é no-op no CI (item 18) | Item 18 |
| 37 | `e2e/dlq-web-smoke.spec.ts` valida ciclo DLQ web | 018:40-48 | PARCIAL — **quebrado** | Sem runner (nenhum workflow roda Playwright); além disso chama `replay_web_dead_letter_batch({_organization_id,_limit})` com service_role (`dlq-web-smoke.spec.ts:64-67`) — a sobrecarga de 2 args faz `IF auth.uid() IS NULL THEN RAISE 'Não autenticado'` (`20260721223228:250-255`) | Reescrever para chamar a edge `web-dlq-replay` ou a sobrecarga de 5 args com `p_actor` |
| 38 | RPO ≤ 15 min / RTO ≤ 30 min "confirmados" | 020:41; DR:70 | PARCIAL | Só simulação (`gen-round26-preflight.ts`); nenhum exercício real de restore | Teste de restore real (PITR) |

### ADR-021 Rodada 27
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 39 | CRIT-03: `lusha_credit_usage_log` "append-only por edges" e `lusha_dm_search_history` "gravado por edges Oracle" | 021:55-64; `withOrg.ts:192,194` | PARCIAL — tabelas sem escritor | `rg` por insert nessas tabelas em `supabase/functions` e `supabase/migrations` → 0; só leitura em `LushaIntelligenceView.tsx:120` + realtime `:143` | Gravar crédito/histórico nas edges Lusha/Oracle (ou remover leitura/UI) |
| 40 | Roadmap: split de `LushaIntelligenceView`, `OracleV2Panel`, `CompanyDetailModal` | 021:110 | PARCIAL | `wc -l`: 2.329 / 872 (`lusha/OracleV2Panel.tsx`) / 549 — Oracle e CompanyDetail **cresceram** (eram 839/452) | Continuar split |
| 41 | Roadmap: acessibilidade sistemática (aria-label em icon-only, id+htmlFor) | 021:111; 022:115-116 | PARCIAL | Heurística: 33 de 51 `<Button size="icon">` sem `aria-label`/`title` (ex.: `CompanyPagination.tsx` 3, `WebhooksPanel.tsx` 3, `Header.tsx` 2) | Sweep + teste axe |
| 42 | 100% (679/679) testes passam | 021:99 | NÃO VERIFICÁVEL | Sem `node_modules`; CI de hoje verde (indício, não prova do número) | — |

### ADR-022/023 Rodadas 28–29
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 43 | Sweep a11y de 12 diálogos com Playwright | 022:103-106 | PARCIAL | `e2e/accessibility.spec.ts` existe; sem runner | Rodar E2E no CI |
| 44 | "Escritas em `companies` fail-safe contra concorrência" | 023:54-55 | PARCIAL | `EditCompanyDialog.tsx:264-271` ok, mas `CompanyDetailModal.tsx:188` faz `supabase.from("companies").update({...patch, enriched:true})` sem `version` | Aplicar o mesmo contrato no modal |

### ADR-024…029 Rodadas 30–35 (Lusha)
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 45 | E2E `lusha-smoke.spec.ts` como guard-rail "verde" | 024:27; 025:28; 026:39 | PARCIAL | Arquivo existe; nenhum workflow executa Playwright — "verde" nunca foi observado em CI | Job Playwright |
| 46 | Preflight Monte Carlo R30 (1.200 cenários, seed 3030) | 024:23 | AUSENTE | Sem script `gen-round30*`/`mc-r30*` e sem relatório | — |
| 47 | Split dos modais (`detailsModal`, AlertDialog de exclusão, Dialog de preferências) | 025:47-49; 026:52-54 | AUSENTE | Ainda no pai: `LushaIntelligenceView.tsx:70` (`detailsModal`), `:2100` (AlertDialog) | Extrair componentes |
| 48 | Interação de UI (cliques Buscar/Revelar) na R34 | 027:33-34,46-47 | AUSENTE | `grep -c "\.click(" e2e/lusha-flows.spec.ts e2e/lusha-smoke.spec.ts` → 0/0; a R34 fez só testes de primitivas | Specs com clique |
| 49 | `lusha-flows.spec.ts` (11 casos) roda em CI ("zero créditos em CI") | 027:36-42 | PARCIAL | 11 `test(` presentes, mocks em `e2e/helpers/lushaMocks.ts:34-268`; sem runner | Job Playwright |
| 50 | Testes de contrato da edge `lusha-reveal` | 027:53 | IMPLEMENTADO (2026-12-12) | `supabase/functions/lusha-reveal/__tests__/corpo-validado.test.ts` | — |
| 51 | Preflights R31–R34 | 025–028 | AUSENTE | Nenhum script/relatório (só R35: `scripts/mc-r35-preflight.ts`) | — |

### Runbook `disaster-recovery.md`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 52 | Drenar DLQ: `SELECT replay_dead_letter_batch(NULL,500)` e `replay_web_dead_letter_batch(NULL,500)` | DR:41-47 | PARCIAL — **comando falha** | Rodado via SQL/service_role, `auth.uid()` é NULL e ambas lançam `'Não autenticado'` (`20260712192505:11-16`; `20260721223228:250-255`). O caminho válido é a edge `web-dlq-replay`/`instagram-dlq-replay` → sobrecarga de 5 args restrita a service_role (`20261126200000:24-30,101-104`) | Reescrever §2 com a edge ou `p_actor` |
| 53 | Rearmar cron "via histórico de migrations R21/R24/R25" | DR:34-36 | PARCIAL | Crons hoje são versionados em `20261121190000_version_crons_with_vault_key.sql` (+ `20261124010000`); runbook não cita | Apontar para a migration canônica |
| 54 | Backups automáticos ≤ 15 min | DR:70 | NÃO VERIFICÁVEL | Plano/PITR do Supabase; o "validado" é simulação | Conferir painel |
| 55 | Checklist de idade dos snapshots | DR:71-74 | NÃO VERIFICÁVEL | Produção | — |

### Runbook `drift-reconciliacao-2026-11-13.md`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 56 | 3 órfãs removidas; tracking = 216 = árvore local | drift:15-33 | NÃO VERIFICÁVEL | Produção; repo hoje tem 279 migrations | — |
| 57 | Objetos `mcp_exec`, `mcp_exec_many` "permanecem intactos" | drift:17-18 | NÃO VERIFICÁVEL (risco) | Funções de execução de SQL vivem só no banco (`20261124070000:367` "Não versionadas de propósito: exec_sql, mcp_exec, mcp_exec_many, _qa_run_test"; revogadas de anon/authenticated em `20261113185209:23-25`) | Inventariar/remover com o dono |
| 58 | Formatação do runbook | drift:7-37 | PARCIAL | Crases viraram `\` literais (`\supabase_migrations.schema_migrations\`, `\\\`) e `required_reviewers`/`branch_policy` perderam a 1ª letra (`\equired_reviewers\`, `\ranch_policy\`) | Corrigir markdown |

### Runbook `migrations.md`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 59 | `push` em main → job `apply` pendente de aprovação no Environment `production` | mig:27,116-120 | PARCIAL (doc defasado) | `db-migrations.yml:170-177` `apply` só roda em `workflow_dispatch`; o cabeçalho (`:19-26`) diz que em produção **quem aplica é a integração Supabase do GitHub no merge** | Reescrever §1/§3.4 |
| 60 | "Não permite aplicar em produção sem revisão humana, por construção" | mig:205-206 | NÃO VERIFICÁVEL (provável falso) | Se a integração Supabase aplica no merge (`db-migrations.yml:19-21`), o `required_reviewers` do Environment não participa; não há branch protection (github-ci.md:28) | Confirmar a integração no painel Supabase |
| 61 | "Nenhuma edge function expõe SQL arbitrário por HTTP/MCP" | mig:4-7,199-201 | PARCIAL — **falso no código** | `supabase/functions/mcp-query/index.ts:1-5,16,76-90`: aceita `sql`/`sql_b64`, bloqueia só `DROP/TRUNCATE/ALTER SYSTEM/RESET ALL` (INSERT/UPDATE/DELETE/CREATE/ALTER TABLE/GRANT passam), executa via `rpc/exec_sql` com **service_role**; modo `admin` faz proxy de `storage/v1` e `auth/v1` com service_role (:49-65); gate `x-mcp-secret` comparado com `!==` (:38, não timing-safe); CORS `*`; `verify_jwt = false` (`config.toml:45-46`) | Decisão do dono: remover ou restringir a SELECT read-only (há branch `claude/fix-mcp-sql-read-only-261125-2345` com run de 28/11) |
| 62 | Template SQL usava `org_id` e `public.current_org_id()` | mig:143-158 | **RESOLVIDO 2026-12-05** | `runbooks/migrations.md` agora declara `organization_id UUID NOT NULL REFERENCES public.organizations(id)` e a policy usa `is_org_member(organization_id, auth.uid())`. Validado em Postgres 16. | — |

### Runbook `migration-template.md`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 63 | Policies `public.is_org_member(org_id)` (1 argumento) | tmpl:44,48-49 | PARCIAL — **SQL quebra** | Só existe `is_org_member(_org_id uuid, _user_id uuid)` sem default (`20260422201601:67`, `20260713105447:33`) → `function does not exist` | `is_org_member(organization_id, auth.uid())` |
| 64 | Coluna `org_id` no template | tmpl:27 | **RESOLVIDO 2026-12-05** | Renomeada para `organization_id` em `migration-template.md` e `runbooks/migrations.md`. | — |
| 65 | RPC `SECURITY DEFINER` com `GRANT … TO authenticated` | tmpl:76-89 | PARCIAL | Não menciona a allowlist obrigatória do ADR-009 (`security-definer-allowlist.txt`) | Acrescentar passo |
| 66 | "migration aplicada pelo canal interno do Lovable Cloud" | tmpl:3-6 | PARCIAL (doc defasado) | Lovable declarado morto (`lovable-deploy.md:105`); prod via integração Supabase/`db-migrations.yml` dispatch | Atualizar |

### `docs/pendencias/*`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 67 | Item 2: soft delete ampliado "ABERTA… não aplicada em produção" | estado:6-10 | PARCIAL (doc defasado) | Já no repo: `20261121083400_soft_delete_tabelas_negocio.sql`, `withOrg.ts:141-150` (8 tabelas), purge `:32-39`; produção NÃO VERIFICÁVEL; efeitos colaterais = itens 16 e 17 | Atualizar pendência; corrigir bugs 16/17 |
| 68 | Item 3: rotação `ADMIN_LIST_TOKEN` (`VITE_ADMIN_LIST_TOKEN` no Vercel) | estado:12-16 | PARCIAL | Superado: `admin-list-companies/index.ts:29-31,39` agora JWT + papel admin; nada em `src/` lê `VITE_ADMIN_LIST_TOKEN`. Mas a env `VITE_ADMIN_LIST_TOKEN` (pública por ser `VITE_*`) e o secret `ADMIN_LIST_TOKEN` podem continuar nos painéis | Dono remover as duas envs nos painéis (NÃO VERIFICÁVEL daqui) |
| 69 | Desligar Lovable legacy (ação do dono) | base:33; backlog:54 | NÃO VERIFICÁVEL | Sem rede (curl → 000); AGENTS.md diz que ainda responde 200 | Dono |
| 70 | Gaps "não executar": SSO/SAML, BYOK, SOC2, mobile | backlog:10-14 | AUSENTE | SAML: nada em migrations/functions/src. Obs.: **SCIM já existe** (`supabase/functions/scim/index.ts`, `ScimPanel.tsx`) — doc defasado nesse ponto | Decisão de negócio |
| 71 | Tabela `suppressions` | backlog:37-38 | IMPLEMENTADO (nome diferente) (2026-12-12) | Produção (`information_schema.tables`) só tem `email_suppressions` — o doc usava nome errado. UI: `EmailSuppressionsView.tsx` + `useEmailSuppressions.ts` | Nome do doc estava errado, não a implementação. |
| 72 | `role_permissions`: `PermissionGate` em 13 componentes | backlog:34 | PARCIAL | 12 arquivos usam `PermissionGate`/`usePermissions(` (5 com `PermissionGate`) | Ajuste de número |
| 73 | Dependency Review (Advanced Security desligada) | backlog:45-46 | PARCIAL (aceito) | `dependency-review.yml:36` `continue-on-error: true` → o check nunca barra CVE | Decisão de custo (AS) |
| 74 | Smoke CORS "cobrindo 17 functions" | backlog:51-52 | PARCIAL (número) | `production-smoke.yml:60` lista 15; runs `success` 24–28/11 | Ajustar doc |
| 75 | Workflow: registry de handlers / ordem livre dos steps | backlog:107-108 | AUSENTE | `workflow-engine/index.ts:504,596,719` só liga/desliga 3 fases fixas | Opcional (arquitetura) |
| 76 | Reconciliação de ledger (225 = 225; 0 sem RLS) | backlog:56-68 | NÃO VERIFICÁVEL | Produção | — |

### `docs/AUTOMACAO_LOCAL.md`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 77 | Hooks pre-commit/pre-push via ponte privada | auto:26-28 | NÃO VERIFICÁVEL | `doctor --static` → `"hooks":"not_installed"`; depende de cada clone | — |
| 78 | Timer noturno 04:30 (`repo-maintenance.service`) | auto:29-31 | NÃO VERIFICÁVEL | Fora do repo | — |
| 79 | Tabela "Registro exato dos demais scripts" | auto:45-92 | PARCIAL (doc defasado) | Todos os 42 caminhos citados existem; mas `scripts/automation.config.json` registra outros não listados (`check-edge-fn-target.sh:201`, `retire-functions.sh:209`, `check-no-secret-echo.sh:233`, `check-hardcoded-secrets.sh:145`, `check-migration-drift.sh:161` …) | Regerar a tabela a partir do JSON |
| 80 | "Workflows anteriores preservados: 5" | auto:114-120 | PARCIAL (doc defasado) | Há 11 workflows | Atualizar |
| 81 | `check-claude-md-integrity.mjs` sem chamador | auto:61 | PARCIAL | Correto: não roda em nenhum workflow nem hook (`rg` em `.github`, `.husky`) — guarda só manual; executado aqui: OK | Pôr no `ci.yml` |

### `docs/estado/05-infra-ci-testes.md`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 82 | Guards de banco verdes com variável vazia | 05:66-76 | PARCIAL (persiste) | Mesmo padrão nos 5 scripts; e o secret não existe (fatos transversais) | Falhar sem DB_URL em push; criar secret |
| 83 | `check-anon-grants-view.sh` "em push sem DB_URL: FALHA" (comentário do próprio script) | script:9 | PARCIAL | Comentário diz FALHA, código faz `exit 0` (`:17-20`) e também `exit 0` se a view não existir (`:29-31`) | Alinhar código ao contrato |
| 84 | Suíte E2E sem runner (20 specs) | 05:117-119 | IMPLEMENTADO (2026-12-12) | `.github/workflows/ci.yml` roda Playwright: `npx playwright install --with-deps chromium` (:124) + `npx playwright test` (:136); job `E2E (Playwright)` é check obrigatório no ruleset 27261319 | — |
| 85 | Gate de cobertura em CI | 05:138 | **FECHADO** | `quality-gate` roda `npm run test:coverage` com catraca em `vitest.config.ts` | — |
| 86 | `build` engole falha do PDF (`\|\| echo`) | 05:137 | PARCIAL (persiste) | `package.json` build: `vite build && (npm run generate-audit-pdf \|\| echo …)` | Decidir se o PDF importa |
| 87 | Husky + commitlint duplicado, sem `commit-msg` | 05:136 | PARCIAL (persiste) | `commitlint.config.cjs` e `.js`; `.husky/` só `pre-commit` (lint-staged) | Remover duplicata / hook commit-msg |
| 88 | Copilot PR Reviewer | 05:142 | NÃO VERIFICÁVEL | Plataforma | — |
| 89 | Ledger `schema_migrations` inexistente | 05:135 | NÃO VERIFICÁVEL (doc defasado) | AGENTS.md e backlog:56-59 dizem reconciliado | — |

### `docs/agentes/*.md`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 90 | github-ci: "5 workflows", "nenhum concluiu com sucesso", armadilhas 1,2,4,5,7 (base64, typo, runner Deno errado) | github-ci:41-76 | PARCIAL (doc defasado) | Todas corrigidas: `ci.yml` 155 linhas, `grep -c SUPAAASE` → 0, `check-anon-grants-view.sh` 42 linhas, `edge-tests-daily.yml:49-57` exclui vitest, runs verdes | Reescrever seção |
| 91 | github-ci: Required reviewers em `production` "NÃO VERIFICADO" | github-ci:34 | PARCIAL (doc defasado) | API: Environment `Production` com `required_reviewers` (adm01-debug) + `branch_policy` custom; `can_admins_bypass: true`, `prevent_self_review: false` | Atualizar tabela |
| 92 | github-ci/banco/AGENTS: "`db-migrations.yml` aplica em produção no push da main" | github-ci:82-84; banco:66-69 | PARCIAL (doc defasado) | `db-migrations.yml:170-177` (só dispatch) | Atualizar |
| 93 | github-ci: perímetro (branch protection vazia, delete_branch_on_merge=false…) | github-ci:26-33 | NÃO VERIFICÁVEL | Não consultado nesta auditoria | — |
| 94 | lovable-deploy: edge-deploy "plan e apply ambos com environment Production" | lovable:114 | PARCIAL | `plan` usa `staging` em PR (`edge-functions-deploy.yml:83-90`); `apply` usa production fora de PR (:118-126) | Ajustar |
| 95 | lovable-deploy: "25 entradas com `verify_jwt = false`" | lovable:115 | PARCIAL (número) | `grep -c "verify_jwt = false" supabase/config.toml` → 29 | Ajustar |
| 96 | banco.md: `pesfxhlbsjfmlysdkzhr` cravado em 3 lugares, divergência não resolvida | banco:26-37 (e AGENTS.md) | PARCIAL (doc defasado) | `config.toml:1` = `pttzwlbidamibjssqiqb`; `rg pesfxhlbsjfmlysdkzhr` fora de docs → 0 | Atualizar AGENTS/banco/regras-dominio:169 |
| 97 | banco.md: 6 migrations base64 "entrega perdida" | banco:76-85 | PARCIAL (doc defasado) | A1/A3A4 decodificadas (176/144 linhas); C13/C14/D18/H37 viraram no-op e foram reimplementadas (`20261124020000_c13…`, `20261122310000_c14…`, `20261124030000_d18…`, `20261124000000_h37…`) | Atualizar |
| 98 | banco.md: ledger "não existe" | banco:24,72-75 | NÃO VERIFICÁVEL (doc defasado) | AGENTS.md diz reconciliado em 22/11 | — |
| 99 | mapa-repo: contagens e hook pre-commit (`bun run lint && bunx tsc && bun run test`) | mapa:28-35,66 | PARCIAL (doc defasado) | 93 hooks (não 73), 11 pages (não 9), 63 edges (não 58), 279 migrations (não 212, "4 base64" → 0); `.husky/pre-commit` roda `lint-staged` | Atualizar |
| 100 | regras-dominio: logging "via `_shared/oracle-logger.ts`/`tracing.ts`" | regras:155-157 | PARCIAL | Só 4 edges importam esses módulos (gmaps-proxy, oracle-search-decisors, oracle-enrich-contact, oracle-push-bitrix) | Ver item 10 |
| 101 | regras-dominio: guard `queue_kind` e anon-grants "no ci.yml morto"/"corrompido" | regras:121-123,150-151 | PARCIAL (doc defasado) | CI vivo; scripts legíveis; ainda no-op por falta de secret | Atualizar |
| 102 | servicos-externos: Hiker "nenhum cron, nenhum chamador" | serv:27 | PARCIAL (doc defasado) | Cron `instagram-worker-1min` (`20261122280000_cron_instagram_worker.sql:31`); UI `InstagramEnqueuePanel.tsx`, `InstagramConnectionPanel.tsx` | Atualizar |
| 103 | servicos-externos: `scrape_results` não persistido pelo GMaps | serv:17 | PARCIAL (doc defasado no código) | `gmaps-proxy/index.ts:530` chama `saveScrapeResults` (+ teste `gmaps-proxy/__tests__/contingencia-grava.test.ts`); produção NÃO VERIFICÁVEL | Medir no banco |
| 104 | servicos-externos: `edge-tests-daily` roda com os 3 mocks | serv:35 | PARCIAL | Só `APIFY_MOCK_MODE` e `HIKER_MOCK_MODE` (`edge-tests-daily.yml:77-78`); `APIFY_MOCK_FAULTS` ausente | Ajustar doc ou YAML |
| 105 | servicos-externos: "4 arquivos Deno-nativos excluídos" | serv:41-43 | PARCIAL (número) | `vitest.config.ts:59-66` exclui 7 (+places-fallback, companies-upsert, scim-core) | Ajustar |
| 106 | servicos-externos: contagens de linhas por integração | serv:15-27 | NÃO VERIFICÁVEL | Produção | — |

### `CONTRIBUTING.md`
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 107 | Tabela "Testes e CI" | contrib:69-79 | PARCIAL — arquivo corrompido | `od -c` mostra caracteres de controle no lugar de crases: `\n`+`pm run test`, `\b`+`un run test`, `\v`+`itest` (4 linhas com 0x08/0x0B) — renderiza quebrado | Reescrever as linhas 71-79 |
| 108 | "Todo PR deve passar pelo pipeline de CI" | contrib:61 | NÃO VERIFICÁVEL | Sem required checks/branch protection segundo github-ci:28-29 (não reconferido) | — |

---

## Itens IMPLEMENTADO (prova de cobertura)

| Item | Evidência curta |
|---|---|
| ADR-001 fontes Space Grotesk / JetBrains Mono | `index.css:1,469,475`; `tailwind.config.ts:18-19` |
| ADR-002 `handle_new_user` | `20260329230948…`, `20260711185013…` |
| ADR-002 edge `rls-tests` + UI | `rls-tests/index.ts`; `RLSVerificationPanel.tsx`; job `rls-tests` em `edge-tests-daily.yml:107` |
| ADR-003 timeouts explícitos | `gmaps-proxy/index.ts:135,276,492` `AbortSignal.timeout` |
| ADR-003 front não chama API externa | `rg 'fetch\("https?://' src` → 0 |
| ADR-003 CORS Vercel no gmaps-proxy | `gmaps-proxy/index.ts:53-54` |
| ADR-004 hooks realtime com org no nome | `useRealtimeCompanies.ts:28`, `useRealtimeScrapeJobs.ts:24`, `useAutomationsMonitor.ts:132` |
| ADR-005 gateway, modelo, 1500 tokens, temp 0.7 | `ai-agent/index.ts:159-172` |
| ADR-005 contexto: top10, últimas 5, setores, IPC | `ai-agent/index.ts:118-123,142-148` |
| ADR-006 ErrorBoundary | `App.tsx:23,300` |
| ADR-007 Proxy fail-closed + deny-by-default | `withOrg.ts:331-334,342-395` |
| ADR-007 `OrgMismatchError` + `orgErrorHandler` | `withOrg.ts:220-267`; `orgErrorHandler.ts:15` |
| ADR-007 registry + teste de sincronia gerado de migrations | `__tests__/withOrg.registry.test.ts`, `orgFixtureSync.test.ts` (usa `scripts/ci/gerar-org-scoped-fixture.mjs`) |
| ADR-008 soft delete 8 tabelas + lixeira | `withOrg.ts:141-150,375-395,428-463`; `viewRegistry.ts:30,67` (`recycle-bin`) |
| ADR-008 purge 30 dias + cron | `purge-soft-deleted/index.ts:28` → `purge_soft_deleted()` (`20261121083400:32-39`); cron `purge-soft-deleted-daily` (`20261121190000:60-62`) |
| ADR-008 `api_request_logs` 90d / `audit_logs` 1827d | `20261125150000_auditoria_retencao_5_anos.sql:28,57-59` |
| ADR-009 migrations de revoke citadas | `20260721153915_…`, `20260721154002_…` |
| ADR-009 allowlist canônica | `scripts/sql/security-definer-allowlist.txt` (27 entradas) |
| ADR-011 `queue_kind` + tuner 2 motores | `retry-policy-tuner/index.ts:91,152` |
| ADR-011 dlq-alerts 2 motores + snapshot web | `dlq-alerts/index.ts:27,111,114` |
| ADR-011 chaos gated por flag | `web-scrape-worker/index.ts:213,377` |
| ADR-011 load-stress web | `src/tests/load-stress.test.ts:44` |
| ADR-011 relatório R17 | `public/reports/web-scrape-round17.json` |
| ADR-012 UI multi-fila | `RetryPolicyAdvisoriesPanel.tsx:45,146-157`; `useDlqAlertSettings.ts:25,84`; `DbHealthDashboard.tsx:205` |
| ADR-012 crons round18 versionados | `20261124010000:146,169` |
| ADR-013 chaos determinístico mulberry32 | `_shared/web-scrape/chaos.ts:4,28-32` |
| ADR-013 auditoria `source='chaos'` | `web-scrape-worker/index.ts:219` |
| ADR-013 `fn_web_scrape_regression_check` + cron | `20260722111704…`; `20261124010000:152,210` |
| ADR-013 `MultiQueueResilienceCard` montado | `Monitoring.tsx:57,735` |
| ADR-014 testes χ² e stress | `_shared/__tests__/chaos.chi2.test.ts`, `chaos.stress.test.ts`, `chaos.test.ts` |
| ADR-014 `gen-round20-validation.ts` + relatório | `scripts/`, `public/reports/round20-validation.json` |
| ADR-015 revoke `fn_lux_*` | `20260722113909…` |
| ADR-015 preflight R21 + CHANGELOG | `gen-round21-preflight.ts:62-63`; `CHANGELOG.md:28` |
| ADR-016 revoke `api_latency_percentiles`/`dlq_top_reasons` | `20260722114256:1-2` |
| ADR-018 `pg_net_health_snapshots` + `pg_net_health` | `20260722115903…` |
| ADR-018 edge `pg-net-watchdog` + cron 30m | `pg-net-watchdog/index.ts:37,52`; cron `pg-net-watchdog-30m` em `20261121190000` |
| ADR-018 preflight R24 | `gen-round24-preflight.ts:85` |
| ADR-019 cooldown, try_lock, prune + cron semanal | `pg-net-watchdog/index.ts:30,71`; `20260722123959:61-65` |
| ADR-020 BRIN em 3 tabelas | `20260722124907:3-10` |
| ADR-020 `system_recovery_health` + edge admin + painel | `system-recovery-status/index.ts:29,38`; `SystemRecoveryPanel.tsx:189` (Monitoring) |
| ADR-021 CRIT-01 gate service_role (4 funções vivas; 2 aposentadas) | `isCronAuthorized` em dlq-alerts:9, pg-net-watchdog:5, retry-policy-tuner:6, circuit-breaker-alerts:16; `_shared/cron-auth.ts:33-45` |
| ADR-021 CRIT-02 dedup gmaps-proxy | `gmaps-proxy/index.ts:437-455` |
| ADR-021 CRIT-04 realtime DELETE | `useDashboardData.ts:68-87` |
| ADR-021 CRIT-05 `cancelled` em useTaskReminders | `useTaskReminders.ts:18-39` |
| ADR-021 AlertDialog em deleteStage/Task/Deal | `useConfirm` em `StagesManagerDialog`, `DealTasksPanel`, `DealDetailDrawer` |
| ADR-021 `verify_jwt=false` para crons em config.toml | 29 entradas; dlq-alerts, pg-net-watchdog, retry-policy-tuner etc. |
| ADR-022 `useConfirm` + Provider + teste | `src/hooks/useConfirm.tsx`; `App.tsx:22,307`; `hooks/__tests__/useConfirm.test.tsx` |
| ADR-022 0 `window.confirm` | `rg "window\.confirm" src` → 0 |
| ADR-022 locking `useDeals.updateDeal` | `useDeals.ts:182-201` |
| ADR-022 aria-label pontuais | `DealDetailDrawer.tsx:70`; `EnvProfilesPanel.tsx:203` |
| ADR-022 preflight R28 | `gen-round28-preflight.ts:104` |
| ADR-023 locking `EditCompanyDialog` | `EditCompanyDialog.tsx:264-271` |
| ADR-023 preflight R29 | `gen-round29-preflight.ts:96` |
| ADR-024 `lusha/types.ts`, `constants.ts`, `StatusBadge.tsx` | `src/components/lux/lusha/` |
| ADR-025 `DecisionMakersGrid` + 8 testes | `DecisionMakersGrid.tsx`; `DecisionMakersGrid.test.tsx` (8 casos) |
| ADR-026 `SessionsPanel` + testes (e paginação server-side, cumprindo o "R33+") | `SessionsPanel.tsx:40,94-131`; `LushaIntelligenceView.tsx:2095`; `SessionsPanel.test.tsx` |
| ADR-027 helpers de mock + 11 casos | `e2e/helpers/lushaMocks.ts:34-268`; `e2e/lusha-flows.spec.ts` |
| ADR-028 testes StatusBadge/constants/types | `StatusBadge.test.tsx:24` (`it.each`); `constants.test.ts`; `types.test.ts` (nome difere de `types.test-d.ts`; checado por tsc via `tsconfig.app.json` include `src`) |
| ADR-029 fuzz historyUtils + type-test + preflight | `lusha/__tests__/historyUtils.fuzz.test.ts`; `DecisionMakersGrid.test-d.ts` (7 `expectTypeOf`, checado por tsc); `scripts/mc-r35-preflight.ts` |
| DR: diagnóstico via edge/SQL, `pg_net_health(24)`, `/health` | `system-recovery-status/`, `pg_net_health` migration, `supabase/functions/health/` |
| Drift: Environment production com required reviewers + branch policy | API GitHub `list_environments` (Production) |
| migrations.md: scripts `db:*` | `package.json` db:start/new/diff/reset/lint/verify/status/plan |
| migrations.md: jobs lint/shadow/plan + `check-migration-target.sh` | `db-migrations.yml:68,82,118,137,192` |
| migrations.md: secrets nos Environments | API: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` em staging e Production |
| migration-template: `handle_updated_at` | `20260529192436…`, `20260711185013…` |
| Pendência: tabelas scheduled_reports/dashboard_layouts/bulk_imports/deal_predictions/lead_scores integradas | `useScheduledReports`→`ScheduledReportsTab`→`AnalyticsView`; `useDashboardLayout.ts:66`; `ImportCompaniesDialog.tsx:72`; `DealsView.tsx:13-14,27` |
| Pendência: CORS Vercel (PR #79) | `gmaps-proxy/index.ts:54`; `production-smoke.yml:53-64` |
| Pendência: steps de workflow não decorativos | `_shared/workflow-phases.ts`; `workflow-engine/index.ts:504,596,719`; `WorkflowsView.tsx:20,229`; `src/components/automation/WorkflowEditor.tsx` |
| AUTOMACAO: aliases `automation:*` | `package.json` |
| AUTOMACAO: `doctor --static` | executado: `{"ok":true,"status":"healthy",…"issues":[]}` |
| AUTOMACAO: workflow `automation-local.yml` | run push main `success` 28/11 17:44/17:52 |
| AUTOMACAO: suites listadas e `.prettierrc`/`npm run format` | arquivos existem; `format` = `prettier --write .` |
| 05: `ci.yml` legível e verde | 155 linhas; runs `success` |
| 05: typo `SUPAAASE` corrigido | `grep -c` → 0 |
| 05: 11 arquivos base64 decodificados | `wc -l` > 0 em todos |
| 05: `edge-tests-daily` com runner certo | `edge-tests-daily.yml:49-57`; 340 runs, últimas `success` |
| 05: Required reviewers em produção | API (ver acima) |
| agentes: MCP do produto 5 tools = manifesto | `.lovable/mcp/manifest.json` × `mcp/index.ts` (mesmos 5 nomes) |
| agentes: `vercel.json`, porta 8080, cobertura (catraca, não 70%) | `vercel.json`; `playwright.config.ts:20,38`; `vitest.config.ts:14-18` |
| agentes: `withOrg` deny-by-default (linhas citadas :151/:292 hoje são :177/:332) | `withOrg.ts:331-334` |
| agentes: `rls_coverage_complete` | `rls-tests/index.ts:395-403` |
| agentes: `updateContact` em safe-update | `_shared/safe-update.ts:13` |
| agentes: flag `use_places_api_new` | `20260721160918:4`; `PlacesApiNewToggle.tsx:11`; `gmaps-places-search/index.ts:3` |
| agentes: cron `reap-stuck-queue-tasks` versionado | presente na lista de `cron.schedule` das migrations |
| agentes: integridade do AGENTS.md | `check-claude-md-integrity.mjs` → "AGENTS.md OK: 8 secoes presentes" |
| CONTRIBUTING: job manual rls-tests | `edge-tests-daily.yml:107-111` (`if: workflow_dispatch`) |
| CONTRIBUTING: scripts lint/test | `package.json` |
