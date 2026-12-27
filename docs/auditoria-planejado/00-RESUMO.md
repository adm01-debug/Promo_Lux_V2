# Auditoria — planejado nos docs × implementado no código

> ⚠️ **Documento histórico (auditoria de 2026-11-28).** O estado atual está em
> [`12-auditoria-exaustiva-2026-12-14.md`](12-auditoria-exaustiva-2026-12-14.md) e no
> [`../ESTADO_ATUAL.md`](../ESTADO_ATUAL.md). Itens abaixo podem já estar resolvidos — confira no doc 12
> antes de agir.

> **Reverificada em 2026-12-05:** 17 dos 76 itens abaixo foram resolvidos; 59 seguem abertos e há 30 novos (89 no total). Estado atual em [`08-reverificacao-2026-12-05.md`](08-reverificacao-2026-12-05.md).

> **Data:** 2026-11-28 · **Base auditada:** `main` `e6143c2` (a `main` avançou para `0312acb` durante a auditoria, só com docs — PR #285 — sem efeito no código).
> **Escopo:** os 77 arquivos de `docs/` + `README.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `AGENTS.md`.
> **Método:** cada funcionalidade, módulo, função, tela, edge, tabela, cron, integração, teste, item de roadmap, quick win, etapa de plano e achado de QA citado nos docs foi conferido no código (`arquivo:linha`, `rg`, grafo `graphify`, contexto gerado da branch `contexto`, API do GitHub só leitura).
> **Limites (honestos):** sem acesso SQL ao banco de produção `pttzwlbidamibjssqiqb` e sem o snapshot `docs/contexto/supabase/` (nunca gerado) → todo estado de produção é **NÃO VERIFICÁVEL**. Sem `node_modules` no container → lint/tsc/vitest/playwright **não foram executados**; "IMPLEMENTADO" = código existe e foi lido, não "teste passa".

## 1. Placar

| Bloco | Documentos | Implementado | Parcial | Ausente | Não verificável | Detalhe |
|---|---|---:|---:|---:|---:|---|
| A — Funcionalidades e front | FUNCIONALIDADES, AUDITORIA-FUNCIONALIDADES, AUDITORIA_FINAL, ESTADO_ATUAL, estado/01, qa/01-INVENTARIO, README, CHANGELOG | 64 (+~30 compactos) | 54 | 12 | 17 | [01](01-funcionalidades-frontend.md) |
| B — Roadmap enterprise | GAPS-ENTERPRISE (§1–§6, matriz de 50 linhas, 4 fases, quick wins) | 53 | 59 | 31 | 7 | [02](02-gaps-enterprise.md) |
| C1 — Plano de QA 001–147 | qa/04-PLANO (l.1–2350), 05-PROGRESSO, 00-RESUMO | 69 | 10 | 63 | 8 | [03](03-qa-plano-001-147.md) |
| C2 — Plano de QA 148–300, achados e cenários | qa/04-PLANO (l.2351–fim), 03-ACHADOS (105), 02-CENARIOS (138), 05-PROGRESSO | 41 etapas · 29 achados · 35 cenários | 13 · 24 · 16 | 90 · 52 · 87 | 9 | [04](04-qa-plano-148-300-achados-cenarios.md) |
| D — Integrações e LGPD | ORACLE_V2, LUSHA-INTEGRATION, AUDITORIA_FIRECRAWL, pesquisa-oss-linkedin, apify-mock-mode, webhooks, estado/04, agentes/servicos-externos, LGPD | 47 | 36 | 25 | 17 | [05](05-integracoes-lgpd.md) |
| E — Backend e dados | edge-functions, openapi.ts, AUDITORIA_BACKEND_SENIOR, auditoria-backend-07-12, SCORECARD, estado/02, estado/03, schema-tabelas-principais, erd, auth, prod-readiness | 110 | 46 | 17 | 24 | [06](06-backend-banco.md) |
| F — ADRs, infra e pendências | 29 ADRs, 4 runbooks, pendencias/*, AUTOMACAO_LOCAL, estado/05, agentes/*, CONTRIBUTING | 87 | 66 | 19 | 23 | [07](07-adrs-infra-pendencias.md) |

**Leitura:** `GAPS-ENTERPRISE.md` diz "90% enterprise pronto"; revalidado, a matriz §3 dá **24 de 50 (≈48%)** ponta a ponta (19 parciais, 5 ausentes, 2 não verificáveis). O plano de QA (300 etapas) tem **≈153 etapas sem nada no código** e 5 marcadas como "FECHADO" sem estar na `main`. 87 dos 138 cenários de QA não têm teste automatizado, e **nenhum teste Playwright roda em CI**.

## 2. Lista unificada do que NÃO está implementado ou está parcial (sem duplicatas)

Cada item aponta o bloco onde está a evidência completa (`arquivo:linha`). Status: **A** = ausente · **P** = parcial · **NV** = depende de produção.

### 2.1 Segurança e isolamento entre organizações
1. **P** — `mcp-query` executa SQL livre com service_role via `exec_sql`: só bloqueia `DROP|TRUNCATE|ALTER SYSTEM|RESET ALL`, deixando passar INSERT/UPDATE/DELETE/GRANT; portão = segredo comparado com `!==`, `verify_jwt=false`, CORS `*`, proxy de `auth/v1` e `storage/v1` (`supabase/functions/mcp-query/index.ts:16,38,49-90`). Correção na PR #245, aberta. [03, 04, 07]
2. **A** — `exec_sql`, `_qa_run_test` e `mcp_exec` só tiveram GRANT revogado (`20261113185209`); nenhuma migration faz `DROP FUNCTION`. [06]
3. **A** — `assert_service_or_admin()` criada (`20260721083823_A1-*.sql:39`) e nunca chamada; os guards SECURITY DEFINER seguem confiando em `auth.uid() IS NULL`. [06]
4. **P** — XSS no Mapa: o popup interpola nome/setor/local/e-mail/telefone/site raspados sem escapar (`src/components/lux/map/MarkerClusterLayer.tsx:50-64`); o `escapeHtml` de `src/lib/sanitize.ts:18` não é usado. [01]
5. **P** — SSRF: `technographics-detect` faz `fetch` do site informado com `redirect: "follow"` e sem `ssrf-guard` (`technographics-detect/index.ts:134-137`). [05]
6. **A** — IP allowlist não bloqueia nada: tabela e painel existem, mas `is_ip_allowed` só aparece em `src/integrations/supabase/types.ts:6181`; nenhuma policy ou edge a chama. [01, 02]
7. **P** — Chave de API "excluída" (soft delete) continua `active=true` e `authenticate_api_key` não olha `deleted_at` → autentica na `public-api` por até 30 dias (`useApiKeys.ts:82`, `20261124180000:46-47`). [07]
8. **P** — Webhook na lixeira continua recebendo eventos (`enqueue_webhook_event` e `webhook-dispatcher:172-173` não checam `deleted_at`). [07]
9. **P** — Soft delete não respeitado no banco: nenhuma policy referencia `deleted_at`; `get_dashboard_stats` conta registros da lixeira e calcula "hoje" em UTC; SDR consegue mandar para a lixeira via permissão de UPDATE. [03, 04]
10. **P** — `public-api` filtra por `user_id`, não por organização (`public-api/index.ts:453,470`); a cota conta por chave, não por organização. [03]
11. **P** — Agente IA lê só dados do próprio usuário (`ai-agent/index.ts:116-123`), sem streaming (`:183-189`) e chama o gateway sem timeout. [01]
12. **P** — `apollo_search_cache` e `cnpj_enrich_cache` com `USING (true)`; policies `has_role` globais em `automation_execution_logs`. [03, 04]
13. **P** — `auth-rate-limit` aberto e não atômico; `web-scrape-enqueue` e `instagram-enqueue` usam a primeira organização do usuário; `gmaps-proxy` lê o perfil ideal por `userId`; `instagram-worker-health` com comparação antiga de service_role. [03]
14. **P** — 27 `supabase.from` crus em tabelas org-scoped fora do wrapper `withOrg`; `usePermissions.ts:36` assume "admin" enquanto a organização carrega; a matriz `role_permissions` não vale no banco. [04, 07]
15. **P** — Trigger de webhook filtra `webhooks.user_id = NEW.user_id` (`20260422203255_*.sql:109-111`): mudanças de outro membro da organização não disparam. [05]
16. **P** — Auditoria por trigger cobre só 8 tabelas; faltam `user_roles`, `ip_allowlist`, `organizations` e `lusha_contacts`; tentativas de login não vão para `audit_logs`. [03, 05, 06]
17. **P** — CORS `*` em 29 edges; Zod em só 16 das 63 edges (docs dizem "todas"). [01, 06]
18. **P** — Realtime não é "privado por user_id" como o ADR-004 diz: canais por organização, sem `private:true` (`useRealtimeCompanies.ts:28`). [01]
19. **A** — SSO/SAML (`saml_providers`) inexistente; MFA não é obrigatório para admin nem por organização; SCIM só cobre usuários, sem grupos. [02, 05]
20. **NV** — Repositório **público** (`visibility: public`, secret scanning e push protection desligados), contrariando o `AGENTS.md`; Environment `staging` sem proteção e recebendo tokens; actions não fixadas por SHA. [03, 04]

### 2.2 Motor de workflows e automação
21. **P** — 6 dos 9 tipos de etapa (email, wait, condition, notify, webhook, tag) são salvos pelo editor e **ignorados sem aviso** pelo motor, que só executa scrape, enrich e ipc_score (`workflow-engine/index.ts:504,596,719`, `_shared/workflow-phases.ts:19`). [02]
22. **A** — Nenhum cron dispara o `workflow-engine`: workflows `active` só rodam por clique. [01, 02]
23. **P** — Alerta `job_completed` e etapa "notificar" são stub ("In a real scenario…", `workflow-engine/index.ts:863-875`). [01, 06]
24. **P** — Sync automático do GMaps só registra log (`gmaps-proxy/index.ts:305-314`). [01]

### 2.3 Pontuação de leads (IPC/ICP) e pipeline
25. **P** — `scoring.ts:16-35` lê `criteria.sectors/locations` e ignora o formato em lista que a tela de ICP grava; pesos e critérios de funcionários, faturamento e presença online são ignorados. [03, 04]
26. **P** — `workflow-engine/index.ts:734-776` usa fórmula própria e nunca recalcula (`.eq("ipc_score",0)`); há 4 limites diferentes de "lead qualificado". [03]
27. **A** — `closed_at` dos negócios nunca é gravado (sem trigger nem backfill) → ranking, metas, próxima ação e previsão zerados. [03, 04]
28. **A** — Sem validação de transição de etapa, sem motivo de perda obrigatório; campanha concluída pode voltar a "ativa" (`CampaignsView.tsx:173`). [03]
29. **A** — Estágios de ciclo de vida (MQL → SQL → Cliente). [02]
30. **A** — Validação de CNPJ, e-mail e URL na entrada; restrição de CNPJ no banco está comentada. [03]

### 2.4 Campanhas e e-mail
31. **P** — Templates sugerem `{{empresa}}`, `{{contato}}` e `{{segmento}}`, mas `personalize()` só troca `{{nome}}` e `{{email}}` (`campaign-dispatch/index.ts:602-606`): as outras variáveis chegam literais ao prospect. [02]
32. **P** — Envio duplicado possível: o e-mail sai antes do destinatário ser registrado (`campaign-dispatch/index.ts:416-422`); o `05-PROGRESSO` marca a etapa 061 como feita (PR #283 aberta). [04]
33. **A** — Sem link de descadastro, sem header `List-Unsubscribe` e sem registro de consentimento (risco LGPD e de entregabilidade). [02, 05]
34. **P** — `email-verify` sem SMTP ping e sem detecção de catch-all (só formato, conta de papel, descartável e MX). [02]
35. **P** — Métricas de campanha: nada incrementa `meetings`; `start_date` não é usado; não há conversão por etapa da sequência. [01]

### 2.5 Integrações externas
36. **A** — Nenhum `cron.schedule` versionado chama o `webhook-dispatcher` (entrega e retry dependem de job manual no banco, **NV**); a correção está na PR #264, aberta. [02, 05]
37. **P** — Eventos `scrape_jobs.completed/failed` e `workflows.completed/failed` aparecem na UI (`useWebhooks.ts:40-41`) e nada os emite. [05]
38. **P** — Backoff real dos webhooks é 30s/2m/8m/30m (`webhook-dispatcher/index.ts:28-31`), contra os 1m/5m/15m/1h/6h prometidos em `docs/webhooks.md`; há retry também em erro 4xx. [04, 05]
39. **P** — CRM: HubSpot só mão única, só empresas, só botão manual (o doc fala em cron); Bitrix só push. [02]
40. **A** — Salesforce, Pipedrive e RD Station. [02]
41. **A** — `lusha_credit_usage_log` e `lusha_dm_search_history` não têm nenhum escritor; a UI lê e assina realtime nelas; não há teto de gasto Lusha (PR #276 aberta). [04, 05, 06, 07] **Errata (E053, 2026-12-26):** as duas têm escritor — `lusha_credit_usage_log` em `supabase/functions/_shared/lusha-credit-log.ts` e `lusha_dm_search_history` na tela do Oráculo (`LushaIntelligenceView.tsx`, `startHistory`); ver A-183.
42. **A** — Nenhuma das ~25 chamadas a serviços externos tem timeout (etapas 181–190). [04]
43. **P** — Mock Apify é código morto (o worker usa HikerAPI, `instagram-worker/index.ts:19`, e grava `raw: null`); `instagram-enqueue` não tem chamador no front. [05]
44. **P** — Índice único total `(organization_id, linkedin_public_id)`: no repo só existe a versão parcial (`20260715164721_*.sql:21-23`); um replay das migrations devolve o erro 42P10 no `onConflict` do Oracle e da `lusha-search`. [05]
45. **P** — `gmaps-places-search` não tem chamador → `places_api_usage` vazio pelo caminho real. `company_reviews` **resolvida**: escritor automático na raspagem (`_shared/scrape-results-save.ts`, item 45 de 08-reverificacao) e escrita manual (criar/editar/excluir) na aba de avaliações da empresa. [06]
46. **NV** — Login Google depende do broker OAuth da Lovable, declarada morta. [01]

### 2.6 LGPD e compliance
47. **A** — "Excluir conta" self-service prometido em `docs/LGPD.md` não existe; DSAR só para admin; usuário comum não vê a própria trilha de auditoria. [02, 04, 05]
48. **A** — DPO em branco; DPA, Política de Privacidade, ROPA e DPIA inexistentes. [02, 04]
49. **P** — `LGPD.md` só declara a raspagem de PJ do Google Maps; não declara dados de pessoa física (Lusha, Apollo, LeadContact, Instagram, web scrape); o DSAR não cobre `campaign_recipients`, `instagram_scrape_results` nem `web_scrape_results`; contatos de empresa excluída continuam aparecendo. [04, 05]
50. **P** — Retenção: os docs dizem 90 dias; o código guarda 5 anos (`prune_audit_logs(1827)`). [01, 04]

### 2.7 Produto e front
51. **P** — Stakeholders só leitura: nada cria ou edita stakeholders; tags e notas não editáveis (`StakeholderFinderView.tsx:89`). [01]
52. **P** — Empresas: `select("*")` sem `.range`, paginação só no navegador (`CompaniesView.tsx:82,127`): acima do teto do PostgREST, registros somem da lista, dos filtros e do CSV; filtro de favoritos prometido não existe. [01]
53. **P** — Atalhos: Alt+9 abre Configurações e não o Mapa (`useKeyboardShortcuts.ts:5-8`); o uso de `e.key` provavelmente quebra no Mac (não testado); o hook não tem teste. [01]
54. **P** — Preferências de notificação são salvas e nunca lidas (`SettingsView.tsx:135`); `ConnectionStatus` mede só se o navegador está online, não o Realtime. [01]
55. **P** — a11y: 40 de 50 botões só com ícone sem `aria-label`; o teste axe existe em `e2e/`, mas nunca roda em CI. [01]
56. **A** — Cobrança, planos e assentos (billing); transferência de propriedade da organização. [02]
57. **P** — Código morto no front, contrariando o `ESTADO_ATUAL.md` ("sem código morto"): `MFAEnroll.tsx`, `LuxImage.tsx`, `NavLink.tsx`, `_shared/domain/scrape-job-machine.ts`; tabelas sem uso: `idempotency_keys`, `ab_assignments`, `v_extensions_audit`; RPCs sem uso: `soft_delete_record`, `restore_soft_deleted`, `dashboard_snapshots`. [01, 06]
58. **P** — Tracing pela metade: o front não envia `traceparent` e só a `gmaps-proxy` o lê; ADR-006 (log estruturado) aplicado em ~8 das 63 edges. [01, 07]
59. **A** — Sentry ou outro rastreio de erros (a auditoria sênior diz "disponível"). [06]
60. **P** — `CompanyDetailModal.tsx:188` atualiza `companies` sem `version` (fura o optimistic locking). [07]

### 2.8 CI, testes e operação
61. **P** — Guardas de banco do CI (`test:grants`, `test:audit-triggers`, `check-security-definer`, `check-queue-kind-coverage` etc.) saem `exit 0` sem consultar nada: o secret `SUPABASE_DB_URL` não existe no repositório nem nos Environments (PR #228, aberta). O snapshot `docs/contexto/supabase/` nunca foi gerado. [03, 04, 07]
62. **A** — Nenhum workflow roda Playwright: os 15 specs de `e2e/` (lusha-smoke, lusha-flows, dlq-web-smoke, accessibility…) nunca rodaram em CI; os cliques de UI prometidos na R34 não existem (0 `.click(`); sem `npm audit` no CI. [01, 07]
63. **P** — `rls-tests` só roda por dispatch manual (`edge-tests-daily.yml:111`); 7 tabelas estão só na lista RLS do front, não na da edge, e nenhum teste compara as duas listas. [01, 06]
64. **P** — O limiar de cobertura (70%) não bloqueia o CI. [06]
65. **P** — Runbook de DR: `replay_*_dead_letter_batch(NULL,500)` com service_role lança "Não autenticado" (o mesmo defeito quebra `e2e/dlq-web-smoke.spec.ts`). [07]
66. **P** — `migration-template.md` gera SQL inválido (`is_org_member(org_id)` com 1 argumento; coluna `org_id` em vez de `organization_id`); `migrations.md` usa `public.current_org_id()`, que não existe. [07]
67. **NV** — Fluxo de migração documentado errado: os docs dizem "push na main aplica com aprovação", mas o `apply` só roda por dispatch; o cabeçalho do workflow diz que é a integração Supabase do GitHub que aplica no merge, sem required reviewer. [07]
68. **P** — 87 dos 138 cenários de `qa/02-CENARIOS.md` sem teste automatizado e 16 parciais. [04]

### 2.9 Documentação que contradiz o código (gera decisão errada)
69. `qa/05-PROGRESSO.md`: etapas 058–062 marcadas "FECHADO via PR #282/#283", mas as PRs estão **abertas** e o código não está na `main`; ao contrário, 040, 112, 136, 143–145, 148, 177, 252, 278 e 297 estão feitas e ainda desmarcadas. [03, 04]
70. `ESTADO_ATUAL.md:95` diz `exec_sql` "fechado", mas ele segue chamado pela `mcp-query` (item 1). [03]
71. `AGENTS.md`/`docs/agentes/*`: "repo privado" (é público), "`pesfx…` cravado no código" (já não aparece), "Vite 5", "`ci.yml` em base64", "CI nunca verde", "5/9 workflows" (são 11). [04, 07]
72. `GAPS-ENTERPRISE.md` se contradiz ("Ausentes (4)" e depois "(5)"; SCIM marcado ✅ e ausente; diz "não envia e-mail" e "hard delete", que já não valem). [02]
73. `erd.md` lista colunas e relações inexistentes (`organizations.plan`, `profiles.organization_id`, `CAMPAIGNS→WORKFLOW_RUNS`); `edge-functions.md` documenta errado o corpo de `create` do `gmaps-proxy`; `prod-readiness.md:102` chama a Lovable de produção. [06]
74. ADR-010 citado e inexistente; dois ADR-007; utilitários `.gold-glow`/`.card-glass` do ADR-001 inexistentes. [07]
75. `inventario/estado/edges.json` defasado (65 edges, incluindo as aposentadas, como `migrate-helper`). [03, 06]
76. Etapas 293/294 do plano mandam apagar `WorkflowEditor.tsx` e `useCircuitBreakerAlerts.ts`, que hoje **estão em uso** — não executar. [04]

### 2.10 Docs defasados no sentido oposto (o doc diz que falta, mas o código já tem)
Relatórios agendados, SCIM (usuários), `lead_scores`, `deal_predictions`, `role_permissions`, `dashboard_layouts`, `bulk_imports`, `PermissionGate`, changelog in-app, `activities`→`deal_activities`, `tasks`→`deal_tasks`, `invitations`→`organization_invites`, `field_history`→`audit_logs`, tracking de open/click (`campaign-dispatch:398-408`), scrape web genérico (`web-scrape-*` com cron e UI), cron do Hiker, crons versionados (~46, não 18), MFA (opcional), dependabot, optimistic locking, feature flags, `deliverability-check` e `email-verify` com chamador. Detalhe nos blocos 01, 02, 05 e 06.

## 3. PRs abertas que já cobrem parte dos gaps (não mergeadas)
#228 (guardas de banco), #245 (`mcp-query`), #247, #251, #253, #254, #264 (cron de webhooks), #276 (teto e log de crédito Lusha), #282 e #283 (etapas 058–062), #285 (mergeada durante esta auditoria, só docs). Lista completa no [bloco 04](04-qa-plano-148-300-achados-cenarios.md).
