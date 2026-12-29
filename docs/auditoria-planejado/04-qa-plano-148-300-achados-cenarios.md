# C2 — QA (segunda metade do plano + achados + cenários + progresso)

> ## ⚠️ Documento histórico — não use como ordem de execução
>
> Este é um **retrato de 2026-11-28** (`main` = `e6143c2`). As colunas `AUSENTE` abaixo descrevem o que
> faltava **naquele dia**, não o estado atual. Vários itens já fechados continuam marcados `AUSENTE`
> aqui (ex.: G7-1, G7-2, G7-3, G20-1, G20-2, G20-4, G22-6, G34-1).
>
> **Antes de executar qualquer etapa deste plano, leia:**
> 1. `docs/auditoria-planejado/10-situacao-real-dos-achados-2026-12-12.md` — achados reclassificados com
>    evidência conferida **em produção**.
> 2. `docs/qa/05-PROGRESSO.md` — status vivo (hoje: 300 de 300 etapas concluídas — leia a [errata](../qa/05-PROGRESSO.md) antes de usar o número).
>
> Em caso de divergência, vale o que estiver verificado em produção.

Base auditada: `main` = `origin/main` = `e6143c2` (2026-11-28, "marca a etapa 018 como concluida (#281)"). Somente leitura.

**Documentos cobertos:** `docs/qa/03-ACHADOS.md` (105 achados + 1 informativo, inteiro) · `docs/qa/04-PLANO.md` linhas 2351–4677 (etapas 148–300 + backlog) · `docs/qa/02-CENARIOS.md` (138 linhas de cenário extraídas; o doc diz 139) · `docs/qa/05-PROGRESSO.md` (300 etapas: 114 `[x]`, 186 `[ ]`; registro de divergências e achados novos).

**Limitações (honestidade):** sem `node_modules` no container → `npm run lint`, `tsc` e `vitest` **NÃO EXECUTADOS** (só leitura estática). Sem SQL no projeto `pttzwlbidamibjssqiqb` → estado de produção do banco = NÃO VERIFICÁVEL. GitHub consultado por REST/MCP (visibilidade, PRs abertas, nomes de secrets e environments).

## Contagens

| Bloco | IMPLEMENTADO | PARCIAL | AUSENTE | NÃO VERIFICÁVEL |
|---|---:|---:|---:|---:|
| 03-ACHADOS (105) — "foi corrigido?" | 29 | 24 | 52 | 0 (+G23-8 informativo NV) |
| 04-PLANO etapas 148–300 (153) | 41 | 13 | 90 | 9 |
| 02-CENARIOS (138) — "tem teste automatizado?" | SIM 35 | PARCIAL 16 | NÃO 87 | — |

**Achados transversais sobre o 05-PROGRESSO:**
- **Falso `[x]`:** etapas **058, 059, 060, 061, 062** estão marcadas "FECHADO 2026-11-28 — PR #282/#283", mas as PRs **#282 e #283 estão abertas** (REST `pulls?state=open`) e o código não está na `main`: `rg reap_stuck_campaign_messages supabase/` → só a ocorrência em `20261124070000_baseline_drift_schema_logico.sql` (contagem de view), nenhuma função nova; `campaign-dispatch/index.ts:416-422` ainda envia (`sendGmail/sendOutlook`) **antes** de gravar `campaign_messages`.
- **Feito mas não marcado (`[ ]` defasado):** 136 (flag Places), 145 (retenção — trocada por 5 anos), 148 (provável), 177, 252, 278, 297.
- **12 PRs abertas** hoje (#285, #283, #282, #276, #264, #254, #253, #251, #247, #245, #244, #228) cobrem etapas 001/002, 019, 027/029, 037, 039, 040/042/043, 056, 058-062, 149/150, 020/023 — todas aguardando o dono (migration/infra). As 8 PRs antigas (#148–#158) não aparecem mais abertas.
- **Repositório continua PÚBLICO:** `gh api repos/adm01-debug/Promo_Lux_V2` → `{"private":false,"visibility":"public"}` — contradiz `AGENTS.md` §Fluxo Git.

---

## A. 03-ACHADOS — cada achado foi corrigido?

### A.1 AUSENTE / PARCIAL (detalhe)

| # | Achado | Fonte | Status | Evidência (hoje) | O que falta exatamente |
|---|---|---|---|---|---|
| G1-2 | Chaves de cache sem organização | 03:53 | PARCIAL | Quase todas ganharam `activeOrgId` (`useDeals.ts:45,134`, `useApiKeys.ts:38`, `useWebhooks.ts:50`…). Restam `CampaignsView.tsx:101` `["campaigns", isDemoMode]` e `useWebScrape.ts:158` `["web-dlq-health"]` | incluir `activeOrgId` nessas duas chaves |
| G1-3 | Leituras/escritas cruas fora do `withOrg` | 03:63 | PARCIAL | script sobre `src/` (não-teste): **155** `supabase.from()` crus, **27 em tabelas de `ORG_SCOPED_TABLES`** — ex.: `useSatisfaction.ts:52,112`, `useSalesGoals.ts:78`, `useWebhooks.ts:98,113`, `useIpAllowlist.ts:38,88,105`, `useStatusPage.ts:102,134,138,157`, `ScrapeResultsView.tsx:69,81,134,177,184`, `CampaignTrackingDrawer.tsx:82,101,116`, `AIAgentView.tsx:99`, `CompanyDetailModal.tsx:188`, `IntentSignalsView.tsx:66`, `OrgViolationsView.tsx:103`, `RLSVerificationPanel.tsx:132`, `useEmailAccountAuditLog.ts:153`, `orgErrorHandler.ts:479` | trocar as 27 chamadas por `db.from`; regra de lint (etapa 300) |
| G1-4 | Papel "admin" por padrão sem org | 03:71 | AUSENTE | `src/hooks/usePermissions.ts:36` `if (!activeOrgId) return "admin"` | retornar papel restrito/indefinido até carregar (etapa 259) |
| G2-2 | Lint vermelho na `main` | 03:118 | PARCIAL | CI agora usa ratchet (`ci.yml:37` `node scripts/ci/lint-ratchet.mjs`); `scripts/ci/eslint-baseline.json` congela **26 issues em 7 arquivos**; `hiker-client.ts:251-266,367` ainda com `any`. `npm run lint` NÃO EXECUTADO (sem node_modules) | zerar os 22 erros + 4 avisos (etapas 276/277); `docs/ESTADO_ATUAL.md:42` ainda diz "0 errors" |
| G4-2 | Demo libera rotas protegidas | 03:179 | AUSENTE | `src/App.tsx:144-145` `if (isDemoMode) return <>{children}</>` | decisão do dono (etapa 092) |
| G5-1 | Erros de leitura viram "zero" | 03:189 | PARCIAL | Corrigidos `useWeeklyPerformance.ts:29-35`, `useDeals`, `useOnboardingState`. **Resta** `useICPConfig.ts:92` `await db.from("ipc_config").update({is_active:false}).neq("id", id);` sem ler `error` | tratar erro antes de ativar; idealmente índice único parcial (etapa 194) |
| G6-2 | `/monitoring` em demo abre vazio | 03:215 | PARCIAL | `DemoNotice` só é usado em `src/pages/Index.tsx`; `src/pages/Monitoring.tsx` tem 0 ocorrências de `isDemoMode`; `DEMO_UNSUPPORTED_VIEWS` (`demoViews.ts:11-29`) só cobre views do `Index` ("monitoring" ali é a view Status do Sistema, não a página) | aviso de demo na página `/monitoring` |
| G7-1 | "Excluir Conta" não existe | 03:226 | AUSENTE | `docs/LGPD.md:29` ainda promete; `rg "Excluir Conta|delete-account|deleteAccount" src supabase/functions` → 0 | etapa 152 (decidir: implementar ou corrigir doc) |
| G7-2 | MFA obrigatória para admin é falso | 03:232 | AUSENTE | `docs/LGPD.md:35`; `AuthContext.tsx:18` só `nextLevel === "aal2" && currentLevel !== "aal2"` | etapa 153 |
| G7-3 | DPO não preenchido | 03:248 | AUSENTE | `docs/LGPD.md:8` `[NOME DO DPO/CONTATO]` | etapa 154 |
| G8-2 | `npm install` reescreve o lock | 03:272 | AUSENTE | `ci.yml:34` `npm install --legacy-peer-deps` | `npm ci` (etapa 280) |
| G9-1 | Hooks sem importador | 03:282 | PARCIAL | `useFeatureFlag.ts` 0 importadores (ainda morto). `useCircuitBreakerAlerts.ts` **agora é usado** por `monitoring/CircuitBreakerAlertSettingsCard.tsx` (montado em `Monitoring.tsx`) — não apagar | remover só `useFeatureFlag.ts` |
| G10-1 | Repo público | 03:294 | AUSENTE | REST: `private:false, visibility:public` | tornar privado (dono) e corrigir docs |
| G11-1 | `mcp-query` roda SQL livre | 03:340 | AUSENTE | `mcp-query/index.ts:16` regex só DROP/TRUNCATE/ALTER SYSTEM/RESET ALL; `:38` `!== SECRET` (não constante); `:81` `rpc/exec_sql`; PR #245 aberta | etapas 026–030 (aguardam dono) |
| G12-4 | 3 funções sem verificação | 03:376 | PARCIAL | `instagram-worker/index.ts:60` e `health/index.ts:37` usam `isCronAuthorized`. `auth-rate-limit/index.ts` sem guarda (só `verify_jwt=true`, `config.toml:126-127`) | etapa 036 |
| G12-5 | Rate-limit de login não atômico | 03:382 | AUSENTE | `auth-rate-limit/index.ts:103,108` update/insert separados; PR #251 aberta | etapa 037 |
| G12-6 | Limite API pública aberto e por usuário | 03:388 | PARCIAL | fail-closed feito (`public-api/index.ts:172-176`, `:390,408` `rate_limit_unavailable`); contagem é por `_api_key_id`, não por organização; PR #253 aberta | etapa 039 |
| G13-1 | Database Guards aprovam sem banco | 03:397 | AUSENTE | os 5 scripts ainda `exit 0` sem `SUPABASE_DB_URL` (`check-function-grants.sh:18`, `check-audit-triggers.sh:18`, `check-security-definer.sh:18`, `check-queue-kind-coverage.sh:11`, `check-anon-grants-view.sh:20`); secrets do repo (MCP) = E2E_TEST_EMAIL, E2E_TEST_PASSWORD, VITE_SUPABASE_* — **sem** `SUPABASE_DB_URL`; PR #228 aberta | etapas 001/002 |
| G13-3 | Retrato do banco nunca gerado | 03:423 | AUSENTE | `git show origin/contexto:docs/contexto/00-INDEX.md:12` "ainda não existe — o produtor não rodou"; `git ls-tree origin/contexto docs/contexto/supabase` vazio | secret `SUPABASE_DB_URL` |
| G14-1 | Auditoria global entre clientes | 03:434 | PARCIAL | `audit_logs` corrigida por `20261126000000_audit_logs_escopo_organizacao.sql`; a mesma causa em exclusão de `automation_execution_logs` (etapa 019) está só na PR #247 aberta | merge de #247; varredura 020 (PR #285) |
| G14-2 | Caches Apollo/CNPJ `USING (true)` | 03:446 | AUSENTE | nenhuma migration nova toca `apollo_search_cache`/`cnpj_enrich_cache` além das originais `20260726202430`, `20260723163333` | etapas 021–023 |
| G14-3 | 11 políticas com guarda por nome | 03:452 | AUSENTE | sem migration de correção; estado real NÃO VERIFICÁVEL | etapas 024/025 |
| G15-1 | Gravação recusada mostrada como sucesso | 03:462 | PARCIAL | Places **corrigido**: `20261125170000_feature_flags_escrita_admin.sql` + `PlacesApiNewToggle.tsx:39-46` checa linhas afetadas. **Resta** "dispensar": `RetryPolicyAdvisoriesPanel.tsx:91` `.update({ dismissed_at })` direto; e `orgErrorHandler.ts:479-488` INSERT em `audit_logs` do navegador sem política de INSERT (`rg` por policy INSERT em audit_logs → 0) | etapas 134 e 135 |
| G16-2 | Webhooks nunca saem sozinhos | 03:496 | AUSENTE | nenhuma `cron.schedule` de `webhook-dispatcher` nas migrations; único chamador `useWebhooks.ts:127`; PR #264 aberta | etapa 056 |
| G16-4 | Status do Sistema fictício | 03:509 | PARCIAL | mocks removidos (064/065), mas `MonitoringView.tsx:317` "Visualização de mapa geográfico em desenvolvimento" | etapa 265 |
| G16-5 | 4 rotas sem entrada | 03:525 | PARCIAL | `/monitoring` e `/admin/companies` no menu (`nav-items.ts:69,74`), `/settings/cnpj` via `SettingsView.tsx:380`; `/status` sem entrada | etapa 068 |
| G17-1 | E-mail de campanha duplicado | 03:543 | AUSENTE (na main) | `campaign-dispatch/index.ts:416-422` envia e só depois insere `campaign_messages`; PR #283 aberta (progresso marca 061 `[x]` indevidamente) | merge de #283 |
| G17-2 | Enqueue Instagram duplica / params crus | 03:549 | AUSENTE | `instagram-enqueue/index.ts:110-117` select→insert separados; `:126` `params: { limit, ...params }` | etapas 168/169 |
| G17-3 | 3 filas fora do reaper | 03:554 | AUSENTE (na main) | sem migration que trate `webhook_deliveries sending`, `cnpj_enrich_queue processing`, `pushing_bitrix`; PR #282 aberta (058–060 marcadas `[x]` indevidamente) | merge de #282 |
| G17-4 | Tarefa Instagram repete para sempre | 03:563 | AUSENTE | `instagram-worker/index.ts:138-144` restaura `attempt - 1` em erro transitório; `hiker-client.ts:11` "cap 600s"; `dlq-alerts/index.ts:16` `type QueueKind = "scrape" \| "web"` | etapas 170–172 |
| G17-5 | Webhook repete em 4xx | 03:568 | AUSENTE | `webhook-dispatcher/index.ts:219-240` qualquer não-2xx → `retrying`; `nextRetry` `:28-31` 30s/2m/8m/30m vs `docs/webhooks.md:109` 1m/5m/15m/1h/6h; sem disjuntor | etapas 173–175, 267 |
| G17-6 | Rastreio inflável | 03:573 | AUSENTE | `tracking-signature.ts:34,46-54` assina só (destinatário,url), sem `exp`/nonce | etapa 163 |
| G18-1 | ≥25 chamadas externas sem timeout | 03:583 | AUSENTE | contagem `fetch(` com `signal`: campaign-dispatch 0/4, email-poll-replies 0/4, send-scheduled-reports 0/3, email-oauth-callback 0/4, `_shared/apify-gateway.ts` 0/3, ai-agent 0/1, web-scrape-extract 0/1, lusha-reveal 0/1, lusha-decision-makers 0/1, gmaps-places-search 0/1, mcp-query 0/2 | etapas 181–190 |
| G18-2 | Sem teto de gasto e sem log Lusha | 03:590 | AUSENTE | `rg lusha_credit_usage_log supabase/functions` → 0 escritores; nenhum rate-limit em ai-agent/web-scrape-extract/gmaps-places-search/instagram-enqueue/web-scrape-enqueue; `lusha-search/index.ts:295-296` `quota_check_failed` só loga e segue; PR #276 aberta | etapas 149–151, 231, 232 |
| G18-3 | Resposta de terceiro sem validação | 03:595 | AUSENTE | `apify-gateway.ts:289,325` `payload.data as ApifyRun` | etapa 176 |
| G18-4 | OAuth state decorativo | 03:600 | AUSENTE | `email-oauth-connect/index.ts:79` nonce não persistido; `email-oauth-callback/index.ts:28-33` só fatia o state | etapa 164 |
| G19-1 | Listas sem paginação | 03:609 | AUSENTE | `CompaniesView.tsx:82` `select("*")` sem `range`; `StakeholderFinderView.tsx:89`; `CompaniesMapView.tsx:31` ainda traz `raw_data`; `config.toml` sem `db_max_rows` | etapas 233–236, 268 |
| G19-2 | Índices faltando/duplicados | 03:616 | AUSENTE | 3 `CREATE INDEX … automation_execution_logs(organization_id, created_at` ainda; `idempotency_keys` sem índice (o `UNIQUE` de `20260513165326` está num `CREATE TABLE IF NOT EXISTS` que vira no-op pois a tabela já nasce em `20260513140150`) | etapas 238–242 |
| G20-1 | CNPJ só validado na tela | 03:625 | AUSENTE | `20260514211631_*.sql:17` constraint ainda comentada; nenhuma migration nova | etapas 116–119 |
| G20-2 | 24 colunas status texto livre | 03:631 | AUSENTE | sem CHECK novo em `campaigns.status`/`scrape_jobs.status` | etapa 109 |
| G20-3 | 15 tabelas sem FK de org | 03:636 | AUSENTE | sem migration de FK | etapa 132 |
| G20-4 | Políticas de leitura não filtram `deleted_at` | 03:641 | AUSENTE | `deleted_at IS NULL` em policy só em scheduled_reports, email_templates, status_page | etapas 129/130 |
| G20-5 | Sem auditoria em tabelas de permissão | 03:647 | PARCIAL | `20261125160000_auditoria_tabelas_criticas.sql:78-94` cria trigger em api_keys, role_permissions, stakeholders, scheduled_reports, deal_lost_reasons; **faltam** `user_roles`, `ip_allowlist`, `organizations` | etapa 133 (resto) |
| G21-1 | Menu sem filtro de papel | 03:656 | PARCIAL | `Sidebar.tsx:138` filtra `adminOnly`, mas só 2 itens têm a flag (`nav-items.ts:69,74`); `rls-discovery`, `org-violations`, `monitoring` (status) visíveis a todos; `AuditTrailPanel`/`VaultCookiesPanel`/`ChaosEngineeringPanel` montados em `Monitoring.tsx:674,715,744` sem portão; rota `/monitoring` só `ProtectedRoute` (`App.tsx:222-226`) | etapas 156–160 |
| G21-2 | Org real no bundle | 03:663 | AUSENTE | `AdminCompanies.tsx:28-29` `"6cd7921e-…": "Promo Brindes"` | etapa 161 |
| G22-1 | Sem monitoramento de erro | 03:672 | AUSENTE | `rg -i "sentry\|datadog\|logrocket\|bugsnag\|rollbar" src package.json index.html` → só comentário `orgErrorHandler.ts:581` | etapa 291 |
| G22-2 | CI não notifica / smoke diário | 03:677 | PARCIAL | novo `deploy-watchdog.yml` abre issue para deploy preso (`:24-32`); `production-smoke.yml:12` ainda `cron "0 9 * * *"` desacoplado; nenhuma notificação de falha de CI | etapas 286/287 |
| G22-3 | Sem rollback documentado | 03:682 | PARCIAL | `docs/runbooks/migrations.md:188` "Preciso reverter"; `docs/agentes/lovable-deploy.md`/`github-ci.md` sem rollback do front | etapa 275 |
| G22-4 | Saúde Lusha devolve 200 em erro | 03:687 | AUSENTE | `lusha-cookie-health/index.ts:158-167` catch → Response sem `status` (200) | etapa 191 |
| G22-5 | 3 modelos de auth de cron | 03:692 | PARCIAL | `audit-logs-prune` e `api-latency-alerts` não existem mais; `instagram-worker-health/index.ts:35` `return token === SERVICE_ROLE` | etapa 146 (resto) |
| G22-6 | Detalhe interno ao cliente | 03:698 | AUSENTE | `public-api/index.ts:464,473,484,496,517` `respond({ error: error.message })`; 120 ocorrências de `*.message` em functions | etapa 180 |
| G22-7 | 3 formatos de erro | 03:703 | AUSENTE | `track-click/index.ts:28,32,43,46` texto puro | etapa 179 |
| G23-3 | commitlint duplicado/quebrado | 03:724 | AUSENTE | `commitlint.config.cjs` + `.js`; `.husky/` só `pre-commit` | etapa 282 |
| G23-4 | `supabase-js@2/cors` flutuante | 03:729 | AUSENTE | `rg -l "supabase-js@2/cors" supabase/functions` → 17 arquivos | etapa 178 |
| G23-6 | `staging` sem proteção | 03:741 | AUSENTE | MCP: environment `staging` `protection_rules: []`, `deployment_branch_policy: null`, secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`; PR #254 aberta | etapa 041 |
| G23-7 | 3 locks | 03:746 | AUSENTE | `package-lock.json`, `bun.lock`, `bun.lockb` coexistem; `.husky/pre-commit:1` `node …lint-staged` | etapa 281 |
| G24-1 | Docs de agente erradas | 03:758 | AUSENTE | `AGENTS.md` ainda: "privado" (falso), "não há branch protection", "`ci.yml` em base64", `pesfx…` cravado em `config.toml:1`/`useWebScrape.ts:45`/`e2e/helpers/supabase.ts:18` (hoje `rg pesfxhlbsjfmlysdkzhr src e2e supabase/config.toml` → 0), "Vite 5" (`package.json:164` `^8.3.8`), "pre-commit usa bun"; `ESTADO_ATUAL.md:42` "eslint 0 errors". Única que virou verdade: `mcp/index.ts:220` agora `pttzwlbidamibjssqiqb` | etapas 273/274/289 |
| G25-1 | Código morto | 03:782 | PARCIAL | `WorkflowEditor.tsx` **hoje tem 297 linhas e é usado** (`WorkflowsView.tsx:20,229`) — o doc está defasado, não remover. Mortos: `LuxImage.tsx`, `NavLink.tsx` (0 importadores); 18 `ui/*.tsx` sem importador por caminho (accordion, aspect-ratio, calendar, carousel, chart, collapsible, context-menu, drawer, form, hover-card, menubar, navigation-menu, pagination, radio-group, resizable, sidebar, toggle-group, toggle); imports mortos `Index.tsx:11` `TopProgressBar`, `Sidebar.tsx:4` `supabase`. `loadingHealth` já saiu | etapas 294–296 |
| G26-1 | Botões só-ícone sem rótulo | 03:791 | PARCIAL | LoginCard corrigido (mojibake 0); `AutomationsList.tsx:196` tem `aria-label`; `NotificationsPanel.tsx:191` (clearAll), `WorkspaceSwitcher.tsx`, `integrations/ApiKeysPanel.tsx`, `CompanyDetailModal.tsx`, `companies/CompanyTableRow.tsx` com 0 `aria-label`; `Index.tsx:207` `<main … aria-live="polite">` | etapas 254–257 |
| G27-1 | Painéis sem estado de erro | 03:801 | PARCIAL | ~20 painéis agora tratam erro (217–229; teste `PaineisErroCarregamento.test.tsx`); resta `MobileBottomNav.tsx:34` `const { data: unreadCount } = useQuery(...)` sem erro | ajustar MobileBottomNav |
| G28-1 | ICP desligado do score | 03:817 | AUSENTE | `_shared/domain/ipc/scoring.ts:16-17,31-35` continua lendo `criteria.sectors/locations`; `workflow-engine/index.ts:734` idem; pesos não lidos | etapas 093–098, 112, 115 |
| G28-2 | 4 definições de "qualificado" | 03:856 | AUSENTE | `useWeeklyPerformance.ts:52` `>=60`, `MarkerClusterLayer.tsx:60` `>=60`, `CompanyAutomationTable.tsx:69` `>=75` | etapas 099/261 |
| G29-1 | `closed_at` nunca gravado | 03:865 | AUSENTE | nenhum `closed_at =`/`NEW.closed_at` em src/functions/migrations | etapas 100–105 |
| G29-2 | Funil sem regra de transição | 03:879 | AUSENTE | `DealsView.tsx` sem checagem de `stage.type`/`lost_reason` no drag | etapas 106–108 |
| G29-3 | Org errada (criação/enfileiramento) | 03:884 | PARCIAL | `useDeals` via `db` (110/111 feitos). Edges ainda resolvem a 1ª org: `web-scrape-enqueue/index.ts:76-84` (`default_org_for_current_user` + `order created_at asc limit 1`), `instagram-enqueue/index.ts:93` | etapas 112–115 |
| G29-4 | Moedas somadas | 03:890 | PARCIAL | front corrigido (`src/lib/money.ts`, testes `DealsView.currency.test.tsx`, `LostReasonsDialog.currency.test.tsx`); `SUM(d.value)` de metas/ranking e falta de CHECK na moeda continuam | etapa 121 + SQL |
| G31-4 | Painel conta excluídos | 03:928 | PARCIAL | 7 leituras do front corrigidas (123–127); `get_dashboard_stats` (última definição `20260522142002_*.sql:17,28-41`) sem `deleted_at` | etapa 122 |
| G31-5 | Contatos de empresa excluída | 03:933 | AUSENTE | `stakeholders` sem `deleted_at` | etapa 131 |
| G32-1 | Matriz de permissões só visual | 03:942 | AUSENTE | `role_permissions` não é lida por nenhuma policy/edge (`rg` só cria/trigger) | etapa 138 |
| G32-2 | SDR exclui via soft delete | 03:947 | AUSENTE | nenhuma policy de UPDATE menciona `deleted_at` | etapa 129 |
| G32-3 | API pública filtra por usuário | 03:952 | AUSENTE | `public-api/index.ts:453,470,493,512` `.eq("user_id", user_id)` | etapa 128 |
| G33-1 | "Hoje" em UTC | 03:967 | AUSENTE | `20260522142002_*.sql:17` `v_today … := CURRENT_DATE` | etapa 141 |
| G33-2 | "Vencido há 0 dias" | 03:972 | AUSENTE | `20261122250000_dsar_lgpd.sql:417,518` `GREATEST(…,0)`; `DsarPanel.tsx:156` `Math.abs` | etapa 142 |
| G34-1 | Link de pesquisa eterno | 03:1002 | AUSENTE | `20261122190000_satisfaction_surveys.sql` sem `expires`/limite | etapa 162 |
| G34-2 | Env do site não validada | 03:1008 | AUSENTE | `client.ts:5-11` cria cliente sem checar | etapa 260 |
| G34-3 | PRs abertas paralelas | 03:1014 | PARCIAL | #148–#158 não estão mais abertas; hoje há **12** abertas (lista no topo) | etapa 298 |

### A.2 IMPLEMENTADO (prova curta)

| Achado | Evidência |
|---|---|
| G1-1 | `withOrg.ts:386-391` `if (!orgId) raise(new MissingOrgContextError(tableName, "select"))`; teste `withOrg.readGuard.test.ts` |
| G1-5 | `useRolePermissions.ts:43`, `useOrganizations.ts:62` `staleTime: 15_000` |
| G2-1 | `e2e/helpers/supabase.ts` `isReadBlocked` só aceita 401/403/códigos de permissão e lança nos demais |
| G2-3 | `e2e/navigation.spec.ts:15,23-24` `getByRole("tab"/"button")`; `Monitoring.tsx:251` título sem mojibake (não executado) |
| G3-1 | `rg -l 'Ã§\|Ã£\|Ãµ\|Ã©…' src supabase/functions e2e scripts` → 0 arquivos | <!-- encoding-allow-mojibake: a linha CITA a sequencia corrompida que o achado G3-1 procurava -->
| G4-1 | chaves com `isDemoMode` (`CompaniesView.tsx:78`, `WorkflowsView.tsx:84`, `StakeholderFinderView.tsx:85`); `DemoContext.tsx:15,21` `queryClient.clear()` |
| G5-2 / G5-3 | `CompaniesView.tsx:225-226` invalida `dashboard-stats`; teste `CompaniesViewDelete.test.tsx:114,149`; `useDealsSeed.test.ts:99,112` |
| G7-4 | doc defasado: retenção virou 5 anos — `20261125150000_auditoria_retencao_5_anos.sql` (`prune_audit_logs(1827)`, job `daily-log-retention`), `docs/LGPD.md:39` atualizado. Execução em produção NÃO VERIFICÁVEL |
| G8-1 | `mcp/index.ts:6,9,10` `mcp-js@3.6.0`, `zod@^4.6.7` = `package.json:75,133` |
| G10-2 | `supabase/functions/migrate-helper/` inexistente; `config.toml` sem entrada (remoção em produção NÃO VERIFICÁVEL) |
| G12-1 / G12-2 / G12-3 | `campaign-dispatch/index.ts:180` `forbidden_organization`; `webhook-dispatcher/index.ts:122`; `gmaps-proxy/index.ts:395` `.eq("organization_id", userOrgId)` em `org_proxies` |
| G13-2 | `ci.yml:92` `scripts/check-hardcoded-secrets.sh` (regras jwt, postgres_url, sb_secret, github_token… `:22-29`) |
| G16-1 | `_shared/scrape-results-save.ts:159`, usado em `scrape-queue-worker/index.ts:128` e `gmaps-proxy/index.ts:530,708`; testes `contingencia-grava.test.ts`, `sync-sem-consulta-dupla.test.ts` |
| G16-3 | `gmaps-proxy/index.ts:285-303` só atualiza job com `external_id` já vinculado à org; teste `nao-importa-jobs-alheios.test.ts` |
| G16-6 | `AutomationsList.tsx` com handlers; `CompanyTableRow.test.tsx:99`; `botoes-com-manipulador.test.ts` |
| G23-1 | doc defasado: `ALLOWED_ORIGINS[0] = "https://promo-lux-v2.vercel.app"` (`oracle-cookies-preflight/index.ts:10-11`, `oracle-search-decisors/index.ts:44-45`); 0 ocorrências de `lux-ai-company-finder` em functions |
| G23-2 | `mcp/index.ts:220` `var projectRef = "pttzwlbidamibjssqiqb"`; teste `src/lib/mcp/__tests__/emissor-projeto.test.ts` |
| G23-5 | MCP `list_actions_secrets` → `VITE_ADMIN_LIST_TOKEN` não existe mais |
| G24-2 | `inventario/estado/edges.json` gerado 2026-11-24, `total: 65`, contém `mcp-query` e `send-scheduled-reports` |
| G27-2 | `WorkflowsView.tsx` `onError` em toggle/delete; `MutationsErroAviso.test.tsx`; `DeliverabilityCheckDialog.tsx:125-129` exibe `isError` |
| G30-1 / G30-2 | `withOrg.ts` classifica `scheduled_reports`; testes `withOrg.registry.test.ts`, `orgFixtureSync.test.ts` (fixture gerada por `scripts/ci/gerar-org-scoped-fixture.mjs`) |
| G31-1 / G31-2 / G31-3 | 8 tabelas soft delete (`trashLabelColumns.test.ts:42`), `deals → title` (`:65`); `public-api` soft delete `index.ts:456,471,494,506-514` + `20261126130000_api_publica_sem_exclusao_fisica.sql` |
| G32-4 | `20261126200000_dlq_replay_exige_admin.sql` |

---

## B. 04-PLANO — etapas 148 a 300 (linhas 2351–4677)

### B.1 AUSENTE / PARCIAL / NÃO VERIFICÁVEL

| # | Etapa | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| 148 | Versionar crons que só existem no banco | 04:2351 | NÃO VERIFICÁVEL | premissa do plano provavelmente errada: o regex da auditoria só pegava `cron.schedule('` na mesma linha (18). Busca multilinha encontra ~46 nomes distintos; `20261121190000_version_crons_with_vault_key.sql:1` "Versiona os 18 crons HTTP… que viviam apenas no dashboard"; `ESTADO_ATUAL.md:38` diz 30 ativos | comparar com `cron.job` em produção |
| 149 | Gravar `lusha_credit_usage_log` | 04:2366 | AUSENTE | 0 escritores em `supabase/functions`; PR #276 aberta | merge de #276 |
| 150 | Painel de consumo por org | 04:2381 | AUSENTE | nenhum componente lê a tabela | idem #276 |
| 151 | Teto de gasto por org | 04:2396 | AUSENTE | nenhuma tabela/verificação de teto | migration + `_shared` |
| 152 | Direito de eliminação (LGPD) | 04:2411 | AUSENTE | `docs/LGPD.md:29` inalterado | decisão do dono |
| 153 | MFA obrigatória admin | 04:2426 | AUSENTE | `AuthContext.tsx:18` | decisão + tela |
| 154 | DPO no doc | 04:2441 | AUSENTE | `LGPD.md:8` | nome real |
| 155 | Conferir LGPD inteiro | 04:2456 | PARCIAL | só §6 (retenção) revisado; §5 "RLS garante que uma organização nunca acesse dados de outra" (`LGPD.md:34`) continua | tabela de classificação |
| 156 | Portão no AuditTrailPanel | 04:2471 | AUSENTE | `Monitoring.tsx:674` sem `PermissionGate`/`isAdmin` | gate |
| 157 | Portão no VaultCookiesPanel | 04:2486 | AUSENTE | `Monitoring.tsx:715` | gate |
| 158 | Portão no ChaosEngineeringPanel | 04:2501 | AUSENTE | `Monitoring.tsx:744` | gate + validar backend |
| 159 | Portão no RLSDiscoveryView | 04:2516 | AUSENTE | `RLSDiscoveryView.tsx` sem `isAdmin/useCan`; item `nav-items.ts:72` sem `adminOnly` | gate |
| 160 | Menu filtrado por papel | 04:2531 | PARCIAL | `Sidebar.tsx:138` filtra `adminOnly` (2 itens); `MobileBottomNav`/`CommandPalette` sem filtro; sem papel mínimo por item | lista por papel (dono) |
| 161 | Tirar `ORG_LABELS` do bundle | 04:2546 | AUSENTE | `AdminCompanies.tsx:28-42` | ler nome do banco |
| 162 | Prazo no token de pesquisa | 04:2561 | AUSENTE | ver G34-1 | migration |
| 163 | Prazo/uso único no rastreio | 04:2576 | AUSENTE | ver G17-6 | — |
| 164 | Guardar nonce OAuth | 04:2591 | AUSENTE | ver G18-4 | — |
| 165 | Idempotência na API pública | 04:2606 | AUSENTE | `rg -i idempotency public-api/index.ts` → 0 | — |
| 166 | Idempotência no `qa-ingest-run` | 04:2621 | AUSENTE | `rg -i "idempot\|on conflict\|upsert" qa-ingest-run/index.ts` → 0 | — |
| 167 | Justificar `verify_jwt=false` | 04:2636 | PARCIAL | `qa-ingest-run` comentado (`config.toml:9-12`); `admin-list-companies` (`:14-15`) sem comentário | 1 comentário |
| 168–169 | Esquema e atomicidade no enqueue Instagram | 04:2651/2666 | AUSENTE | `instagram-enqueue/index.ts:60,110-126` | — |
| 170–172 | Teto, espera e DLQ do Instagram | 04:2681–2711 | AUSENTE | ver G17-4 | — |
| 173–175 | Webhook: classificação, disjuntor, backoff | 04:2726–2756 | AUSENTE | ver G17-5 | — |
| 176 | Validar resposta de provedor | 04:2771 | AUSENTE | ver G18-3 | — |
| 178 | Fixar `supabase-js@2/cors` | 04:2801 | AUSENTE | 17 arquivos | — |
| 179 | Padronizar formato de erro | 04:2816 | AUSENTE | ver G22-7 (sem módulo `_shared` de erro) | — |
| 180 | Não devolver erro interno | 04:2831 | AUSENTE | ver G22-6 | — |
| 181–190 | Timeouts (10 etapas) | 04:2852–2987 | AUSENTE (10) | contagem `fetch` com `signal` = 0 em todos os arquivos citados (ver G18-1) | — |
| 191 | Saúde Lusha com código de erro | 04:3002 | AUSENTE | `lusha-cookie-health/index.ts:158-167` | `status: 500/503` |
| 192 | Varrer erro-como-sucesso | 04:3017 | AUSENTE | sem registro da varredura | — |
| 194 | Um só ICP ativo | 04:3047 | AUSENTE | `useICPConfig.ts:92` | — |
| 209 | Fila de raspagem pelo wrapper | 04:3272 | PARCIAL (DIVERGENTE registrado) | `useScrapeQueue.ts:40,57` chaves com org; leitura crua porque `scrape_queue`/`scrape_dead_letter` estão em `ORG_UNSCOPED_TABLES` | decisão do dono |
| 231 | Lusha fail-closed | 04:3602 | AUSENTE | `lusha-search/index.ts:295-296` | recusar em `quotaErr` |
| 232 | Rate-limit nas 5 funções pagas | 04:3617 | AUSENTE | 0 ocorrências de rate-limit nas 5 | — |
| 233–236 | Paginação/`db_max_rows`/`raw_data` | 04:3636–3681 | AUSENTE (4) | ver G19-1 | — |
| 237 | Varrer `select("*")` | 04:3696 | AUSENTE | 38 arquivos em `src/` com `select("*")` | — |
| 238–242 | Índices (dup, idempotency, org-led) | 04:3711–3771 | AUSENTE (5) | ver G19-2 | migrations |
| 243–245 | Medir/corrigir consultas lentas | 04:3786–3816 | NÃO VERIFICÁVEL (3) | depende de `pg_stat_statements` em produção | — |
| 246 | Índice de texto em companies | 04:3831 | AUSENTE | `rg -i "trgm\|to_tsvector" migrations` em companies → 0 | — |
| 247 / 248 | Volume do painel / consultas em cascata | 04:3846/3861 | NÃO VERIFICÁVEL (2) | exige medição no navegador | — |
| 249 | Medir o bundle | 04:3876 | AUSENTE | nenhum registro de medição | — |
| 250 | Tamanho das tabelas | 04:3891 | NÃO VERIFICÁVEL | só produção | — |
| 253 | Guarda automática contra mojibake | 04:3940 | PARCIAL | comentários corrigidos (0 ocorrências); nenhum script/teste/CI que barre | script no CI |
| 254 | Rótulos na lista de automações | 04:3955 | PARCIAL | `AutomationsList.tsx:196` só no pausar/retomar | recarregar |
| 255–257 | clearAll, demais ícones, aria-live | 04:3970–4000 | AUSENTE (3) | ver G26-1 | — |
| 258 | Aviso "organização carregando" | 04:4015 | AUSENTE | nenhum texto/estado global | — |
| 259 | Esconder admin até saber o papel | 04:4030 | AUSENTE | `usePermissions.ts:36` | — |
| 260 | Validar env na inicialização | 04:4045 | AUSENTE | `client.ts:5-11` | — |
| 261 | Classificação por nota única | 04:4060 | AUSENTE | limiares 60/75 espalhados (ver G28-2) | — |
| 262 | Loading em ações pagas | 04:4075 | NÃO VERIFICÁVEL (não varrido) | 9 `disabled={…isPending/loading}` em Gmaps/CompanyDetail/Lusha; varredura completa não feita | varredura |
| 263 | Confirmar exclusão em lote | 04:4090 | AUSENTE | `CompaniesView.tsx:288` botão chama `handleBulkDelete` direto (AlertDialog `:397` só para exclusão individual) | diálogo com contagem |
| 264 | Padronizar mensagens | 04:4105 | AUSENTE | sem padrão central | — |
| 265 / 266 | "em desenvolvimento" e varredura | 04:4120/4135 | AUSENTE (2) | `MonitoringView.tsx:317` | — |
| 267 | UI de webhook desativado | 04:4150 | AUSENTE | depende de 173 | — |
| 268 | Contagem total nas listas | 04:4165 | AUSENTE | sem `count: "exact"` em Companies/Stakeholders | — |
| 269 | Progresso de raspagem | 04:4180 | PARCIAL | `GmapsScraperView.tsx:327` barra animada indeterminada, sem % | progresso real |
| 270 | Motivo de falha de enriquecimento | 04:4195 | AUSENTE | — | — |
| 271 | Revisão mobile | 04:4210 | NÃO VERIFICÁVEL | revisão manual | — |
| 272 | E2E mobile | 04:4225 | AUSENTE | só `navigation.spec.ts:332,338` | — |
| 273 / 274 | Atualizar ESTADO_ATUAL / AGENTS | 04:4240/4255 | AUSENTE (2) | ver G24-1 | — |
| 275 | Rollback documentado | 04:4270 | PARCIAL | só migrations (`runbooks/migrations.md:188`) | front/Vercel |
| 276 / 277 | Zerar lint | 04:4285/4300 | AUSENTE (2) | baseline 26 issues (`eslint-baseline.json`) | — |
| 279 | Checar drift do pacote MCP | 04:4334 | AUSENTE | nenhum workflow compara `mcp/index.ts` com o gerador | — |
| 280–282 | `npm ci`, gerenciador único, commitlint | 04:4349–4379 | AUSENTE (3) | `ci.yml:34`; 3 locks; 2 configs commitlint | — |
| 283 | Cobrar cobertura no CI | 04:4394 | AUSENTE | `ci.yml:45` `npm run test` sem coverage | — |
| 284 | Playwright em workflow | 04:4409 | AUSENTE | `rg -l playwright .github/workflows` → 0 | — |
| 285 | Suíte de garantias no CI | 04:4424 | AUSENTE | `rls-guarantees` não citada em workflow | — |
| 286 | CI avisar falha | 04:4439 | PARCIAL | só `deploy-watchdog.yml` (deploy preso) | notificação geral |
| 287 | Smoke ligado ao deploy | 04:4454 | AUSENTE | `production-smoke.yml:12` cron diário | `workflow_run` |
| 288 | dependency-review travar | 04:4469 | AUSENTE | `dependency-review.yml:36` `continue-on-error: true` | — |
| 289 | Integridade de instruções num portão | 04:4484 | AUSENTE | `check-claude-md-integrity.mjs` não citado em workflow/husky/package.json | — |
| 290 | PDF de auditoria sem `\|\| echo` | 04:4499 | AUSENTE | `package.json:15` | — |
| 291 | Monitoramento de erro | 04:4514 | AUSENTE | ver G22-1 | — |
| 292 | Alerta de cron falho | 04:4529 | AUSENTE | nada consulta `cron.job_run_details` para alertar (só retenção/archive) | — |
| 293 | Remover hooks mortos | 04:4544 | PARCIAL | só `useFeatureFlag.ts` ainda morto; **não** remover `useCircuitBreakerAlerts.ts` (usado) | — |
| 294 | Remover 4 componentes | 04:4559 | PARCIAL | `LuxImage`, `NavLink` mortos; **não** remover `WorkflowEditor.tsx` (usado, 297 linhas) | — |
| 295 | Remover 12 `ui/` | 04:4574 | AUSENTE | 18 sem importador por caminho | — |
| 296 | Imports mortos | 04:4589 | PARCIAL | `loadingHealth` saiu; `TopProgressBar` (`Index.tsx:11`) e `supabase` (`Sidebar.tsx:4`) seguem | — |
| 298 | Fechar PRs abertas | 04:4619 | PARCIAL | antigas fechadas; 12 novas abertas | — |
| 299 | Rodar guardas de banco | 04:4634 | AUSENTE | depende de 001/002 (sem secret) | — |
| 300 | Lint que obrigue `withOrg` | 04:4649 | AUSENTE | `eslint.config.js` sem `no-restricted-syntax`/regra; 27 usos crus | — |

### B.2 IMPLEMENTADO (etapas 148–300)

| Etapas | Evidência curta |
|---|---|
| 177 | origem padrão `promo-lux-v2.vercel.app` (doc/progresso defasados) |
| 193, 195–208 | `useWeeklyPerformance.ts:29-35`; `useDealsSeed.test.ts`; `useOnboardingState.test.tsx`; `useEmailTemplates`/`useApiKeys`/`useTaskReminders` via `db` (205: `CompaniesView.tsx:225-226`) |
| 210–230 | `useRolePermissions.ts:43` staleTime, rollback otimista (`useRolePermissions.test.tsx:102`); painéis com `PainelComEstado` (`PainelComEstado.test.tsx`, `PaineisErroCarregamento.test.tsx`); `MutationsErroAviso.test.tsx` |
| 251, 252 | mojibake 0 em `src/` (inclui `LoginCard.tsx`) |
| 278 | `mcp/index.ts` em mcp-js 3.6.0/zod 4 (progresso ainda `[ ]`) |
| 297 | `edges.json` 2026-11-24, 65 funções (progresso ainda `[ ]`) |

---

## C. 05-PROGRESSO — pendentes `[ ]` de 001–147 conferidos no código

| Etapas | Status hoje | Evidência |
|---|---|---|
| 001, 002 | AUSENTE | guardas `exit 0`; sem `SUPABASE_DB_URL` (PR #228 aberta) |
| 019, 020, 023 | AUSENTE na main | PRs #247 e #285 abertas |
| 021, 022, 024, 025 | AUSENTE | ver G14-2/G14-3 |
| 026–030 | AUSENTE | ver G11-1 (PR #245) |
| 036, 037, 039 | AUSENTE / PARCIAL | ver G12-4/5/6 (PRs #251, #253) |
| 040 | IMPLEMENTADO (não marcado) | `VITE_ADMIN_LIST_TOKEN` não existe mais nos secrets |
| 041, 042, 043 | AUSENTE / NV | `staging` sem regras (MCP); `Production` tem 2 regras (branch_policy + reviewer); fixação por SHA na PR #254 aberta |
| 055, 057 | NÃO VERIFICÁVEL | levantamentos de produção; tabela "Levantamentos entregues" vazia |
| 056 | AUSENTE | PR #264 aberta |
| **058–062** | **AUSENTE na main — `[x]` falso** | PRs #282/#283 abertas; `campaign-dispatch/index.ts:416-422` |
| 068 | AUSENTE | `/status` sem link |
| 092 | AUSENTE | `App.tsx:145` |
| 093–099 | AUSENTE | ver G28-1/G28-2 |
| 100–109 | AUSENTE | ver G29-1/G29-2/G20-2 |
| 112–115 | AUSENTE | ver G29-3 (edges) |
| 116–119, 121, 122 | AUSENTE | ver G20-1, G29-4, G31-4 |
| 128–133 | AUSENTE / PARCIAL | 133 parcial (`20261125160000_auditoria_tabelas_criticas.sql`) |
| 134, 135 | AUSENTE | ver G15-1 |
| **136** | **IMPLEMENTADO (não marcado)** | `20261125170000_feature_flags_escrita_admin.sql`; `PlacesApiNewToggle.test.tsx:50,68` |
| 138, 141, 142 | AUSENTE | ver G32-1, G33-1, G33-2 |
| 143, 144 | IMPLEMENTADO (provável, não marcado) | 009 classificou `scheduled_reports`; cron `send-scheduled-reports-hourly` em `20261121230000_*.sql` |
| **145** | **IMPLEMENTADO de outra forma (não marcado)** | retenção de 5 anos via `daily-log-retention` (`20261125150000`), não 90 dias como a etapa pedia |
| 146 | PARCIAL | só `instagram-worker-health/index.ts:35` resta |
| 147 | NÃO VERIFICÁVEL | exige `cron.job` |

"Achados novos" do progresso continuam abertos: `/monitoring` sem portão de admin (`App.tsx:222-226`); ~~`create_default_deal_stages` sem org (migration)~~ **FECHADO**: a função passou a ser da organização (guarda por `organization_id` + `pg_advisory_xact_lock`) no `20261212100000_etapas_do_funil_sem_duplicata.sql`, que também consolidou as 12 etapas duplicadas medidas em produção e criou o índice único `deal_stages_org_nome_uk`; `useOnboardingState.markCompleted` sem `error`; `types.ts` sem `deleted_at` em 4 tabelas — não conferi a correção de cada um além do primeiro.

---

## D. 02-CENARIOS — existe teste automatizado cobrindo?

Observação: o CI roda só `vitest` (`ci.yml:45`; projetos `app` = `src/**` e `edge` = `supabase/functions/**/__tests__/**`, `vitest.config.ts:41-54`). **Nenhum Playwright roda em workflow** (etapa 284); `supabase/functions/rls-tests/index.test.ts` é `Deno.test` e fica fora do vitest. Logo, todo "SIM" de `e2e/` abaixo só vale localmente.

### D.1 NÃO coberto (87)

| Cenários | Achado | Observação |
|---|---|---|
| J1-08, J1-11, J1-12, J1-15, J1-17, J1-18, J1-20 | G4-2, G7-2, G1-4, G12-4/5 | `auth.spec.ts:79` testa que a demo **entra** (o defeito); nenhum teste de `aal2`, `next=//`, convite expirado ou `auth-rate-limit` |
| J2-01, J2-03, J2-05, J2-06, J2-08, J2-09, J2-10, J2-11, J2-13, J2-20 | G29-3, G17-3, G17-4, G19-1, G20-1, G32-2 | sem teste de enqueue, reaper, paginação, CNPJ no backend, papel viewer |
| J3-01, J3-02, J3-03, J3-04, J3-06, J3-07, J3-08, J3-09, J3-10, J3-11 | G20-1, G18-1, G17-3, G18-2, G22-4, G14-2, G17-2, G18-3 | `rls-guarantees.spec.ts:95` isolamento A/B é `describe.skip` sem `E2E_USER_A/B`; nenhum teste de cache Apollo/CNPJ |
| J4-01 a J4-08 | G28-1, G28-2, G5-1 | `scoring.test.ts` só usa o formato objeto |
| J5-01 a J5-10, J5-12, J5-15 | G29-1/2/3, G31-4 | nenhum teste de `closed_at`, transição, ranking/metas/previsão, lock otimista, contadores |
| J6-02 a J6-08 | G29-2, G17-1, G12-1, G18-1, G17-6 | sem teste de `campaign-dispatch` (duplicidade, org, timeout), nem de repetição de rastreio |
| J7-01, J7-02, J7-03, J7-06, J7-07, J7-08, J7-10, J7-11, J7-12, J7-14 | G32-1, G1-5, G14-1, G20-5, G16-2, G17-5, G12-2, G12-3 | `useRolePermissions.test.tsx` testa rollback otimista, não `staleTime`; sem teste do dispatcher |
| J8-02 a J8-09 | G7-1, G33-2, G7-3, G7-4, G31-5, G31-3 | 0 testes de DSAR (`rg "useDsar\|DsarPanel\|days_remaining"` em testes → 0) e 0 de `public-api` |
| J9-02, J9-04, J9-07, J9-08, J9-09, J9-10, J9-11, J9-12 | G16-5, G6-2, G21-1, G17-4, G22-1/2, G12-4, G15-1 | `rg dismissed_at` em testes → 0 |
| J10-01, J10-03 a J10-08 | G32-3, G31-3, G22-6, G20-1, G11-1 | `rg "mcp-query\|exec_sql"` em testes → 0 |

### D.2 PARCIAL (16)

| Cenário | Teste | Lacuna |
|---|---|---|
| J1-16 | `e2e/invite-accept.spec.ts:27,36,45` | só redireciona/preserva token; não aceita de ponta a ponta |
| J1-19 | `src/hooks/__tests__/useRateLimit.test.ts` | só o limite do cliente; rajada paralela no backend não |
| J2-07 | `_shared/__tests__/cron-auth.test.ts` | genérico de `isCronAuthorized`, não chama o worker |
| J4-09 | `_shared/domain/ipc/__tests__/scoring.test.ts` | formato errado (objeto), não o da tela |
| J6-01 | `CampaignsView.test.tsx` | não confirma criação ponta a ponta |
| J6-10 | `_shared/__tests__/tracking-links.test.ts`, `tracking-signature.test.ts` | redirecionamento aberto não confirmado caso a caso |
| J6-12 | `PaineisErroCarregamento.test.tsx` | não confirmei se cobre `CampaignTrackingDrawer` |
| J7-04 | `layout/__tests__/Sidebar.test.tsx:57` | testa que renderiza **todos** os itens; nada de filtro por papel |
| J7-05 | `useDlqReplay.test.ts:64-70` | só o `forbidden_org` no front; o admin da RPC (`20261126200000`) sem teste |
| J7-09 | `withOrg.bulkDelete.test.ts`, `useEmailSuppressions.test.ts` | soft delete no wrapper, não a chave de API em si |
| J7-13 | `withOrg.registry.test.ts`, `orgFixtureSync.test.ts` | só classificação; a aba não é exercitada |
| J7-15 | `lib/__tests__/exportCSV.test.ts` | genérico, sem o cabeçalho do monitoramento |
| J8-01 | `trashLabelColumns.test.ts:42` | mapa de rótulos, não a restauração |
| J8-10 | `lib/__tests__/orgErrorHandler.audit.test.ts` | mock do cliente; não pega a falta de policy de INSERT |
| J10-02 | `_shared/__tests__/api-rate-limit.test.ts:12-43` | fail-closed sim; por organização não |
| J10-10 | `scripts/check-hardcoded-secrets.sh` + guard do deploy (etapa 004) | guarda estática, não um teste |

### D.3 SIM (35)

J1-01/J1-02 `protected-navigation.spec.ts:18-19` · J1-03 `:26` · J1-04 `auth.spec.ts:8` · J1-05 `navigation.spec.ts:19` · J1-06 `:34` · J1-07 `auth.spec.ts:43` · J1-09 `protected-navigation.spec.ts:57` · J1-10 `orgCacheKeys.test.ts`, `DemoContext.test.tsx` · J1-13 `AuthContext.test.tsx:31` · J1-14 `withOrg.readGuard.test.ts`, `orgGateQueries.test.ts` · J2-02 `gmaps-proxy/__tests__/contingencia-grava.test.ts` · J2-04 `nao-importa-jobs-alheios.test.ts` · J2-12 `CompanyTableRow.test.tsx:99` · J2-14 `navigation.spec.ts:170` · J2-15 `demoViews.test.ts`, `DemoNotice.test.tsx` · J2-16 `navigation.spec.ts:225` · J2-17/18/19 `CompaniesViewDelete.test.tsx:114,135,149` · J2-21 `withOrg.readGuard.test.ts` · J3-05 `PlacesApiNewToggle.test.tsx:50,68` · J5-11 `DealsView.currency.test.tsx`, `money.test.ts` · J5-13 `trashLabelColumns.test.ts:65` · J5-14 `useDealsSeed.test.ts:99,112` · J6-09 `tracking-signature.test.ts` · J6-11 `supressaoAtivaNoEnvio.test.ts` · J9-01 `MonitoringView.test.tsx:108-149` · J9-03 `monitoring-navigation.spec.ts:19` · J9-05/J9-06 `PaineisErroCarregamento.test.tsx` · J9-13 `MutationsErroAviso.test.tsx`, `WorkflowsView.test.tsx` · J9-14/J9-15 `AutomationsList.test.tsx`, `botoes-com-manipulador.test.ts` · J10-09 `src/lib/mcp/__tests__/emissor-projeto.test.ts`.
