# Bloco B — Roadmap enterprise (`docs/GAPS-ENTERPRISE.md`)

**Documento coberto:** `docs/GAPS-ENTERPRISE.md` (432 linhas, inteiro): §1 Resumo Executivo, §2.1–§2.10 (cada gap), §3 Matriz Comparativa (50 linhas), §4 Roadmap 4 fases (30 itens), §5 Quick Wins (10), §6 Ameaças/Posicionamento, Resumo Final.

**Método:** `graphify query` para orientar; depois `rg`/leitura em `src/`, `supabase/functions/`, `supabase/migrations/`, `inventario/estado/edges.json` (gerado 2026-11-24). O snapshot do banco real (`origin/contexto:docs/contexto/supabase/`) **não existe** ("ainda não gerado" em `00-INDEX.md`). **Atualização 2026-12-11:** existe acesso SQL a `pttzwlbidamibjssqiqb` via Management API (`POST /v1/projects/{ref}/database/query`) e pelo secret `SUPABASE_DB_URL` do job `db-guards`; as afirmações "NÃO VERIFICADO (sem acesso ao banco)" abaixo são históricas — as que já foram conferidas contra produção estão anotadas na coluna de observação. Estado conferido nesta data: 51 jobs em `cron.job`, 72 edge functions `ACTIVE`, ledger `supabase_migrations` com as migrations recentes aplicadas, os 6 guards de banco do CI verdes consultando produção (`anon`=4 funções, `authenticated`=58 RPCs, 84 tabelas legíveis por `anon`, 100% de cobertura de `queue_kind`).

## Contagem por status (itens únicos de §1, §2, §4, §5 e §6; a §3 vem à parte)

| Status | Qtde |
|---|---|
| IMPLEMENTADO | 63 |
| PARCIAL | 51 |
| AUSENTE | 29 |
| NÃO VERIFICÁVEL | 7 |
| **Total** | **150** |

**Matriz §3 (50 linhas) revalidada:** 30 IMPLEMENTADO · 13 PARCIAL · 5 AUSENTE · 2 NÃO VERIFICÁVEL. O doc diz 45 ✅ · 1 🟡 · 4 ❌. A cobertura real fica perto de **48%**, não de 90%.

### Inconsistências internas do próprio doc
- Linhas 290–305: "45/50 completos", depois "Ausentes de verdade (4)" e logo abaixo "Ausentes de verdade (5)", com `scim` contado como ausente e também como ✅ (#5). A linha 305 diz que "#43 a11y é parcial", mas a linha 281 marca #43 ✅.
- A §2.3 diz "`campaigns.sequence` … **não envia nada**", a §2.8 diz "SCIM Inexistente" e "Session management: sessão única", e a §2.10 diz "Soft delete: Hard delete". A própria matriz e o código mostram o contrário: **a §2 está defasada**.
- O Resumo Final repete a linha "CRM" duas vezes e ainda marca "Integrações ❌ Nenhuma", o que já é falso (`public-api`, `hubspot-sync`, `oracle-push-bitrix`).
- §2.1 "Convite": cita `useOrganizations.ts:93,152`. O arquivo existe, mas as funções são `useOrgInvites` (linha 92) e `useCreateInvite` (linha 151).
- Matriz #42: cita `vite-plugin-pwa` como evidência, mas ele **não** está em `package.json` nem em `vite.config.ts`. O PWA é feito à mão (`public/sw.js` registrado em `src/main.tsx:31`).
- Matriz #14: diz "IMAP", mas o código usa Gmail API e Microsoft Graph (`email-poll-replies/index.ts:283,327`).

---

## Itens AUSENTE / PARCIAL / NÃO VERIFICÁVEL (detalhe)

### GAPS-ENTERPRISE.md (§1 Resumo Executivo)
| # | Item planejado (como o doc descreve) | Fonte (doc:linha) | Status | Evidência (arquivo:linha / comando e resultado) | O que falta exatamente |
|---|---|---|---|---|---|
| 1.1 | "Arquitetura segura por tenant via RLS (100% das tabelas)" | GAPS:40 | NÃO VERIFICÁVEL | Há `ENABLE ROW LEVEL SECURITY` nas migrations, mas o snapshot do banco real não foi gerado (`origin/contexto:docs/contexto/00-INDEX.md`: "ainda não gerado") | Rodar `npm run contexto:supabase` com `SUPABASE_DB_URL` para provar os 100% em produção |
| 1.7 | "Sem SSO/SAML, MFA, SOC 2 — bloqueia venda enterprise" | GAPS:50 | PARCIAL | MFA existe (`src/components/lux/settings/MFASetup.tsx`, montado em `SettingsView.tsx:251`). SSO: `rg -il "saml\|signInWithSSO\|sso_provider" src supabase` → 0 | SSO/SAML ausente; SOC 2 é processo externo |

### GAPS-ENTERPRISE.md (§2.1 Multi-tenancy & Organizações)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| A2 | Convite de membros: "Email invite + onboarding por organização" (doc: ✅) | GAPS:63 | PARCIAL | `OrganizationsView.tsx:181-182` gera `${origin}/invite/${token}` e **copia o link**. Há rota `/invite/:token` (`App.tsx:204`) e `AcceptInvite.tsx:31` → `rpc accept_org_invite`. Nenhuma edge envia e-mail de convite (`rg organization_invites supabase/functions` → 0) | Enviar o convite por e-mail (edge com provedor) e criar um onboarding por organização. Hoje o admin precisa copiar e mandar o link à mão |
| A3 | Roles: "Admin, Manager, SDR, Viewer com matriz de permissões" (doc: ✅) | GAPS:64 | PARCIAL | O enum `app_role` tem só `'admin','sdr','viewer'` (`20261124070000_baseline_drift_schema_logico.sql:42-46`). `role_permissions` e `usePermissions` (13 usos) existem; `has_org_role`/`has_role` estão em `20260713105447_*.sql:31-32` | Papel **Manager** ausente |
| A4 | Compartilhamento: "Visibilidade configurável (privado/time/org)" | GAPS:65 | PARCIAL | O doc diz "Tudo privado por user", mas isso está defasado: os dados são escopados por org (`src/integrations/supabase/withOrg.ts:1-17`). Não há coluna `visibility` (`rg visibility migrations` → 0 colunas) | Visibilidade por registro (privado/time/org) e o conceito de "time" |
| A5 | Billing por seat (Stripe/Paddle + limites por plano) | GAPS:66 | AUSENTE | `rg -il "stripe\|paddle\|seat\|plan_limit" src supabase` → só falsos positivos (`redirectUriChecklist.ts`, `technographics-detect`). Não há tabelas `subscriptions`/`plans`/`billing` | Tudo: tabelas de plano/assinatura, integração de pagamento, limites por plano e gate na UI |
| A7 | Transferência de propriedade (reassign de empresas/campanhas) | GAPS:68 | **IMPLEMENTADO** (PR #510) | `supabase/migrations/20261210130000_transferencia_e_reatribuicao.sql`: `reatribuir_registros(p_org, p_de, p_para)` move `companies`/`deals`/`deal_tasks`/`deal_activities` de um membro para outro (admin-only, destino e origem precisam ser membros, idempotente) e `transferir_propriedade(p_org, p_novo_dono)` troca `organizations.owner_id` exigindo que o chamador seja o dono atual e promovendo o destino a `admin`. UI: ícone de reatribuição e coroa em `MemberRow.tsx` + `TransferRecordsDialog.tsx` (contagens antes de confirmar). Validado em Postgres 16 descartável com 12 cenários (permissão, idempotência, promoção, grants) | **Não cobre campanhas**: `campaigns.user_id` é registro de marketing compartilhado, não de carteira. RLS `Admins can update organizations` continua permitindo `UPDATE` direto de `owner_id` — a RPC é o caminho com invariante, não uma proibição |

### GAPS-ENTERPRISE.md (§2.2 CRM & Pipeline)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| B3 | Activities timeline: "Timeline unificada por empresa/contato" (doc: ✅) | GAPS:80 | IMPLEMENTADO | `src/lib/companyTimeline.ts` agrega sinais de intenção, eventos de campanha (`campaign_events`), negócios, atividades, tarefas, histórico de score (`company_score_history`), respostas de satisfação (`satisfaction_responses`) e mudança de estágio de ciclo de vida, numa lista única ordenada | Falta a timeline por **contato** (hoje é por empresa) |
| B4 | Tasks & reminders: "Due dates, assignee, recurring, snooze" | GAPS:81 | IMPLEMENTADO e APLICADO em produção | `20261210200000_tarefas_do_deal_atribuicao_e_recorrencia.sql` acrescenta `assigned_to`, `recurrence` e `snoozed_until`; `20261210201000_lembretes_de_tarefa_servidor.sql` cria `notificar_tarefas_vencidas()` + cron `notificar-tarefas-5min` que grava em `notifications` com `type='task_due'`. UI em `DealTasksPanel.tsx` (responsável, repetição, adiar lembrete) e `NotificationsPanel` (aba Tarefas) | Nada pendente: as duas migrations estão em `supabase_migrations.schema_migrations`, as colunas `assigned_to`/`recurrence`/`snoozed_until` existem em produção e o cron `notificar-tarefas-5min` (`*/5 * * * *`) rodou `succeeded` em 2026-12-11 22:50 UTC; `notifications type='task_due'` = 0 porque nenhuma tarefa venceu ainda. O lembrete client-side (`useTaskReminders`) segue como fallback |
| B5 | Lifecycle stages: "MQL → SQL → Opportunity → Customer → Churn" | GAPS:82 | IMPLEMENTADO | `companies.lifecycle_stage` + `company_lifecycle_history` + 4 gatilhos de derivação (`20261206180000_ciclo_de_vida_do_lead.sql`), confirmados em produção; badge em `CompanyTableRow.tsx:121`, facetas em `CompanyFilters.tsx` e funil + histórico do lead em `CompaniesView.tsx` / `CompanyDetailModal.tsx` (aba "Ciclo de vida") | Nada pendente — a linha anterior estava desatualizada (a varredura original procurou `rg -il "MQL"` e não achou porque o estágio é derivado pelo banco, não escrito à mão) |

### GAPS-ENTERPRISE.md (§2.3 Outreach & Engagement)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| C1 | Motor de envio ("worker que dispara emails reais") | GAPS:93 | IMPLEMENTADO no código · cron ativo em produção · sem envio real ainda | O doc está defasado ("não envia nada"). `campaign-dispatch/index.ts:226-388` processa a sequência email/wait, a supressão, o warm-up e o A/B. Cron `campaign-dispatch-10min` está em migration | Produção conferida em 2026-12-11: cron `campaign-dispatch-10min` (`*/10 * * * *`) existe em `cron.job` e a última execução foi `succeeded` às 22:50 UTC. **Porém `campaign_events` tem 0 linhas nos últimos 30 dias** — nenhuma campanha real foi disparada até hoje, então o caminho de envio nunca foi exercitado ponta a ponta. Pendente: rodar uma campanha real de teste com remetente Gmail/Outlook conectado |
| C3 | Email tracking: "Pixel de open + link tracking + UTMs" | GAPS:95 | IMPLEMENTADO e PUBLICADO em produção | Pixel e link: `applyEmailTracking`; UTMs: `comUtm()` em `_shared/tracking-links.ts` (source=`promo-lux`, medium=`email`, campaign=slug da campanha, content=`passo-N`), aplicadas **antes** da assinatura para o `track-click` receber o destino já com UTM. `campaign-dispatch/index.ts:476` passa os parâmetros | Nada pendente no deploy: `campaign-dispatch` v86, `track-click` v94 e `track-open` v95 estão `ACTIVE` em produção (sync de 2026-12-11T18:16Z). O que falta é o primeiro envio real, que depende de campanha com remetente conectado |
| C6 | Send time optimization | GAPS:98 | IMPLEMENTADO e APLICADO em produção | `campaigns.send_window_enabled/_start/_end/_days` (migration `20261210202000`) + `_shared/send-window.ts` (8 testes) + campo no formulário da campanha | Janela explícita por hora/dia **local do destinatário** (`companies.timezone`, fallback Brasília). Fora da janela o destinatário é reagendado para a próxima abertura sem perder a etapa. Modelo estatístico de melhor horário não foi feito: exige histórico de abertura por contato que hoje é zero (`campaign_events`), e a janela explícita resolve o problema real (disparo de madrugada). Migration `20261210202000` aplicada: as 4 colunas `send_window_*` existem em produção. |
| C8 | Filtro geo "setor, score minimo, raio" (GAPS:154) | GAPS:154 | IMPLEMENTADO | O codigo tem o raio: `src/lib/geo.ts` (`distanciaKm` por haversine, `dentroDoRaio`), seletor de 50/100/250/500/1000 km em `map/MapFilters.tsx:67`, recorte aplicado em `CompaniesMapView.tsx:134` a partir do centro do mapa. 9 testes de `geo` + 13 de `MapFilters`/`CompaniesMapView` | Nada pendente neste item |
| C9 | Templates compartilhados por org "com versionamento" (doc: ✅) | GAPS:101 | IMPLEMENTADO | Tabela, UI (`EmailTemplatesTab`, `EmailTemplatePicker`), versionamento por clone (`20261122200000_email_templates.sql:24,77-106`) **e interpolação no envio**: `_shared/template-campanha.ts` (`personalizarModelo`, merge #432) recebe `empresa`, `segmento`, `cidade`, `cargo` e `remetente` montados em `campaign-dispatch/index.ts:439-457` a partir de `carregarDadosContato()` (`:717-760`), que lê `companies.name/sector/location` e `stakeholders.role` por lote. Variável sem dado vira string vazia, nunca literal | Nada pendente neste item — verificado no código em 2026-12-10 |
| C10|Opt-out/descadastro|GAPS:99|IMPLEMENTADO|`campaign-dispatch` usa `_shared/descadastro.ts` (rodape de descadastro, cabecalho `List-Unsubscribe`, `unsubscribeUrl`), bloqueia destinatario em `email_suppressions` (dispatch ~:326-329) e injeta o link em todo envio (~:458); `email-unsubscribe` grava a supressao; `EmailSuppressionsView` e `CampaignRecipientsDrawer` mostram e respeitam a lista.|Falta base legal de consentimento (H16)|

### GAPS-ENTERPRISE.md (§2.4 Data Enrichment)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| D1 | Fontes: "Apollo, ZoomInfo, Clearbit, Hunter, Snov, Lusha, Cognism" | GAPS:111 | PARCIAL | O doc está defasado ("Apenas Google Maps"). Há `gmaps-*`, `lusha-*`, `cnpj-enrich*`, `oracle-*`, `instagram-*` (Apify/Hiker) e `web-scrape-*` (`ls supabase/functions`) | Apollo, ZoomInfo, Clearbit, Hunter, Snov e Cognism ausentes |
| D2 | Email verification: "SMTP ping + catch-all + role detection" (doc: ✅) | GAPS:112 | IMPLEMENTADO | **SMTP e catch-all existem:** `_shared/smtp-check.ts` faz EHLO/MAIL FROM/RCPT TO, interpreta 250/251 como entregável e 550/551/553 como caixa inexistente, e prova catch-all sondando um endereço aleatório do domínio (`decidirComSondagens`), com testes em `_shared/__tests__/smtp-check.test.ts`; `email-verify` usa com `check_smtp: true` e ainda faz formato, conta de função, domínio descartável, domínio, MX e permutação nome+domínio. Badge: `EmailVerifyBadge` no painel Lusha (`OracleV2Panel`) e, desde a PR #616, em cada destinatário com e-mail em `CampaignRecipientsDrawer` (3 testes) 
| D4 | Firmographics completos: "Funding, headcount growth, NAICS/CNAE, parent company" | GAPS:114 | PARCIAL | Há CNAE (`cnpj-enrich/index.ts:100-104` `cnae_code`/`cnae_text`) | Funding, crescimento de headcount, empresa-mãe/grupo |
| D5 | News & triggers: "Funding rounds, hiring, layoffs, exec changes" | GAPS:115 | PARCIAL | Os tipos `hiring`/`funding` existem em `IntentSignalsView.tsx:24-29`, mas a entrada é **manual**. A única fonte automática é a technographics (`tech_adoption`) | Fonte automática de notícias/vagas/rodadas e um cron de coleta |
| D6 | Social signals: "Posts recentes, sentiment, engagement" | GAPS:116 | PARCIAL | `instagram-worker/index.ts:36,48` coleta perfil e posts; a UI fica só nos painéis de Monitoring (`InstagramEnqueuePanel`) | Ligar os sinais sociais à empresa/lead, com sentimento e engajamento na ficha |
| D7 | Waterfall enrichment com cost tracking | GAPS:117 | AUSENTE | "Waterfall" só aparece como **rótulo** em `WorkflowsView.tsx:52` e em `src/lib/demoData.ts:75-81`. `rg -il "enrichment_cost\|provider_cost\|credits_used"` → 0 | Orquestrador provider 1→2→3 com fallback e registro de custo |
| D8 | Refresh automático (re-enriquecer a cada N dias) | GAPS:118 | **IMPLEMENTADO** (PR #509) | `supabase/migrations/20261210120000_refresh_automatico_enriquecimento.sql`: `reenfileirar_enriquecimento(p_dias, p_limite)` reenfileira em `cnpj_enrich_queue` a empresa com CNPJ de 14 dígitos que nunca foi enriquecida ou cuja linha não é tocada há 90 dias, pulando o que já está pending/processing; cron `reenfileirar-enriquecimento-diario` (`32 4 * * *`). Restrito a service_role (não é RPC de UI). **Limitação real:** só alcança empresa com CNPJ — hoje 68 enriquecidas, 6 não, das quais **5 estão sem CNPJ** e não podem passar por essa via | Enriquecer sem CNPJ exige outra fonte (site/Instagram); a UI de fila já mostra o estado |

### GAPS-ENTERPRISE.md (§2.5 Workflows & Automação)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| E1 | Editor visual drag-and-drop (doc §2.5: "sem UI"; matriz #31: ✅ "9 tipos") | GAPS:126, GAPS:269 | PARCIAL | `WorkflowEditor.tsx:11-19` oferece 9 tipos e salva em `workflows.steps` (`WorkflowsView.tsx:111`). **O motor ignora 6 dos 9:** `workflow-engine/index.ts:504,596,719` só executa as fases `scrape`/`enrich`/`ipc_score` via `phaseEnabled` (`_shared/workflow-phases.ts:19-23`), e só `scrape`, `enrich` e `filter` têm `phase` (`WorkflowEditor.tsx:38-40`). Os steps `email`/`wait`/`condition`/`notify`/`webhook`/`tag` são descartados em silêncio. **Exposto ao usuário (PR #506):** o editor agora marca cada passo com selo "não executa" e mostra um aviso no topo; nada mais é salvo achando que roda | Executor para os 6 tipos restantes. Enquanto o motor não roda os passos, a UI não promete o que não entrega |
| E2|Agendamento (cron, recurring, time-based); matriz #32 ✅|GAPS:127, GAPS:270|IMPLEMENTADO e rodando em producao|`supabase/migrations/20261206010000_cron_workflow_agendado.sql` agenda `workflow-engine-scheduled-30min` (13,43 * * * *) chamando `workflow-engine?action=run-scheduled`; a action reusa `executarWorkflow` com claim/lease. Em producao: 48 jobs em `cron.job`, `workflow-engine-scheduled-30min` active=true, ultimas execucoes `succeeded` (00:13, 00:43, 01:13 de 11/12) e `workflow_runs` reais dos 2 workflows ativos (ex.: `ad5af55d` completed em 10/12 21:30).|—|
| E3 | Triggers por evento (novo lead, mudança de status, signal) | GAPS:128 | IMPLEMENTADO | Gatilhos em `workflows.config.triggers` (JSONB, sem DDL): `supabase/functions/workflow-engine/eventos.ts` (`EVENTOS_DE_WORKFLOW`: `lead_criado`, `negocio_mudou_estagio`, `sinal_de_intencao`; `normalizarGatilhos`/`gatilhoCasa`/`workflowsGatilhados`, teto de 10 gatilhos e 10 disparos). Actions novas no motor: `update-triggers` e `emitir-evento` (`index.ts:214,630,704`) — o dispatch aceita credencial de serviço (crons/trigger de banco) ou JWT e revalida a organização. UI: `WorkflowCard.tsx` tem a seção "Disparar quando:" com toggle por evento e filtro de estágio (`stage_kind` won/lost, `FILTROS_DE_EVENTO`), persistida por `WorkflowsView.tsx` (`triggersMutation`, com fallback direto na config). Emissores já ligados: empresa criada (`AddCompanyDialog.tsx`, `lead_criado`), mudança de estágio (`useDeals.ts` `updateDeal`, `negocio_mudou_estagio`) e sinal de intenção (`IntentSignalsView.tsx`, `sinal_de_intencao`) — todos fire-and-forget para não acoplar o save ao motor. Testes: `workflow-engine/__tests__/eventos.test.ts` (6) e `src/lib/workflows/__tests__/eventos.test.ts` (11). | — |
| E4 | Branching condicional (if/else) | GAPS:129 | PARCIAL | Só na UI (`WorkflowEditor.tsx:102` `condition`); o motor ignora (ver E1). As campanhas também não têm branch | Avaliação de condição no motor |
| E5 | Delays entre etapas | GAPS:130 | PARCIAL | No workflow, o `wait` fica só na UI (`WorkflowEditor.tsx:80`) e o motor ignora. Nas **campanhas** o delay funciona (`campaign-dispatch:332-341`) | Delay no motor de workflow (execução durável com retomada) |
| E6 | Webhooks externos (chamar HubSpot/Slack/Zapier) a partir do fluxo | GAPS:131 | PARCIAL | O step `webhook` fica só na UI (`WorkflowEditor.tsx:137`) e o motor ignora. Os webhooks de saída de sistema existem (ver G3) | Executor do step webhook |
| E8 | Templates marketplace | GAPS:133 | **IMPLEMENTADO** (PR #506) | `src/components/automation/workflow-templates.ts` com 4 modelos (prospecção outbound, enriquecimento em massa, qualificação por score, coleta focada); o editor mostra o seletor "Modelo" quando o workflow está vazio e `passosDoModelo` clona com ids únicos (3 testes). Os modelos só usam os passos que o motor realmente executa. **Não há marketplace compartilhado entre organizações** — os modelos são locais ao app | Publicar modelos de outras organizações exigiria tabela + RLS (avaliar custo/benefício) |
| E9|(implícito) Alerta ao concluir job|GAPS:128|IMPLEMENTADO (in-app)|Duas vias entregam o alerta: (1) `workflow-engine/execucao.ts` honra `automation_alerts` com `delivery_method='in_app'` e grava em `notifications` (item 23 da reverificacao); (2) o trigger de banco `notify_on_workflow_complete` em `workflow_runs` grava em `notifications` em todo run `completed`/`failed`, com `organization_id` explicito.|O canal `email` de `automation_alerts` continua sem provedor (so registra log) — depende de transporte de e-mail por conta conectada|

### GAPS-ENTERPRISE.md (§2.6 Analytics & Reporting)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| F1 | Dashboards customizáveis: "Drag widgets, salvar layouts por usuário/org" (matriz #33 ✅) | GAPS:141, GAPS:271 | **IMPLEMENTADO** (PR #507) | `DashboardView.tsx` reordena por drag **e** mostra/esconde widgets; o catálogo subiu de 3 para 5 painéis (Ações rápidas e Indicadores entraram na grade reordenável). Layout persiste por usuário em `dashboard_layouts.widgets` como `[{id, visible}]` (`useDashboardLayout.toggleVisible`); a regra de reordenação visível/oculto virou `src/lib/dashboard-layout.ts` com 5 testes, e o Reset limpa ocultos. **Não há redimensionamento nem widget criado pelo usuário** | Redimensionar exigiria col-span persistido; painel "montar seu widget" exigiria tabela de definições |
| F3 | Funil customizável (stages configuráveis) | GAPS:143 | **IMPLEMENTADO** (PR #508) | O funil fixo de campanha (Prospects→Reuniões, `analytics/useAnalyticsData.ts`) continua, mas agora existe o funil **por etapa do negócio**: `usePipelineFunnel` lê `deal_stages` + `deals` da organização ativa e `src/lib/pipeline-funnel.ts` monta as barras (5 testes). Card `PipelineFunnelCard` na aba Conversão & ROI mostra negócios e valor por etapa. Etapas cadastradas em duplicidade são agrupadas — a org real tinha "Lead"/"Qualificado" duas vezes, o que partiria cada barra em duas. Negócio sem etapa aparece como "Sem etapa" | Redimensionar/renomear etapas na UI já existe em Configurações→Negócios; falta permitir ordenar por arraste lá |
| F4 | Cohort analysis | GAPS:144 | **IMPLEMENTADO** (PR #511) | `src/lib/cohort.ts` (`mesDaCoorte`, `mesesDeDiferenca`, `montarCoortes`, `percentualDaCelula`) + `useCohort.ts` (empresas da org ativa × negocios criados) + `CohortCard.tsx` no topo da aba Conversao: tabela entrada × M0..M5 com percentual de empresas que abriram negocio. 5 testes em `src/lib/__tests__/cohort.test.ts` | **Limitacao:** evento = negocio criado (`deals.company_id`), nao "ganho"; deals antigos sem `company_id` nao entram. Cohort so quebra por mes, nao por canal/fonte |
| F5 | Attribution (multi-touch) | GAPS:145 | **IMPLEMENTADO** | `src/lib/attribution.ts` (`calcularAtribuicao`: modelos primeiro toque, ultimo toque e linear; so conta toque anterior ao fechamento do negocio; receita de empresa sem campanha isolada em `receitaSemAtribuicao` para nao inflar campanha) + `useAtribuicao.ts` (negocios ganhos por `deal_stages.type=won`, toques de `campaign_recipients`) + `AttributionTab.tsx` na aba Conversao & ROI: KPIs de receita atribuida, receita sem campanha e cobertura, grafico das 8 maiores campanhas e tabela de detalhe. 8 testes em `src/lib/__tests__/attribution.test.ts` | Atribuicao cobre apenas campanha de e-mail (toque = envio/abertura/clique/resposta); canais como evento, reuniao e anuncio nao geram toque |
| F8 | Export: "+ Excel multi-aba, API de relatórios, embedded BI" | GAPS:148 | PARCIAL | PDF (`src/lib/exportAnalyticsPDF.ts`, `jspdf` em `package.json:115`) e CSV (`src/lib/exportCSV.ts`). Sem `xlsx`/`exceljs` | Excel multi-aba, endpoint de relatórios em `public-api`, BI embutido |

### GAPS-ENTERPRISE.md (§2.7 Integrações & API)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| G1 | API pública "REST + GraphQL com OpenAPI spec" | GAPS:156 | PARCIAL | O REST funciona (`public-api/index.ts`: companies CRUD, deals, stakeholders, `/events`) e a **spec OpenAPI da própria `public-api` já existe e é servida**: `public-api/openapi.ts` (244 linhas; `buildPaths()` gera `/events` e `/{tabela}` + `/{tabela}/{id}`) e `public-api/index.ts:233` responde `GET openapi.json` / `public-api.json`; coberta por `publicApiSpec.test.ts` (6 casos, incluindo stakeholders somente leitura e exigência de idempotência). Conferido em produção em 2026-12-13: `select extname from pg_extension` traz pg_cron, pg_net, pg_stat_statements, pg_trgm, pgcrypto, plpgsql, supabase_vault, uuid-ossp | GraphQL: a única via real seria `pg_graphql`, que **não está instalado em produção**. Habilitar expõe o schema `public` inteiro por GraphQL — exige DDL, grants e revisão de RLS por tabela: decisão de arquitetura (regra 8), não ajuste de código |
| G3 | Webhooks de saída (matriz #19 ✅) | GAPS:158, GAPS:258 | IMPLEMENTADO | Enfileiramento por trigger em companies/deals/stakeholders (`20260422203255_*.sql:92-125`), dispatcher HMAC com retry (`webhook-dispatcher/index.ts:132-224`) e o cron que faltava agora versionado: `20261126170000_cron_webhook_dispatcher.sql` agenda `webhook-dispatcher-1min`, que em producao esta `active=true` e sem execucao com falha. | — |
| G4 | Rate limiting "Server-side por org/key com quotas" | GAPS:159 | PARCIAL | O doc está defasado ("Apenas client-side"). Server-side existe: `check_api_key_rate_limit` (`public-api/index.ts:172`), edge `auth-rate-limit` (`useRateLimit.ts:99`), `org_scrape_rate_limits` | Quotas por plano (depende de billing, A5) |
| G5 | Zapier/Make/n8n "App publicado em marketplaces" (matriz #20 ✅) | GAPS:160, GAPS:259 | PARCIAL | Só `GET /events` (polling) em `public-api/index.ts:12` | App publicado no Zapier/Make e n8n node | **OpenAPI fechado 2026-12-07:** a unica spec existente (`docs/openapi.ts`) descrevia `/gmaps-proxy` e `/ai-agent`, nao a API publica. `public-api/openapi.ts` gera a spec a partir de `index-constants.ts` e a serve em `/public-api/openapi.json`; `publicApiSpec.test.ts` impede divergencia. **OpenAPI fechado 2026-12-07:** a unica spec existente (`docs/openapi.ts`) descrevia `/gmaps-proxy` e `/ai-agent`, nao a API publica. `public-api/openapi.ts` gera a spec do mesmo roteador e a serve em `/public-api/openapi.json`; `publicApiSpec.test.ts` impede divergencia.
| G6 | CRM nativo "HubSpot, Salesforce, Pipedrive bidirecional" | GAPS:161 | PARCIAL | HubSpot **bidirecional** (PR #619): `acao` no body (`push`/`pull`/`both`, desconhecida cai em `push`), pull de empresas e deals alterados desde `last_synced_at` casando **so** por `hubspot_id` (registro sem id veio do LUX e nunca e sobrescrito por homonimo), contatos viram `stakeholders.hubspot_id` ligados a empresa via `contact_to_company` (`mapeamento.ts` + 13 testes novos). **Cron `crm-sync-diario` (06:40)** percorre `org_integrations` dos 3 providers com a service role do Vault, `action: both` so no HubSpot. A migration da coluna e a do cron estao na #619 e **nao rodaram em producao** (DDL). Salesforce e Pipedrive seguem one-way (cron so empurra). Bitrix: push one-way por `oracle-push-bitrix` (`useOracleV2.ts`). RD Station fica de fora: a conversao da Lead Lovers exige token de integracao por conta, que so existe depois do contrato | Salesforce/Pipedrive bidirecional; `dealstage` -> `status` (vocabularios divergentes) |
| G7 | Comunicação: Slack, Teams, Discord (matriz #22 ✅ "webhook genérico") | GAPS:162, GAPS:261 | IMPLEMENTADO | O dispatcher manda o JSON cru `{event,data,timestamp}` (`20260422203255_*.sql:103-106`; `webhook-dispatcher/index.ts:206-212`). `rg -i "slack\|teams\|discord" webhook-dispatcher` → 0 | Reconferido 2026-12-13: `adaptarPayload` substituiu o corpo em `webhook-dispatcher/index.ts:186` e `payload-do-destino.test.ts` cobre Slack, Teams, Discord, Google Chat e o destino generico (JSON cru preservado). Sem pendencia | **Adaptador entregue 2026-12-07:** `payload-do-destino.ts` traduz o evento para Slack (`text`+`blocks`), Teams (`MessageCard`), Discord (`content`+`embeds`) e Google Chat, detectando o destino pelo host da URL — vale para webhooks ja cadastrados. Destino desconhecido recebe o JSON cru. A assinatura HMAC passou a cobrir o corpo enviado. 7/7.
| G8 | Calendário (Google Calendar, Outlook, Calendly) | GAPS:163 | AUSENTE | `rg -il "google calendar\|calendar.google\|calendly"` → só falso positivo em technographics | Tudo |
| G9 | Mensageria (WhatsApp Business, Twilio SMS) | GAPS:164 | AUSENTE | `rg -il "twilio\|whatsapp" src/components supabase/functions` → 0 | Tudo |
| G10 | Chrome Extension (LinkedIn → LUX) | GAPS:165 | AUSENTE | `rg -il "chrome.runtime\|manifest_version"` → 0 | Tudo (app separado) |
| G11 | Mobile nativo "iOS/Android com push" (matriz #24 ✅ "PWA completo") | GAPS:166, GAPS:262 | PARCIAL | Só PWA: `public/manifest.json` + `public/sw.js` registrado (`src/main.tsx:31`). `rg "push\|notificationclick" public/sw.js` → 0 | App nativo e push notifications (nem o PWA trata push) |

### GAPS-ENTERPRISE.md (§2.8 Segurança & Compliance)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| H1 | SSO/SAML (Okta, Azure AD, Google Workspace) | GAPS:176, GAPS:243 | AUSENTE | `rg -il "saml\|signInWithSSO\|sso_provider" src supabase` → 0 | Tudo (decisão de custo/produto) |
| H2 | SCIM (doc §2.8 diz "Inexistente"; matriz #5 diz ✅) | GAPS:177, GAPS:244 | IMPLEMENTADO | `scim/index.ts` cobre ServiceProviderConfig, Users (GET/POST/PUT/PATCH/DELETE) com `verify_scim_token` e, desde a **PR #617 (2026-12-13)**, também **Groups**: `GET/POST/PUT/PATCH /v2/Groups` publicam um grupo por papel (`lux-admin`, `lux-sdr`, `lux-viewer` e qualquer papel presente na org, como `manager`) e o PATCH de membros troca `organization_members.role`. O mapeamento aceita o nome que o IdP usa (`LUX Admins`, `Administradores`, `Gerentes`, `Sales Team`, `Somente Leitura`) via `papelDoNomeDeGrupo`; `planejarPapeis` rebaixa para `viewer` em vez de remover, recusa id que não é membro e recusa operação que zeraria os administradores (409). `ScimPanel` mostra a seção “Grupos → papéis” com os ids para copiar. 10 testes novos em `_shared/__tests__/scim-core.test.ts` (32 no arquivo) + 2 em `ScimPanel.test.tsx`; `deno check` e `tsc` limpos | Login por senha depois do provisionamento é o achado **A5 (SSO/SAML)**, não H2. A rota ainda não foi exercitada contra o banco real: a edge function só sobe pelo deploy, que está com a fila de runners parada |
| H3 | MFA/2FA "TOTP obrigatório por org" | GAPS:178 | IMPLEMENTADO | Enforcement em dois níveis: global `feature_flags.require_admin_mfa` + `admin_mfa_policy()` (admin da plataforma, gate em `App.tsx:146-156`) e **por organização** `organizations.mfa_required` + `org_mfa_policy()`/`set_org_mfa_required()` (PR #618): `useOrgMfaPolicy`, `MfaEnrollmentGate origem="org"`, interruptor em Configurações → Segurança. TOTP opt-in em `MFASetup.tsx`, `MFAVerify` no `LoginCard`, elevação AAL2 em `AuthContext.tsx` | — |
| H4 | IP allowlist por org com CIDR (matriz #46 ✅) | GAPS:179, GAPS:284 | **IMPLEMENTADO** | Tabela, toggle e RPCs (`20261122220000_ip_allowlist.sql`), UI em `IpAllowlistPanel.tsx` montada em `SettingsView.tsx:421` (cadastrar/remover faixa CIDR com rótulo, ligar/desligar a restrição e mostrar o IP atual via `get_my_ip_status`). **O gate está aplicado e provado:** `20261204190000` põe a checagem em `has_org_role`/`is_org_member`, usadas por 198 policies de `public`; medido em produção em transação revertida (`1.1.1.1` fora → `false`, `203.0.113.7` dentro → `true`, sem IP → `false`). Em produção existem `get_my_ip_access`, `get_my_ip_status`, `touch_last_known_ip`, `ip_in_cidr` e `is_ip_allowed`; nenhuma org tem a restrição ligada hoje — ligar é configuração por organização | Nada pendente: só falta uma organização decidir ligar a restrição |
| H6 | SOC 2 Type II | GAPS:181, GAPS:246 | NÃO VERIFICÁVEL | Processo externo; nada no repo | Auditoria (Vanta/Drata) |
| H7 | ISO 27001 | GAPS:182 | NÃO VERIFICÁVEL | Idem | SGSI e certificação |
| H8 | GDPR/LGPD docs: "DPA, Privacy Policy, ROPA, DPIA" (matriz #8 ✅) | GAPS:183, GAPS:247 | IMPLEMENTADO (2026-12-13) | `docs/LGPD-DPA.md` (63 linhas), `docs/LGPD-DPIA.md` (66), `docs/LGPD-ROPA.md` (58), `docs/LGPD.md` (167; DPO = Abner, `ti@promobrindes.com.br`, linha 15). Política pública em `src/pages/PrivacyPolicy.tsx`, montada em `src/App.tsx:298` com teste `PrivacyPolicy.test.tsx`. "Excluir conta" implementado: `src/hooks/useAccountDeletion.ts` + `src/components/lux/settings/AccountDeletionPanel.tsx` montado em `src/components/lux/SettingsView.tsx:266`, migration `20261202084000_direito_eliminacao_conta.sql`. DSAR em `data_subject_requests` com `legal_basis` (migrations `20261122250000`, `20261126240000`, `20261205171000`, `20261206230000`) | Fechado |
| H9 | Data residency por org | GAPS:184 | NÃO VERIFICÁVEL | Região fixa do projeto Supabase; depende do painel | Multi-região |
| H10 | Audit log exportável: "Immutable, retention 5 anos, export SIEM" | GAPS:185 | PARCIAL | Export, contagem e facetas: `export_audit_logs`/`count_audit_logs`/`audit_log_facets` (front RPCs). Retenção de 5 anos: `prune_audit_logs(1827)` (`20261125150000_auditoria_retencao_5_anos.sql:28`). Imutabilidade: nenhum trigger ou `REVOKE UPDATE/DELETE` encontrado (`rg` → 0) | Tornar `audit_logs` append-only e criar export/stream para SIEM |
| H12 | BYOK (KMS do cliente) | GAPS:187 | AUSENTE | Nada no repo | Tudo |
| H14 | Pen test report anual | GAPS:189 | AUSENTE | Nada no repo | Contratar e publicar o pentest |
| H15 | Vulnerability disclosure / bug bounty | GAPS:190 | IMPLEMENTADO (PR #512) | `SECURITY.md` (contato `ti@promobrindes.com.br`, escopo, prazos, salvo-conduto) e `public/.well-known/security.txt` (RFC 9116, `Expires` 2027-12-11). Conferido no build: `dist/.well-known/security.txt` existe, logo a rota responde no deploy. O Security Advisory do GitHub passa a ter politica para ler. Sem programa de recompensa: o documento diz isso explicitamente | Nada: recompensa financeira e decisao de negocio |
| H16 | (posicionamento LGPD §6) Consentimento/base legal por lead | GAPS:411 | PARCIAL (2026-12-13) | Opt-out de e-mail completo: `supabase/functions/_shared/descadastro.ts` (link assinado HMAC, validade 180 dias, rodapé texto e HTML), edge `supabase/functions/email-unsubscribe/index.ts`, tabela `email_suppressions` em produção, testes `descadastro.test.ts` e `supressaoAtivaNoEnvio.test.ts`. Base legal registrada por solicitação em `data_subject_requests.legal_basis` e declarada na ROPA (`docs/LGPD-ROPA.md:24`: "Legítimo interesse B2B; consentimento quando exigido pelo cliente"). Introspecção de produção (2026-12-13): nenhuma tabela `consents`/`consent_records`; `email_suppressions` com 0 linhas | Registro de consentimento por titular (granular por finalidade) |

### GAPS-ENTERPRISE.md (§2.9 IA & ML)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| I2 | Lead scoring por ML "Modelo treinado em dados históricos do tenant" (matriz #28 ✅) | GAPS:201, GAPS:266 | PARCIAL | Score heurístico em SQL (`refresh_lead_score`, cron `refresh-scores-daily` em `20261121193000_*.sql:451`) + LLM por prompt (`lead-score-ai/index.ts:32,135`, Gemini 2.5 Flash), chamado em `StakeholderFinderView.tsx:71` | Modelo treinado no histórico de ganhos/perdas do tenant |
| I3 | Next best action por contato | GAPS:202, GAPS:287 | IMPLEMENTADO (PR nova) | As RPCs (`list_next_best_actions`/`refresh_next_best_actions`/`dismiss_next_best_action`) e o painel seguem iguais em Configuracoes. **Novo:** `deals/AcoesDoDiaPanel` coloca a fila dentro do Pipeline de Vendas, recolhida, com a contagem do cache do proprio painel; ao abrir renderiza o `NextBestActionPanel` completo (contato clicavel no canal, recalcular, dispensar). 4 testes de componente. A RPC e por organizacao, entao nao ha mais dependencia de ser admin para ver a sugestao | Nada |
| I4 | Email writer em massa (matriz #30 ✅ "ai-agent") | GAPS:203, GAPS:268 | IMPLEMENTADO | `email-writer-bulk/index.ts` gera assunto+corpo por destinatário (até 25 por lote, concorrência 3, `tone`/`instructions`), grava em `campaign_recipients.personalized_*` (`20261211120000_email_personalizado_por_destinatario.sql`); `campaign-dispatch` usa o texto quando `personalized_step` bate com o passo (`_shared/email-writer.ts`, `textoDoEnvio`); UI `BulkEmailWriter.tsx` aberta por "E-mails em lote" em `CampaignsView.tsx` | Migration `20261211120000` aplicada (5 colunas `personalized_*` em produção; `email-writer-bulk` v1 `ACTIVE`). Restam: transcrição do resultado no histórico do destinatário e reescrita individual — `personalized_body` ainda tem 0 linhas porque nenhuma campanha real rodou |
| I5 | Conversation intelligence "Transcrever calls, summary, sentiment, talk ratio" (matriz #29 ✅) | GAPS:204, GAPS:267 | IMPLEMENTADO | `conversation-intel` aceita `audio_base64`+`audio_mime` (wav/mp3/ogg/webm/mp4/aac/flac, limite 15 MB de inline) e transcreve, diariza e mede talk ratio na mesma chamada (PR #620); sem audio, o `text` continua obrigatorio com minimo 10 chars e o `talk_ratio` vem do texto quando ele separa quem falou — caso contrario fica `null`, nunca inventado. Nucleo puro em `_shared/conversation-intel-core.ts` (`validarAudio`, prompts por modalidade, `normalizarAnalise` tolerante a "Positivo"/score fora de faixa/estagio invalido, `calcularTalkRatio` somando 100). Persiste `transcript`, `talk_ratio` e `audio{format,bytes}` em `deal_activities.metadata`. Tela: upload de ligacao no `DealDetailDrawer`, barra de talk ratio, transcricao colapsavel e badge de talk ratio no historico. Fora do escopo: audio > 15 MB (exigiria storage + chunking) | Chamada real com audio nao exercitada (precisa de deploy + arquivo de ligacao) |
| I7 | Buyer intent agregado (Bombora, G2) | GAPS:206 | AUSENTE | Só sinais manuais + technographics | Provedor externo de intent |
| I8 | Content recommendation | GAPS:207 | AUSENTE | Nada | Tudo |
| I9 | Voice agent | GAPS:208 | AUSENTE | Nada | Tudo |

### GAPS-ENTERPRISE.md (§2.10 Operações & DevEx)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| J4 | Help center (artigos, vídeos, chat) | GAPS:219 | PARCIAL | Só um link externo, "Central de Ajuda" → `https://docs.lux-ai.com.br` (`command-palette/commandPaletteData.ts:61`). **Medido 2026-12-12:** `https://docs.lux-ai.com.br` **não resolve** (NXDOMAIN) — o item "Central de Ajuda" do command palette abre link morto em produção | Conteúdo de ajuda real e chat de suporte |
| J6 | Observabilidade "Sentry, Datadog, New Relic front+back" | GAPS:221 | PARCIAL | Só logs estruturados. `rg '"@sentry' package.json` → 0 | APM/erro de front e back |
| J7 | Backup PITR + DR runbook | GAPS:222 | PARCIAL | O runbook existe (`docs/runbooks/disaster-recovery.md:4`, RPO ≤15 min/RTO ≤30 min). Se o PITR está ativo é config de painel (NÃO VERIFICÁVEL) | Confirmar PITR no plano Supabase e testar o restore |
| J8 | Sandbox/staging "Ambiente cliente para testes" | GAPS:223 | PARCIAL | Existe o Environment `staging` só para o deploy de edge (`.github/workflows/edge-functions-deploy.yml:49`) | Sandbox por cliente/org |
| J12 | Onboarding self-serve + checklist progressivo + sample data | GAPS:227 | IMPLEMENTADO (PR nova) | Tour (`OnboardingTour`) e modo demo seguem como estavam. **Novo:** checklist de primeiros passos (`onboarding/ChecklistPrimeirosPassos.tsx` + `useChecklistPrimeirosPassos`) medido por contagem real na organizacao ativa (empresas, empresas com CNPJ, negocios, campanhas, workflows), com barra de progresso, navegacao para a tela do passo, recolher/dispensar e desaparecimento automatico quando concluido. 5 testes de componente. Dados de exemplo: modo demo (inalterado) | Nada |

### GAPS-ENTERPRISE.md (§3 Matriz Comparativa — linhas que divergem do ✅ do doc)
| # | Capacidade | Doc | Real | Evidência / o que falta |
|---|---|---|---|---|
| 5 | SCIM | ✅ | IMPLEMENTADO | ServiceProviderConfig, Users e **Groups** (`scim/index.ts`, `_shared/scim-core.ts`, #617) |
| 6 | MFA/2FA | ✅ | IMPLEMENTADO | Enforcement global + por organização (H3, PR #618) |
| 7 | SOC 2 | 🟡 | NÃO VERIFICÁVEL | Processo externo |
| 8 | GDPR/LGPD docs | ✅ | IMPLEMENTADO | `docs/LGPD-DPA.md`, `docs/LGPD-ROPA.md`, `docs/LGPD-DPIA.md`, `docs/LGPD.md` e `src/pages/PrivacyPolicy.tsx` (H8, R4.5) |
| 10 | Activities timeline | ✅ | PARCIAL | Só por deal (B3) |
| 11 | Tasks & reminders | ✅ | IMPLEMENTADO no código | Assignee, recorrência e snooze em `deal_tasks`; lembrete server-side por cron (B4) |
| 16 | LinkedIn touches | ✅ | AUSENTE | `lusha-*`/`StakeholderFinderView` fazem **enriquecimento**; não há toque/outreach no LinkedIn (C8) |
| 19 | Webhooks de saída | ✅ | PARCIAL | Sem cron versionado do dispatcher (G3) |
| 20 | Zapier/Make app | ✅ | PARCIAL | Só polling `/events` (G5) |
| 21 | HubSpot/Salesforce | 🟡 | PARCIAL | HubSpot bidirecional com cron diario (#619); Salesforce one-way |
| 22 | Slack | ✅ | IMPLEMENTADO | Adaptador de payload por provedor (Slack Block Kit/Teams/Discord) — G7 |
| 24 | Mobile native | ✅ | PARCIAL | Só PWA, sem push (G11) |
| 28 | Lead scoring ML | ✅ | PARCIAL | Heurística + LLM, sem modelo treinado (I2) |
| 29 | Conversation intel | ✅ | IMPLEMENTADO | Transcrição de áudio, sentiment e talk ratio (`conversation-intel` + `conversation-intel-core.ts`, #620) |
| 30 | Email writer (AI) | ✅ | PARCIAL | Chat unitário + lote por destinatário (I4 implementado); falta reescrita individual no drawer |
| 31 | Workflow visual editor | ✅ | PARCIAL | 6 de 9 tipos não executam (E1) |
| 32 | Workflow scheduling | ✅ | IMPLEMENTADO (2026-12-13) | E2 entregue: cron `workflow-engine-scheduled-30min` **ativo em producao** (`cron.job`, `13,43 * * * *`, `POST /functions/v1/workflow-engine?action=run-scheduled&limit=5`), lido via Management API em 2026-12-13; engine com `run-scheduled` em `supabase/functions/workflow-engine/index.ts`. Complemento E3 (gatilhos por evento, PR #612) dispara o mesmo engine fora do horario | Fechado |
| 33 | Custom dashboards | ✅ | PARCIAL | Só reordenar (F1) |
| 41 | RLS por tenant | ✅ | NÃO VERIFICÁVEL | Sem snapshot do banco (1.1) |
| 43 | a11y WCAG AA | ✅ | PARCIAL | O próprio doc diz "44 de 50 critérios" (GAPS:305); existe `e2e/accessibility.spec.ts` |
| 46 | IP allowlist | ✅ | IMPLEMENTADO | Enforcement aplicado em `has_org_role`/`is_org_member` (198 policies) e provado em produção (H4) | **Enforce aplicado e provado 2026-12-07:** `20261204190000` poe o gate em `has_org_role`/`is_org_member`, que **198 policies** de `public` usam; em producao as duas funcoes estao COM gate. Medido em transacao revertida: `1.1.1.1` fora da lista -> `false`, `203.0.113.7` dentro -> `true`, `NULL` (sem header) -> `false`. Nenhuma org tem a allowlist ligada hoje, entao o gate libera todo mundo -- ligar a feature e decisao de configuracao por org, nao falta de enforcement.
| 48 | Email templates por org | ✅ | IMPLEMENTADO | Variáveis renderizadas no envio (`_shared/template-campanha.ts`, #432) e a biblioteca agora alimenta o passo de e-mail do workflow (#499) |
| 49 | Next best action | ✅ | PARCIAL | Só no painel admin de Configurações (I3) |
| 4, 17, 23 | SSO/SAML, dialer, Chrome Ext. | ❌ | AUSENTE | Confirmado: 0 código |

### GAPS-ENTERPRISE.md (§4 Roadmap — itens não concluídos)
| # | Item planejado | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| R1.2 | `has_role` SECURITY DEFINER + "atualização de **todas** as RLS para incluir organization_id" | GAPS:315 | NÃO VERIFICÁVEL | `has_role`/`has_org_role` existem (`20260713105447_*.sql:31-32`); "todas" exige o banco | Snapshot do banco |
| R1.3 | Convite por email + onboarding de membros | GAPS:316 | PARCIAL | Ver A2 | Envio do e-mail |
| R1.5 | Soft delete + recycle bin "em todas as tabelas" | GAPS:318 | PARCIAL | `purge_soft_deleted` cobre 8 tabelas (api_keys, campaigns, companies, deals, email_accounts, email_suppressions, webhooks, workflows); `RecycleBinView` está no menu (`nav-items.ts:76`) | Demais tabelas (stakeholders, deal_tasks, templates…) |
| R1.6 | Audit log "via trigger genérico em todas as tabelas" | GAPS:319 | PARCIAL | Cerca de 13 tabelas com trigger (8 medidas em produção + 5 de `20261125160000_auditoria_tabelas_criticas.sql:1-8`) | Cobertura total ou uma lista explícita do que fica fora |
| R2.5 | Editor visual de sequência "com delay/branch" | GAPS:334 | PARCIAL | Só os steps `email` e `wait` (`CampaignFormFields.tsx:183,189`) | Branch condicional (ex.: se abriu/não abriu) |
| R2.6 | Templates "com variáveis `{{first_name}}`, `{{company}}`" | GAPS:335 | IMPLEMENTADO | `_shared/template-campanha.ts` cobre `{{nome}}`, `{{contato}}`, `{{email}}`, `{{empresa}}`, `{{segmento}}`, `{{cidade}}`, `{{cargo}}` e `{{remetente}}` (#432) | Nada pendente neste item |
| R3.2 | Tabela `activities` + timeline unificada | GAPS:347 | PARCIAL | Ver B3 | Timeline por empresa/contato |
| R3.3 | Tabela `tasks` com assignee e recurrence | GAPS:348 | IMPLEMENTADO no código | Ver B4: `deal_tasks.assigned_to` + `deal_tasks.recurrence` | Aplicar a migration em produção |
| R3.4 | API REST "com OpenAPI spec + rate limiting server-side por API key" | GAPS:349 | PARCIAL | Rate limit OK (`public-api:172`); OpenAPI ausente (G1) | Spec da `public-api` | **OpenAPI fechado 2026-12-07:** a spec 3.1 e servida por `GET /public-api/openapi.json`, gerada do mesmo roteador (ver G5). **OpenAPI fechado 2026-12-07:** servida em `GET /public-api/openapi.json`.
| R3.5 | Tabela `webhooks` + worker | GAPS:350 | PARCIAL | Ver G3 | Cron do worker |
| R3.6 | Conectores HubSpot, Salesforce (bi), Slack, Google Calendar | GAPS:351 | PARCIAL | HubSpot bidirecional com cron diario (#619); Salesforce e Pipedrive one-way; Slack e Calendar ausentes | Salesforce bidirecional, Slack nativo, Calendar |
| R3.7 | Chrome Extension | GAPS:352 | AUSENTE | Ver G10 | Tudo |
| R4.1 | SSO/SAML via `configure_saml_sso` | GAPS:362 | AUSENTE | Ver H1 | Tudo |
| R4.2 | SCIM 2.0 | GAPS:363 | PARCIAL | Ver H2 | `/Groups` |
| R4.3 | IP allowlist + session management UI | GAPS:364 | **IMPLEMENTADO** | Sessões: `list_my_sessions`/`revoke_my_session`/`revoke_other_sessions` existem em produção e `ActiveSessionsPanel.tsx` está montado em `SettingsView.tsx:334` (lista dispositivo, IP e última atividade, marca "esta sessão", encerra uma ou todas as outras). Allowlist: `IpAllowlistPanel.tsx` montado em `SettingsView.tsx:421`, com o enforcement provado em H4 | Nada pendente |
| R4.4 | Auditoria SOC 2 Type II (Vanta/Drata) | GAPS:365 | NÃO VERIFICÁVEL | Externo | — |
| R4.5 | DPA, Privacy Policy, ROPA, DPIA documentados | GAPS:366 | IMPLEMENTADO (2026-12-07) | Descoberto na varredura de 2026-12-13: **os 4 documentos ja existiam** e o gap estava desatualizado. `docs/LGPD-DPA.md` (63 linhas, 10 operadores com `arquivo:linha` do que e enviado e as 8 clausulas do art. 39), `docs/LGPD-ROPA.md` (58 linhas, 11 operacoes com titular/dado/finalidade/base legal/tabela/retencao/operador, inventario medido em `pttzwlbidamibjssqiqb`), `docs/LGPD-DPIA.md` (66 linhas, 10 riscos com probabilidade x impacto e controle real), politica publica `src/pages/PrivacyPolicy.tsx` montada em `src/App.tsx:298`. `docs/LGPD.md:31-33` liga os tres e a linha 167 registra a publicacao; `docs/auditoria-planejado/08-reverificacao-2026-12-05.md:158` (item 48) fecha o achado | Fechado |
| R4.6 | Lead scoring por ML treinado | GAPS:367 | PARCIAL | Ver I2 | Modelo treinado |
| R4.7 | Email writer IA em massa | GAPS:368 | IMPLEMENTADO | Ver I4 | Reescrita individual |
| R4.8 | Conversation intelligence "transcrição + sentiment via Gemini Pro" | GAPS:369 | IMPLEMENTADO | Sentiment, transcrição com diarização e talk ratio no `conversation-intel` (#620); o modelo segue configurável por `AI_MODEL` (padrão Gemini Flash) | Nada pendente |
| R4.9 | Dashboards customizáveis (drag-and-drop widgets) | GAPS:370 | PARCIAL | Ver F1 | Adicionar/remover/redimensionar |

### GAPS-ENTERPRISE.md (§5 Quick Wins — não concluídos)
| # | Quick Win | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| Q1 | Soft delete "em todas as tabelas" | GAPS:382 | PARCIAL | 8 tabelas (ver R1.5) | Demais tabelas |
| Q6 | Webhooks de saída (tabela + trigger emitter) | GAPS:387 | IMPLEMENTADO | Tabela + emitter por trigger existem e o cron do dispatcher foi versionado (`20261126170000_cron_webhook_dispatcher.sql`); job `webhook-dispatcher-1min` `active=true` em `cron.job`. | — |

### GAPS-ENTERPRISE.md (§6 Ameaças / posicionamento)
| # | Item | Fonte | Status | Evidência | O que falta exatamente |
|---|---|---|---|---|---|
| P1 | "Foco em LGPD" | GAPS:411 | PARCIAL | DSAR e PII existem; consentimento e opt-out em e-mail não (C10, H16) | Base legal/consentimento + descadastro |
| P3 | "Integrações locais (RD Station, Pipedrive BR)" | GAPS:411 | PARCIAL | Pipedrive entregue (`pipedrive-sync`); RD Station ausente por depender de token por conta (G6) | RD Station |

### GAPS-ENTERPRISE.md (Resumo Final)
| # | Item | Fonte | Status | Evidência | O que falta |
|---|---|---|---|---|---|
| RF1 | "Integrações ❌ Nenhuma" | GAPS:427 | PARCIAL (doc defasado) | `public-api`, webhooks, `hubspot-sync`, `oracle-push-bitrix` | Corrigir o doc; os conectores seguem incompletos (G6) |
| RF2 | "Compliance ❌ Nenhuma cert" | GAPS:428 | NÃO VERIFICÁVEL | Certificação externa | — |

---

## Itens IMPLEMENTADO (prova de cobertura)

| Item (seção) | Evidência curta |
|---|---|
| §1 IA conversacional Gemini | `supabase/functions/ai-agent`, `AIAgentView` (view `ai-agent`) |
| §1 Realtime/PWA/testes E2E | `.channel(` em 9 arquivos de `src/`; `public/sw.js` + `src/main.tsx:31`; `e2e/*.spec.ts` (17 specs); 140 arquivos `*.test.ts*` |
| §1 "12 módulos" (doc defasado: são 23 views) | `src/lib/viewRegistry.ts:10-32` |
| §1/§2.3 Motor de envio (doc diz que não envia) | `campaign-dispatch/index.ts:226-388` + cron `campaign-dispatch-10min` — **conferido em produção 2026-12-11:** cron `*/10 * * * *` existe e a última execução foi `succeeded`; `campaign-dispatch` v86 `ACTIVE`; `campaign_events` = 0 nos últimos 30 dias (nenhuma campanha real disparada ainda) |
| §1/§2.7 API pública e webhooks existem | `public-api`, `webhook-dispatcher`, `IntegrationsView` (view `integrations`) |
| A1 Org/Workspace | `organizations`/`organization_members` (`20260422201601`), `useMyOrganizations`, `OrganizationsView`, `withOrg.ts` |
| A6 Audit log | `audit_logs` + `log_audit_event_safe` (`20261125160000`), `AuditTrailPanel` (`Monitoring.tsx:674`, rota `/monitoring`) |
| B1 Deals Kanban + stages por org | `DealsView.tsx:141` (DndContext), `StagesManagerDialog` (CRUD `useDeals.ts:45-86`) |
| B2 Pipeline value / forecast | `refresh_deal_prediction` (`20261121193000:366-398`), cron `refresh-scores-daily`, `DealCard` + `useDealPredictions` |
| B6 Lost reasons | `deal_lost_reasons` (`20261122160000`), `LostReasonsDialog` (`DealsView.tsx:170`) |
| C2 OAuth Gmail/Outlook | `email-oauth-connect`/`-callback`/`-disconnect`, `EmailAccountsPanel` |
| C4 Reply detection (via Gmail API/Graph, não IMAP) | `email-poll-replies/index.ts:283,306,327` + cron `email-poll-replies-5min`; dispatch exclui `replied` (`:243`) |
| C5 A/B testing | `ab_test_enabled`/`ab_winner_variant` (`campaign-dispatch:382-388`), `campaign_ab_stats`, `20261122310000_c14_ab_significance.sql` |
| C7 Deliverability + warm-up | `deliverability-check` (SPF/DKIM/DMARC, nota A+…F) via `DeliverabilityCheckDialog`; `get_warmup_slot` (`campaign-dispatch:254`); `WarmupPanel` |
| D3 Technographics | `technographics-detect` (42 fingerprints), chamado em `IntentSignalsView.tsx:135` |
| E7 Logs de execução com drill-down (doc defasado) | `automation_steps` + `JobDetailsSheet`, `retry-step` (`workflow-engine:280`) |
| F2 Relatórios agendados | `ScheduledReportsTab` (aba `agendados`, `AnalyticsView.tsx:123,163`), cron `send-scheduled-reports-hourly` (`20261121230000:355`), envio por Gmail/Graph |
| F6 Leaderboards | `org_leaderboard` (`useLeaderboard.ts:34`), `LeaderboardTab` |
| F7 Goals & quotas | `sales_goals`, `GoalsTab` (aba `metas`) |
| G2 API keys com scopes | `api_keys` + `ApiKeysPanel` |
| H5 Session management (doc §2.8 defasado) | `list_my_sessions`/`revoke_my_session`/`revoke_other_sessions`, `ActiveSessionsPanel` |
| H11 DSAR | `data_subject_requests`, RPCs `create/fulfill_dsar_request`, `export_subject_data`, `erase_subject_data` (`20261126240000`), `DsarPanel` |
| H13 DLP/PII masking | `pii_redaction_rules`, `list_pii_rules`/`set_pii_rule`/`pii_scan` (`usePiiRules.ts:78-116`), `read_audit_logs_safe`, `PiiMaskingPanel` |
| I1 Chat IA | `ai-agent` (contexto por `user_id`, não por org: `ai-agent:116-120`) |
| I6 Deal risk prediction (doc diz inexistente; é heurístico) | `deal_predictions.win_probability` + cron diário |
| J1 Status page | rota `/status` (`App.tsx:260`), `get_public_status`, `IncidentsPanel` (CRUD `useStatusPage.ts:134-159`) |
| J2 Changelog in-app | `ChangelogDialog` em `Header.tsx`, `useChangelog` |
| J3 Feature flags | `feature_flags` (11 usos em `src/`), `useFeatureFlag(s)` (consumidos só em `LushaIntelligenceView`) |
| J5 NPS/CSAT | `satisfaction_surveys/responses`, `SatisfactionTab`, rota `/survey/:token` (`submit_survey_response`) |
| J9 Bulk import/export | `ImportCompaniesDialog` (mapeamento automático por aliases `:15,101`, dedup CNPJ/nome `:106-141`, `bulk_imports`); `downloadCSV` |
| J10 Soft delete + lixeira (doc §2.10 defasado) | `RecycleBinView` (menu `nav-items.ts:76`), cron `purge-soft-deleted-daily` |
| J11 Field-level history | `audit_logs.old_data/new_data` + `AuditTrailPanel` |
| Matriz #1, 2, 3, 9, 12, 13, 14, 15, 18, 25, 26, 27, 34, 35, 36, 37, 38, 39, 40, 42, 44, 45, 47, 50 | Mesmas evidências acima. #2 sem Manager; #18 sem OpenAPI; #42 PWA manual (sem `vite-plugin-pwa`); #44 `rls-tests` excluída do `edge-tests-daily.yml:57` |
| R1.1 Tabelas org/members/user_roles/audit | migrations `20260422201601`, `20260513140617`, `20260422202021` |
| R1.4 MFA TOTP | `useMFA`, `MFASetup`, `MFAVerify` |
| R1.7 UI Members/Roles/Audit | `OrganizationsView` (membros, papéis, convites), `AuditLogExportPanel` (Settings), `AuditTrailPanel` (/monitoring) |
| R2.1 OAuth Google/M365 | ver C2 |
| R2.2 `email_messages` + worker (equivalente) | `campaign_recipients`/`campaign_events` + `campaign-dispatch` (a tabela `email_messages` não existe; o desenho é outro) |
| R2.3 Pixel + link tracking | `track-open`, `track-click`, `_shared/tracking-links.ts` |
| R2.4 Polling de resposta → pausar sequência | ver C4 |
| R2.7 SPF/DKIM/DMARC + warmup | ver C7 |
| R3.1 `deals` (stage/value/close_date/owner) + Kanban | `20260422202642:25-40` (`stage_id`, `value`, `expected_close_date`, `user_id`) + `DealsView` |
| Q2 Audit trigger genérico | `log_audit_event_safe` |
| Q3 Field-level history | ver J11 |
| Q4 Bulk import CSV + dedup | ver J9 (sem UI de mapeamento manual) |
| Q5 API key + REST mínimo | `public-api` GET/POST `/companies` |
| Q7 2FA TOTP | ver R1.4 |
| Q8 Status page | ver J1 (própria, não Better Stack) |
| Q9 Changelog | ver J2 |
| Q10 Rate limit server-side | `check_api_key_rate_limit`, `auth-rate-limit` (em Postgres, não em KV) |
| P2 CNAE | `cnpj-enrich/index.ts:100-104` |
| P4 IA generativa (Gemini via Lovable AI Gateway) | `lead-score-ai:135`, `conversation-intel:101` (`google/gemini-2.5-flash`) |
| P5 Time-to-value (PWA + onboarding guiado) | `OnboardingTour`, modo demo |
