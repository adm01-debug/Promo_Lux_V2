# Reverificação — o que dos docs ainda não está implementado (2026-12-05)

> **Base:** `main` `e16c28a` (PR #441), conferida de novo contra `bea4cfc` (PR #444) — os commits #442–#444
> não mexem em nenhum item abaixo. **Banco:** snapshot de produção `pttzwlbidamibjssqiqb` gerado em
> 2026-12-05T02:07Z (`origin/contexto:docs/contexto/supabase/`).
> **Escopo:** os 76 itens de [`00-RESUMO.md`](00-RESUMO.md) reconferidos um a um + varredura dos demais docs
> (`qa/05-PROGRESSO`, `qa/03-ACHADOS`, `ESTADO_ATUAL`, `estado/*`, `LGPD`, `GAPS-ENTERPRISE`,
> `FUNCIONALIDADES`, ADRs, runbooks, pesquisas) + confronto com o banco real.
> **Método:** leitura de `arquivo:linha` no código atual e no snapshot. Os 16 achados de maior impacto passaram
> por verificação adversarial (agentes instruídos a refutar); 1 foi refutado e está fora deste documento.
> **Limites:** não foram rodados lint, tsc nem testes. A versão publicada das edge functions é
> **NÃO VERIFICADA** (o coletor não tem Management API) e o `Edge Functions Deploy` está pendente de aprovação
> desde 2026-12-04 — edges novas podem não estar no ar.

## 1. Placar

| | Qtd |
|---|---:|
| Itens dos 76 resolvidos desde 28/11 | **17** (1, 2, 9, 10, 12, 13, 25, 26, 30, 31, 32, 36, 38, 50, 61, 70, 76) |
| Itens dos 76 ainda abertos | **59** (29 pendentes · 27 parciais · 1 errado · 2 não verificáveis) |
| Itens novos (fora dos 76) | **30** |
| **Total em aberto** | **89** |

Por origem: implementado errado **26** · marcado feito sem estar **5** · iniciado e abandonado **16** ·
paralisado **18** · planejado e nunca feito **17** · doc contradiz o código **7**.

`#` = número do item em `00-RESUMO.md`; `N`/`C` = item novo desta reverificação.

## 2. Mais graves (confirmados na verificação adversarial)

1. **N1 — Vazamento entre organizações:** `admin-list-companies` exige só `role='admin'` em *qualquer*
   organização (`supabase/functions/admin-list-companies/index.ts:60-74`) e lista `companies` de todas com
   service_role (`:81-94`). Qualquer autenticado cria organização (policy INSERT `owner_id = auth.uid()`) e vira
   admin pelo gatilho `handle_new_organization`. `verify_jwt=false` (`config.toml:35-36`).
2. **Views SECURITY DEFINER** `v_lusha_cache_stats` e `v_lux_enrichment_health` agregam `lusha_contacts` de
   todas as organizações (lint ALTA). O `security_invoker=true` de `20260722100434` foi desfeito por
   `20261124070000_baseline_drift_schema_logico.sql:287,303` (CREATE OR REPLACE sem a opção).
3. **Edges lendo colunas inexistentes:** `conversation-intel/index.ts:85` (`deals.company_name` → sempre 404);
   `lead-score-ai/index.ts:89-90` (`intent_signals.score/source/stakeholder_id` e uuid literal → sinais e deals
   sempre vazios); `instagram-worker-health/index.ts:67` (`error_reason`; a coluna é `last_error`).
4. **#7 / #8 / #15 — Lixeira não desliga:** `authenticate_api_key` não filtra `deleted_at`; `withOrg.ts:385-389`
   faz soft delete sem `active=false`. `enqueue_webhook_event` ignora `deleted_at` e filtra
   `user_id = NEW.user_id`; `webhook-dispatcher/index.ts:176-177` olha só `active`.
5. **#4 XSS no mapa** (`MarkerClusterLayer.tsx:51-65`, `href` aceita `javascript:`) e **#5 SSRF** em
   `technographics-detect/index.ts:134-137`, que também lê `companies` de qualquer organização (`:118-122`).

## 3. Implementado errado (26)

| id | item | evidência |
|---|---|---|
| N1 | Listagem de empresas de todas as organizações | ver §2 |
| N2 | `.or()` do PostgREST montado com texto do usuário sem escape | `admin-list-companies/index.ts:96-97` |
| N-A | `conversation-intel` sempre 404 | `conversation-intel/index.ts:85` |
| N-B | `lead-score-ai` ignora sinais de intenção e deals | `lead-score-ai/index.ts:89-90,95-96` |
| N-C | Painel de DLQ do Instagram sempre vazio | `instagram-worker-health/index.ts:67` |
| 7 | Chave de API excluída autentica | `authenticate_api_key` (prod) + `useApiKeys.ts:82` |
| 8/15 | Webhook na lixeira recebe; mudança de outro membro não dispara | `enqueue_webhook_event` (prod) + `webhook-dispatcher:176-177` |
| N-V1 | 2 views SECURITY DEFINER expõem agregados entre organizações | `20261124070000:287,303`; `lints.md` |
| N-V2 | `v_sec_definer_anon_grants` e `v_extensions_audit` SECURITY DEFINER; a 1ª com SELECT para `authenticated` | `20260721083823:157`; `lints.md` |
| 4 | XSS no popup do mapa | `MarkerClusterLayer.tsx:51-65` |
| 5 | SSRF + leitura sem escopo de org | `technographics-detect/index.ts:118-137` |
| 44 | **Corrigido.** `20261205220000_indice_unico_linkedin_public_id.sql` cria `lusha_contacts_org_linkedin_uk` (nome e forma iguais aos de producao) com guarda contra duplicatas. Sem ele o replay quebrava o `onConflict` com 42P10 — provado em Postgres 16 antes/depois. | `20261205220000` |
| 41 | **Corrigido.** `checkOrgCreditBudget` e chamado por `lusha-decision-makers:476` e `lusha-reveal:199` antes de gastar credito. | `_shared/org-credit-budget.ts:85` |
| 27 | **Corrigido.** `20261130052000_deals_closed_at_backfill.sql` preenche o historico em lotes de 5000 a partir de `updated_at` e registra cada alteracao em `deal_activities`. | migration `20261130052000` |
| 53 | **Corrigido.** Atalhos usam `e.code` (funciona no Mac) e a lista `SHORTCUT_VIEWS` passou a ter fonte unica em `nav-items.ts` — antes estava duplicada no hook e na Sidebar, e a legenda `Alt+N` podia divergir da tecla real. 19 testes. | `useKeyboardShortcuts.ts`; `Sidebar.tsx`; `nav-items.ts` |
| 60 | **Falso positivo.** Os 3 caminhos de edicao mandam `version`: `CompanyDetailModal` (enriquecer), `EditCompanyDialog` e `CompaniesView` (favoritar), e o `withOrg` aplica `.eq("version", ...)`. O modal ainda confere se o UPDATE pegou e avisa quando nao pegou. | `CompanyDetailModal.tsx:186-215`; `withOrg.ts:384` |
| 65 | **Corrigido.** Runbook passa a documentar a assinatura real de producao (`_organization_id`, `_limit`) e o fato de as duas RPCs exigirem `auth.uid()`. O spec chamava com `p_organization_id`/`p_limit` **e** com service_role: agora autentica usuario de teste e usa o JWT dele (a de 2 args devolve integer, nao jsonb). | `runbooks/disaster-recovery.md`; `e2e/dlq-web-smoke.spec.ts` |
| 66 | **Corrigido.** `migration-template.md` ja usava `organization_id` + `is_org_member` de 2 args; faltava `runbooks/migrations.md`, que declarava `org_id` e criava a policy em `organization_id` (nao compila). Provado em Postgres 16: template antigo da `column "organization_id" does not exist`, novo aplica inteiro (FK, indice, policy, RLS). | `runbooks/migrations.md` |
| 64 | **Documentacao alinhada 2026-12-06.** A catraca de `vitest.config.ts` (lines 58, statements 55, functions 45, branches 45) esta correta desde a PR #394 — o erro era `docs/agentes/mapa-repo.md` anunciar 70%. O 70% nunca foi atingido (medido na `main`: 57,45/47,27/48/60,43), entao a catraca nasce verde e barra regressao. Subir os numeros e decisao do dono. | `docs/agentes/mapa-repo.md` |
| N-T | Gatilhos duplicados: `notify_on_enrichment` 2×, `validate_ipc_score` 2×, `prevent_user_id_change` 3× | prod `triggers.md` |
| N-K | Crons duplicados (109 e 110 → `capture_dlq_health_snapshots`) e mortos (31, 32) | prod `cron.md` |
| C3 | `lusha_search_sessions.enrichment_rate` documentada como GENERATED, nunca preenchida | `LUSHA-INTEGRATION.md:108` × `20260715164000:36` |
| C6 | **Fechado.** Nao era bug de banco: a UI (`IntentSignalsView`) e o CHECK usam os mesmos 5 tipos. O erro era o doc, corrigido. Verificado em producao: `intent_signals_type_check` = website_visit, hiring, funding, tech_adoption, content_engagement; nenhuma outra linha usa os tipos antigos. | `FUNCIONALIDADES.md:112` |
| 59 | Coletor de erros próprio: 0 linhas, sem tela nem alerta | `reportarErro.ts` → `error-report` → `client_error_reports` |
| N-R | 8 tabelas de telemetria/QA com `USING (true)` para `authenticated` (cross-org) | `sla_snapshots`, `circuit_breaker_snapshots`, `qa_test_runs`… (prod `policies.md`) |
| 6 | **Corrigido 2026-12-05 (espera a #456 subir).** `current_request_ip()` e `touch_last_known_ip()` passam a usar `x-real-ip` (do proxy) e, na falta dele, o ULTIMO item de `x-forwarded-for` — o primeiro e escrito pelo proprio cliente. As 7 edges que liam o IP tambem passam por `_shared/request-ip.ts`. Prova em Postgres 16: `"1.1.1.1, 203.0.113.7"` devolve `203.0.113.7`. | `20261205230000_ip_confiavel_ultimo_do_forwarded.sql`; `supabase/functions/_shared/request-ip.ts` |

## 4. Marcado como feito em `qa/05-PROGRESSO.md` sem estar (5)

| etapa | evidência |
|---|---|
| 099 — limiar único de lead qualificado | **Fechado.** Motor le `ipc_qualified_threshold()` do banco (`limiarQualificadoDoBanco`, reserva 60) e o mapa usa `isQualifiedScore` — nao sobrou nenhum 70 solto. |
| 098 — histórico de notas | **Fechado.** Nova tabela `company_score_history` (RLS: membro le, service_role grava, anon sem grant), o motor grava uma linha por nota trocada e a tela de ICP lista as 10 ultimas. Migration testada em Postgres 16 descartavel (roda 2x, insert 42→71). |
| 180 (G22-6) — não devolver erro interno | **Fechado.** As 11 edges que ainda devolviam `error.message` passam por `respostaDeErro` (`{ error, code, correlation_id }`); o detalhe vai so para o log. 564 testes de `_shared`. |
| 176 (G18-3) — validar resposta do provedor | **Fechado.** HTTP 200 sem id nao e' mais sucesso: cai no fallback da Places API ou falha como transitoria (`provider_sem_id`), em vez de deixar o job em `running` para sempre. |
| 058–062 | código existe em prod, mas o texto credita as PRs #282/#283, fechadas sem merge |

## 5. Iniciado e abandonado (16)

| id | item | evidência |
|---|---|---|
| 23 | **Corrigido.** O alerta gerava só `log.info`. Agora grava em `notifications` quando `delivery_method = in_app`, com `organization_id` explícito (o cliente é `service_role`, sem JWT: o `DEFAULT default_org_for_current_user()` devolveria NULL e o NOT NULL derrubava o insert) e a contagem real de processados no texto. | `workflow-engine/index.ts`; `20261205` (#455) |
| 24 | **Corrigido.** `sincronizaResultadosDoJob` busca os resultados (Places API ou download do job), grava as empresas e notifica; é chamada pelo gatilho automático, pelo botão e pelo fluxo do scheduler. | `gmaps-proxy/index.ts:238,580,1033` |
| 37 | **Corrigido.** Gatilhos `trg_wh_scrape_jobs` e `trg_wh_workflow_runs` enfileiram `scrape_jobs.completed/failed` e `workflows.completed/failed` na transicao de status, com payload resumido. O `useWebhooks.ts:198` e o reenvio manual, nao o emissor. | `20261205180000_webhook_eventos_de_scrape_e_workflow.sql` |
| 43 | Mock Apify sobrevive; `raw: null` | `instagram-worker:95`; `_shared/apify-gateway.ts` |
| 47 | ~~Excluir conta só abre DSAR para admin~~ **Fechado** — `my_deletion_dsar_status` (migration `20261205171000_titular_ve_andamento_dsar.sql`) + `useDeletionDsarStatus` consumido por `AccountDeletionPanel.tsx:50`, que mostra status e prazo por organização ao próprio titular | `AccountDeletionPanel.tsx`; migration |
| 52 | ~~Filtro de favoritos não existe~~ **Fechado** — `onlyFavorites` no estado, chip removível, toggle e `.eq("starred", true)` no servidor | `CompaniesView.tsx:493`; `companyListFilters.ts:92` |
| 54 | ~~Preferências de notificação gravadas, nunca lidas~~ **Fechado** — `_shared/notification-preferences.ts` já era usado por `lusha-search` e `gmaps-proxy`; o relatório agendado agora consulta antes de enviar (`weekly_report` para semanal, `email_notifs` para diário/mensal) em `send-scheduled-reports/index.ts`. 3 testes em `__tests__/relatorio-semanal-respeita-preferencia.test.ts`. `ConnectionStatus`: NÃO VERIFICADO (fora do escopo do envio) | `send-scheduled-reports/index.ts` |
| 57 | ~~Código morto~~ **Fechado, nada apagado** — `auth/MFAEnroll.tsx` já não existe (só o comentário em `MFAVerify.tsx:26`); `NavLink.tsx` já não existe; `v_extensions_audit` existe em produção (`pg_class`: 1) e é ferramenta de auditoria de extensões (ADR-009). `scrape-job-machine.ts` era trabalho parcial real: **ligado** ao `scrape-queue-worker` com `podeGravar()`, que recusa `pending→completed` e `completed→running` e loga `job_transicao_recusada`; 7 testes em `__tests__/scrape-job-machine.test.ts`. `deno check` do worker: 14 erros na branch, 14 na base, 0 introduzidos | `scrape-queue-worker/index.ts`; `scrape-job-machine.ts` |
| 11 | **FECHADO 2026-12-05** ? agente le com `deleted_at IS NULL` e responde em streaming (`repassarStreamDaIA` + `ai-stream.ts`) | `ai-agent/index.ts:144-151,211-216` |
| 14 | **FECHADO 2026-12-05** ? policies de `audit_logs`/`api_request_logs` passam a usar `has_permission` (migration `20261205190000`); os `supabase.from` crus restantes sao tabelas de log sem `deleted_at` | prod `functions.md`; `useOrgProxies.ts:81` |
| 16 | **FECHADO 2026-12-05** ? `trg_audit_lusha_contacts` grava em `audit_logs` com e-mail/telefone mascarados (migration `20261205182000`); login ja e auditado pelo Supabase Auth | prod `triggers.md` |
| N4 | **FECHADO 2026-12-05** ? o painel deixou de prometer fallback | `instagram-connection-status/index.ts:51-56` |
| N9 | **FALSO POSITIVO — verificado 2026-12-06.** A tabela tem 5 escritores: as RPCs `claim_workflow_run`, `complete_workflow_step` e as de falha gravam nela (5 `INSERT` na migration `20261124030000`, linhas 185/266/321/348/396). O mapa olhou so o `rg` no front e nao viu o SQL. Em producao ha **0 linhas** porque `workflow_runs` tambem tem 0 — o motor nunca rodou um fluxo de verdade, o que e **item 22** (falta o fluxo ser disparado pelo agendamento), nao defeito da tabela. | `20261124030000_d18_durable_workflow_execution.sql:185-396` |
| N10 | **OBSOLETO — verificado 2026-12-06.** A migration `20260721235500_C14` e **no-op** declarado: o arquivo original chegou corrompido (base64 truncado, sem `COMMIT`), nunca foi aplicado em producao (`to_regclass` = NULL para `ab_assignments` e `ab_events`) e nada em `src/` usa. Nao ha trabalho parcial a recuperar: o conteudo original nunca existiu integro. Se A/B testing for prioridade de negocio, e funcionalidade nova, nao recuperacao. | `20260721235500_C14-ab-testing-assignment-chisquare.sql:1-20` |
| N16 | Bump major de devDeps rejeitado, backup em tag | tag `arquivo/2026-12-04/…chore-deps-dev-tiposcript-261203-1940` |
| 13 | **FALSO POSITIVO** ? o fallback e para a 1a organizacao **do usuario** (`organization_members.eq(user_id)`), nao a 1a do sistema | `technographics-detect:105-110`; `InstagramEnqueuePanel.tsx:64` |

## 6. Paralisado — parcial, aguardando continuação, decisão ou credencial (18)

| id | item | evidência |
|---|---|---|
| 21 | **Corrigido.** O editor oferece 9 tipos de passo, mas `steps[]` só era lido para as 3 fases do pipeline: e-mail, espera, condição, notificação, webhook e tag eram salvos e ignorados — a automação concluía sem fazer nada. Agora `_shared/workflow-steps.ts` interpreta os passos na ordem do editor (condição falsa interrompe, filtro reduz a lista, falha de um passo não derruba os demais) e o motor roda o bloco antes de finalizar, registrando em `automation_steps` e em `results.steps`. E-mail usa o caminho real de envio (campanha + destinatário + `campaign-dispatch`); webhook entra em `webhook_deliveries`; tag grava `raw_data.tags`; espera é registrada no run (a edge não sobrevive a pausa longa). Dois defeitos achados pelos testes e corrigidos: o passo de e-mail não tinha destinatário (o editor não pede) e `{{nome}}` não casava com a coluna `name`. 15 testes. | `_shared/workflow-steps.ts`; `workflow-engine/index.ts`; `__tests__/workflow-steps.test.ts` |
| 28 | **Corrigido.** A regra de `src/lib/campaigns.ts` virou trigger no banco (`trg_campaigns_status_transicao`): escrita direta nao volta campanha `completed` para `active`. Provado em Postgres 16 com todas as transições; o front traduz o erro. | `20261205180000_campaigns_transicao_status.sql` |
| 42 | **Corrigido.** As 4 chamadas externas que ficavam sem prazo (Gemini em `lead-score-ai` e `conversation-intel`, 3 chamadas HubSpot, revoke do Google) passam por `fetchComPrazo`. De passagem: `lead-score-ai` tinha `const dealsRes` 2 vezes — a primeira consulta era morta (dado sem filtro de empresa, nunca lido); foi removida. | `_shared/fetch-timeout.ts` |
| 45 | **Corrigido (2026-12-06).** `company_reviews` tinha 3 leitores e **zero escritores** — `CompanyReviewsList` (dentro de `CompanyDetailModal:545`) vivia em "Nenhuma avaliacao individual coletada". A linha crua que ja vai para `scrape_results.raw_data` traz as avaliacoes; `_shared/scrape-results-save.ts` agora extrai (`extrairReviews`) e faz upsert pela chave externa (indice `company_reviews_ext_uk`, idempotente). Aceita as duas grafias (`reviews`/`user_reviews`, autor objeto ou texto, epoch em s ou ms). Avaliacao sem chave externa e descartada de proposito (duplicaria a cada sync), e nota vazia nao vira 0 — bug achado pelos proprios testes. Falha de review nunca derruba a empresa. 6 testes em `__tests__/reviews-da-raspagem.test.ts`; `_shared` 534/534. **Continua aberto:** `gmaps-places-search` sem chamador — a Places é usada por dentro (`fetchPlacesResults` no `gmaps-proxy`/worker), então a edge avulsa é redundante; remover exige decidir antes. | `scrape-results-save.ts`; `reviews-da-raspagem.test.ts` |
| 39 | **Cabecalho mentiroso corrigido 2026-12-06.** O comentario prometia sincronizar empresas e deals, mas o codigo so trata `/crm/v3/objects/companies` (nenhuma chamada a deals). Cabecalho alinhado ao que existe. **Aberto**: (a) deals continuam fora do sync HubSpot; (b) nenhum cron chama `hubspot-sync` — so admin JWT, entao a sincronizacao nao acontece sozinha; (c) Bitrix so tem empurrao (`oracle-push-bitrix`), nenhum pull. | `hubspot-sync/index.ts:1-2`; `supabase/migrations/` |
| 3 | ~~`assert_service_or_admin` sem chamador~~ **Fechado** — inventário real em produção: **38** funções SECURITY DEFINER com o padrão frágil (o mapa dizia ~21). Nenhuma era executável por `anon`; o furo era o usuário logado comum, já que só 2 contas têm paper de admin. `20261206120000_guard_centralizado_aplicado.sql`: 28 funções de manutenção perdem EXECUTE de PUBLIC/anon/authenticated (continuam para service_role e postgres/cron); `pg_catalog_rls_tables` e `pg_net_health` passam a chamar o helper. As 8 restantes já escopam por organização e foram mantidas para não quebrar tela. Guarda em `_shared/__tests__/guard-centralizado-aplicado.test.ts` (4 casos, provado que falha se uma revogação desaparecer) | `20261206120000_guard_centralizado_aplicado.sql` |
| 19 | **Parcial — parte do MFA fechada.** Flag ligada em producao e a tela ja exige o segundo fator (`MfaEnrollmentGate` em `App.tsx:154`). Faltava o banco: `20261205210000` exige sessao `aal2` para escrever em `feature_flags` — antes um admin em `aal1` desligava a propria exigencia. Provado em Postgres 16, 6 cenarios. **Continua aberto:** SSO e SCIM Groups. | `20261205210000_mfa_obrigatorio_nas_escritas_de_admin.sql` |
| 20 | **Fechado — verificado e corrigido em 2026-12-06.** Medido: repo é `public`, `secret_scanning` e `secret_scanning_push_protection` estavam **disabled**, e o Environment `staging` (que tem o segredo `SUPABASE_DB_PASSWORD` e faz deploy de edge function) não tinha nenhuma `protection_rule`. Ações: secret scanning, push protection e dependabot security updates ligados; Environment `staging` recebeu `branch_policy` só com a branch `main`. Resultado conferido em `gh api`: `secret_scanning=enabled`, `push_protection=enabled`; `staging` com `branch_policy` e política `main`. Alertas abertos após a varredura do histórico: **0**. `Production` já tinha `branch_policy` + `required_reviewers`; `Preview` segue sem regra mas não guarda segredo. | `settings/security_analysis`; Environment `staging` |
| 55 | ~~11 botões-ícone sem `aria-label`~~ **Fechado** — varredura completa achou 1 botão sem nome acessível (`JobDetailsSheet:309`, excluir job); recebeu `aria-label="Excluir"`. Os demais já tinham `aria-label` ou `title=`. Guarda nova: `src/components/lux/__tests__/BotoesIconeComRotulo.test.ts` usa o parser do TypeScript e falha em qualquer `Button`/`button` com `size="icon"` sem nome — inclusive tags multilinha. `tsc` limpo, `eslint` limpo, 364/364 testes | `JobDetailsSheet.tsx:309`; teste de guarda |
| 58 | **Lado do front fechado 2026-12-06.** O `createTraceparent` de `utils.ts` existia sem um unico chamador: toda requisicao comecava trilha nova. `tracingBrowser.ts` envolve o `fetch` global (cobre as 41 chamadas de `functions.invoke` sem tocar em nenhuma), carimba `traceparent` **somente** em `/functions/v1/` da origem do Supabase, respeita cabecalho ja existente e nunca derruba a requisicao. Ligado em `main.tsx` antes do primeiro invoke; 10 testes. O lado da edge ja lia o cabecalho (`gmaps-proxy`, `web-scrape-worker`). **Parcial**: logger estruturado segue em poucas edges. | `tracingBrowser.ts`; `main.tsx` |
| 62 | **E2E ampliado 2026-12-06.** A CI rodava 4 de 16 specs. Medi com a URL e a chave placeholder: 5 specs adicionais (`protected-navigation`, `auth`, `mobile-screens`, `companies-crud`, `invite-accept`) passam **30/30 com 4 pulos** — os pulos sao os casos "requires real credentials". Ficaram fora os 7 que exigem org/backend vivo. **Parcial**: `npm audit` e os casos cross-org (que pulam sem `E2E_USER_A/B`) seguem abertos. | `ci.yml` (E2E ampliado e `npm audit --audit-level=high`, medido: 0 vulnerabilidades) |
| 63 | **Divergencia de tabelas fechada 2026-12-06.** `withOrg.registry.test.ts` estava vermelho: `company_score_history` (criada pela migration `20261205190000`) tem `organization_id` e nao estava em nenhum dos tres conjuntos — entrava sem escopo de organizacao no `withOrg`. Registrada como escopada (lida por `ICPConfigView` via `db.from`, gravada pelo `workflow-engine`); 7/7 testes. **Aberto**: `rls-tests` continua `workflow_dispatch` — ligar no diario custa ~30 min de runner/dia e e decisao de custo do dono. | `withOrg.ts`; `edge-tests-daily.yml:111` |
| 17 | **CORS fechado 2026-12-06.** O curinga fazia qualquer site chamar a edge com o token do proprio usuario. `_shared/cors.ts` ganhou `corsPara(req)`: devolve a origem exata se estiver na lista (Vercel + locais + `CORS_EXTRA_ORIGINS`) ou a canonica, com `Vary: Origin`. Migradas **46 edges** — as 16 do modulo compartilhado e as 30 que carregavam o bloco literal; `deno check` verde em 44 (3 erros de `mcp`, `webhook-dispatcher` e `public-api` sao anteriores, nao eram CORS). `public-api` fica com `*` **de proposito**: e API servidor-a-servidor por `x-api-key`, sem cookie; excecao documentada na guarda. Guardas novas: `cors.test.ts` (8 casos) e `cors-origem-guarda.test.ts` (reprova qualquer curinga novo). Edge 632/632. **Continua aberto:** Zod em 17/64 e `getClaims` em 0. | `_shared/cors.ts`; `cors-origem-guarda.test.ts` |
| 18 | **Fechado 2026-12-06.** ADR-004 reescrito: a autorizacao do Realtime e a RLS da tabela (o prefixo `private:` no nome do canal nao protege nada) e o escopo passou a ser por organizacao, nao por usuario. `LushaIntelligenceView` era o unico canal sem escopo — virou `private:<user_id>:lusha-dm-history` com filtro `user_id=eq.<id>`. Duas guardas novas: `realtimeChannels.test.ts` (todo `.channel(` carrega escopo no nome) e `realtimeRls.test.ts` (toda tabela publicada tem RLS + policy). 6/6. | `docs/adr/004-private-realtime-channels.md`; `LushaIntelligenceView.tsx:135-170` |
| N12 | Escolha Firecrawl × solução nativa | `AUDITORIA_FIRECRAWL.md:198` |
| 46 | Login Google pelo broker OAuth da Lovable — NÃO VERIFICADO em prod | `useLoginForm.ts:70` |
| N-S | Snapshot não lê `grants` (timeout) nem edges/auth (sem Management API) | `errors.md`; `scripts/supabase_snapshot/snapshot.py` |
| N-D | `Edge Functions Deploy` pendente desde 2026-12-04 17:47 (run 47390768130); deploy do `workflow-engine` com 500 (`ESTADO_ATUAL.md:87`) | Actions |

## 7. Planejado e nunca feito (17)

| id | item | evidência |
|---|---|---|
| 22 | **Fechado 2026-12-06.** Dois workflows `active` em producao com `last_run_at` de julho/agosto: a unica porta era o botao Executar (action `run`, que exige JWT de usuario). O motor ganhou a action `run-scheduled`, que reusa a MESMA funcao do run manual (`workflow-engine/execucao.ts`, `executarWorkflow`; nenhuma segunda implementacao) e e chamada por cron a cada 30 min com `isCronAuthorized`. **A primeira tentativa nao bastou:** medido em producao em 2026-12-06, `pg_cron`, `vault`, o secret e `net.http_post` existiam e 48 jobs rodavam, mas o job `workflow-engine-scheduled-30min` **nao existia** — a migration original terminava sem criar nada e sem erro. A migration `20261206220000` recria o job conferindo por **falha**: se o job nao ficar ativo ao fim do bloco, aborta; e checa `net.http_post` pelo catalogo, porque `to_regprocedure` com a assinatura exata devolve nulo quando a extensao `net` traz sobrecarga. Replay em Postgres 16 descartavel: job criado e ativo, segunda aplicacao sem duplicar (1 job), URL e secret corretos, e `secret ausente` abortando com 0 jobs. | `20261206220000_cron_workflow_agendado_reaplicado.sql`; `workflow-engine/index.ts`; `workflow-engine/execucao.ts` |
| 29 | **Fechado 2026-12-06.** Nao havia estagio nenhum: `rg lifecycle|lead_stage|funnel_stage` = 0 em `src/` e `supabase/functions/`; so existia `ipc_score` com corte em `ipc_qualified_threshold()` (75). O estagio e **derivado**, nao digitado: migration `20261206180000` cria `companies.lifecycle_stage` + `lifecycle_changed_at` (CHECK nos seis estagios), a tabela `company_lifecycle_history` (RLS de leitura para membro, **sem** policy de INSERT — so o trigger grava) e quatro triggers que recalculam a partir dos fatos ja gravados: score, resposta de campanha (`campaign_recipients.replied_at`) e negocio (`deals.stage_id`). Precedencia: `churn` > `cliente` > `oportunidade` > `sql` > `mql` > `lead`. Toda mudanca grava uma linha de historico e atualiza `lifecycle_changed_at`. Replay em Postgres 16 descartavel: **12/12 cenarios** (inclusive insercao ja com score >= 75 nasce `mql` e o CHECK recusa valor inventado). UI: coluna "Estagio" com selo colorido na lista de empresas, faceta "Ciclo de vida" no painel de filtros (filtrando no servidor, com `lead` incluindo empresa antiga sem estagio) e os 20 registros de demonstracao com estagio coerente. 6 testes novos; `withOrg` escopa a tabela de historico. | `20261206180000_ciclo_de_vida_do_lead.sql`; `company-filters-utils.ts`; `companyListFilters.ts`; `CompanyTableRow.tsx`; `CompaniesView.tsx` |
| 33 | Descadastro: sem `List-Unsubscribe`, sem rota pública, sem registro de consentimento | **RESOLVIDO** — `_shared/descadastro.ts` (link HMAC válido 180 dias) + edge pública `email-unsubscribe` (grava `email_suppressions`, marca destinatário `skipped`, registra evento) + rodapé no corpo e `List-Unsubscribe`/`List-Unsubscribe-Post: One-Click` nos dois provedores em `campaign-dispatch/index.ts`. 12/12 testes em `_shared/__tests__/descadastro.test.ts`| **Verificado ponta a ponta em 2026-12-06:** o link do rodape e do header aponta para a propria edge (`/functions/v1/email-unsubscribe`, em `_shared/descadastro.ts`), que responde em GET com uma pagina HTML de confirmacao — o clique do provedor nao cai em tela do app, entao nao faltava rota no React. O link sai assinado apenas quando `TRACKING_SIGNING_SECRET` existe: sem o segredo o envio continua sem rodape, o que e uma degradacao silenciosa de conformidade e deve virar alerta. **Bloqueio encontrado e corrigido em 2026-12-06:** a edge `email-unsubscribe` nao existia na `main` e respondia 404 em producao, e nao tinha secao no `supabase/config.toml` — o deploy aplicaria `verify_jwt = true` e o gateway devolveria 401 antes do descadastro rodar. Corrigido com a secao publica no `config.toml`. Falta o deploy aprovar em `Production` para a function existir de fato; enquanto isso o link do e-mail abre 404. 12/12 testes de `descadastro` passando.
| 34 | **Fechado 2026-12-06.** O `email-verify` ja tinha formato, DNS, MX (incluindo MX nulo RFC 7505), descartavel, conta de funcao e bloqueio de dominio interno; faltavam catch-all e caixa inexistente. `_shared/smtp-check.ts` faz a sondagem minima por SMTP (EHLO/MAIL FROM/RCPT TO, sem corpo — nenhum e-mail sai do sistema) nas portas 25 e 587, com prazo total de 5s. Catch-all e detectado sondando um endereco aleatorio: so e catch-all quando o dominio aceita tambem o aleatorio. Toda falha de rede vira `indefinido` e **nao reprova e-mail bom**; so o 550/551/553 do destinatario real derruba o veredicto. Ligado no `EmailVerifyBadge` (tooltip mostra a linha catch-all so quando houve sondagem). 12 testes. **Nao provado em producao**: a Supabase costuma bloquear saida na 25; se bloquear, a funcao responde `indefinido` e a UI mostra "–", sem quebrar nada — confirmar depois do deploy. | `_shared/smtp-check.ts`; `email-verify/index.ts`; `EmailVerifyBadge.tsx` |
| 35 | **Fechado 2026-12-06.** `meetings`, `start_date` e os contadores do funil já existiam em produção, e o funil por etapa já era persistido: a RPC `record_campaign_event` (chamada por `campaign-dispatch`, `track-open`, `track-click`, `email-unsubscribe`) mantém `prospects/sent/opened/replied/bounced/failed`, e `record_campaign_reply` emite `reply`. O que **nunca** acontecia era alguém incrementar `campaigns.meetings`: o número ficava no valor inicial e o ROI nunca refletia um negócio ganho. Migration `20261206200000` fecha a ponte: tabela `campaign_meetings` (única por empresa+campanha, RLS de leitura, escrita só pelo `service_role`) e trigger em `companies.lifecycle_stage` que, ao virar `cliente`, registra a reunião nas campanhas que contataram a empresa via `campaign_recipients` — sem precisar de `deals.campaign_id`. É idempotente: reabrir e ganhar de novo não soma duas vezes, empresa sem destinatário em campanha não afeta nada e empresa que já era cliente antes não gera reunião. `recontar_reunioes_campanha()` alinha dados antigos. Replay em Postgres 16 descartável: **8/8 cenários**, inclusive `authenticated` recebendo `permission denied`. A tabela entrou nos três registries multi-tenant e o fixture foi regerado (89 tabelas). A tela de conversão agora declara a origem do número. | `20261206200000_reuniao_da_campanha.sql`; `ConversionTab.tsx`; `withOrg.ts`; `types.ts` |
| 40 | Salesforce, Pipedrive, RD Station | — |
| 48 | DPA, ROPA, DPIA | 0 em `docs/` |
| 49 | **Fechado 2026-12-07.** `export_subject_data` e `erase_subject_data` passaram a cobrir `campaign_recipients`, `instagram_scrape_results` e `web_scrape_results` (migration `20261206230000`). O apagamento nao alcancava as duas ultimas porque `_dsar_pseudonymize` filtra **so por e-mail** e essas tabelas identificam a pessoa por @handle e URL — por isso as funcoes ganharam `_subject_handles`/`_subject_urls` e o pedido passou a guardar esses vinculos (colunas novas em `data_subject_requests`), senao a informacao morria entre o cadastro e a execucao. `fulfill_dsar_request` e `create_dsar_request` redefinidas para repassar; painel de DSAR ganhou os dois campos. **Verificado:** 22/22 cenarios em Postgres 16 descartavel (normalizacao do handle, URL por `final_url`, nada de scraping tocado sem vinculo, auditoria, assinatura antiga removida, anon barrado), tsc 0, eslint 0, 325/325 testes. **Falta:** aplicar em producao. `LGPD.md` segue sem exemplo de dado de pessoa fisica. | `20261206230000_dsar_campanha_e_scraping.sql`; `DsarPanel.tsx` |
| 51 | **Edicao fechada 2026-12-06.** `StakeholderEditDialog.tsx` grava nome, cargo, departamento, e-mail, telefone, LinkedIn, tags e anotacoes via `db.from("stakeholders").update` (com escopo de organizacao do `withOrg`), ligado no card e na linha da lista de `StakeholderFinderView`. A **criacao** segue sem tela: os stakeholderes chegam pela raspagem e pelo enriquecimento Lusha; um cadastro manual exige decidir quais campos sao obrigatorios — registrado como pendencia, nao como bug. | `StakeholderEditDialog.tsx`; `StakeholderFinderView.tsx` |
| 56 | Cobrança/planos/assentos; transferência de dono | — |
| 74 | ADR-010 inexistente, dois ADR-007, classes do ADR-001 inexistentes | `docs/adr/` |
| C8 | Filtro por raio no mapa | `MapFilters.tsx:7-15` × `FUNCIONALIDADES.md:154` |
| N11 | PoCs People Data Labs e permutação de e-mail | `pesquisa-oss-linkedin-enrichment.md:154-179` |
| N13 | Motor de workflow por registro de handlers | `pendencias/_backlog-verificado.md:118-121` |
| N15 | Quebrar `LushaIntelligenceView`, `OracleV2Panel`, `CompanyDetailModal` | `adr/021-…:108-113` |
| N14 | Split do módulo Lusha (R32) — NÃO VERIFICADO | `adr/025-…:47-49` |
| N-M | Regras de negócio humanas nunca escritas (`regras/manual/` vazio); status sem CHECK | `origin/contexto:docs/contexto/regras/11-GLOSSARIO-E-LACUNAS.md` |

## 8. Doc que contradiz o código (7)

| id | item |
|---|---|
| 71 | `AGENTS.md`: "9 workflows" (são 12), `ci.yml` "162 linhas" (359), `bun.lock` (removido); "Vite 5" em `lovable-deploy.md:11`; base64 em `regras-dominio.md:98`, `banco.md:122`, `mapa-repo.md:32` |
| 67 | Bullet "Banco" do `AGENTS.md` descreve merge → `workflow_dispatch`; quem aplica é o Supabase Branching |
| 72 | `GAPS-ENTERPRISE.md:297` "(4)" × `:300` "(5)"; SCIM ✅ em `:244` e ausente em `:177,300` |
| 73 | `erd.md:20,27,34` (`organizations.plan`, `profiles.organization_id`, `CAMPAIGNS→WORKFLOW_RUNS`); `prod-readiness.md:102` chama a Lovable de produção |
| 75 | `inventario/estado/edges.json` sem `error-report` e `campaign-enqueue-recipients` |
| 57/N21 | `ESTADO_ATUAL.md:98` "sem código morto"; comentário de FK inexistente em `admin-list-companies/index.ts:86-88` |
| 68 | `qa/02-CENARIOS.md` desatualizado (117 RASTREADO / 21 EXECUTADO de 138) — NÃO VERIFICADO cenário a cenário |

## 9. Fora da conta — funcionalidade pronta sem uso em produção

Contagens aproximadas de `stats.md`: `email_accounts` vazia (nenhuma campanha jamais enviou e-mail; os crons
`campaign-dispatch` e `email-poll-replies` rodam sem destino); `campaign_messages`, `campaign_recipients`,
`email_templates`, `deal_stages`, `ipc_config`, `workflow_runs`, `webhooks`, `sales_goals`, `deal_tasks`,
`satisfaction_surveys` e `organization_invites` vazias. Ranking, metas e previsão aparecem zerados por falta de
dado, não de código.


## 10. Fechamento da reverifica??o (2026-12-05, tarde)

Itens de ?2 e ?3 tratados depois da primeira rodada, com o que foi verificado na fonte (n?o no documento).

| item | veredito | evid?ncia |
|---|---|---|
| 41 | **Corrigido.** O teto existia no banco e nunca era lido. Agora `lusha-reveal` e `lusha-decision-makers` conferem `check_org_credit_budget` antes do `fetch` pago, com recusa fail-closed (503 quando a verifica??o falha). De quebra, `lusha-decision-makers` aceitava `organization_id` do corpo sem validar v?nculo e disparava chamada paga na conta de outra organiza??o. | `lusha-reveal/index.ts`; `lusha-decision-makers/index.ts` |
| 65/66 | **Corrigido.** Assinatura ?nica de `replay_web_dead_letter_batch` (a permissiva, que exigia s? membership, foi removida), runbook e template de migration com SQL v?lido. | migrations `20261205160000`; `runbooks/disaster-recovery.md`; `runbooks/migration-template.md` |
| N-T | **Corrigido.** 30 gatilhos duplicados removidos, mantendo `trg_*`. | `20261205152000_gatilhos_duplicados.sql` |
| N-R | **Corrigido.** 9 tabelas de telemetria passaram de `SELECT USING (true)` para `has_role(auth.uid(),'admin')`; `changelog_entries` e `queue_sla_defaults` seguem abertas de prop?sito (conte?do de produto). Vetor associado fechado: `vault-cookie-health` gravava o corpo cru da resposta do cofre em `error_message`. | `20261205162000`; `vault-cookie-health/index.ts` |
| N-K | **Corrigido com ressalva.** `campaign-dispatch` e `dlq-alerts` tinham um job inativo cada (sem disparo duplo) ? o relat?rio estava errado nesses dois. O duplicado real era `capture_dlq_health_snapshots` (jobs 109 e 110 no mesmo segundo); 109 foi removido. | `20261205164000` |
| 59 | **Corrigido.** O coletor gravava com `service_role` e s? `service_role` lia: erro do navegador era invis?vel. Nova RPC `read_client_error_summary` (admin da organiza??o) + aba "Erros do Cliente" em Monitoramento. As 0 linhas atuais significam nenhum erro desde a etapa 291, n?o coletor quebrado. | `20261205170000_leitor_erros_cliente.sql`; `ErrosClientePanel.tsx` |
| 44 | **Falso positivo.** O ?ndice ? `lusha_contacts_org_linkedin_uk`, parcial (`WHERE linkedin_public_id IS NOT NULL`). ?ndice ?nico parcial atende `ON CONFLICT (organization_id, linkedin_public_id)`, e a migration original j? usa `CREATE UNIQUE INDEX IF NOT EXISTS`. Replay n?o quebra. | prod `pg_indexes`; `20260715164721:21-23`; `lusha-search:509` |
| 27 | **Falso positivo.** Os 6 neg?cios com `closed_at IS NULL` est?o em etapa `open` (`Prospec??o`/`Qualifica??o`). N?o h? neg?cio fechado sem data: n?o existe o que preencher. | prod `deals ? deal_stages` |
| 6 | **Corrigido 2026-12-05 (espera a #456 subir).** `current_request_ip()` e `touch_last_known_ip()` passam a usar `x-real-ip` (do proxy) e, na falta dele, o ULTIMO item de `x-forwarded-for` — o primeiro e escrito pelo proprio cliente. As 7 edges que liam o IP tambem passam por `_shared/request-ip.ts`. Prova em Postgres 16: `"1.1.1.1, 203.0.113.7"` devolve `203.0.113.7`. | `20261205230000_ip_confiavel_ultimo_do_forwarded.sql`; `supabase/functions/_shared/request-ip.ts` |
| C6 | **Falso positivo.** Nada grava `download` nem `email_open` em `intent_signals.type`; o `download` citado em `FUNCIONALIDADES.md` ? atributo HTML de bot?o de CSV. | `grep` em `src/` |
| C3 | **Fechado.** Confere em prod: `is_generated = NEVER`, sem escritor, 1 sessao com taxa nula. Nao da para ser coluna gerada (a conta usa `lusha_contacts`); virou trigger em `20261205200000_taxa_de_enriquecimento_preenchida.sql`, com teto em 100 e preenchimento do historico. | prod `information_schema.columns` + migration |
