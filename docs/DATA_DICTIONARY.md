# Dicionário de Dados — negócio → tabela

**Medido em produção em 2026-12-12 01:00 UTC** (retrato mais recente em "Retrato de 2026-01-02", ao final) (Management API, projeto
`pttzwlbidamibjssqiqb`): **135 tabelas** em `public`, **1.643 colunas**,
**135/135 com RLS habilitado**, 129 com pelo menos uma policy e 7 tabelas
`service_role`-only (sem policy, nega tudo para `anon`/`authenticated`:
`cron_http_archive`, `cron_job_esperado`, `health_checks`, `oauth_state_nonces`,
`qa_ingest_tokens`, `cnpj_enrich_cache`, `cnpj_enrich_rate_state`). Além das
tabelas existem **11 views** de leitura (5 de negócio +
6 de saúde/segurança: `oracle_v2_health`, `sales_goal_progress`,
`v_extensions_audit`, `v_lusha_cache_stats`, `v_lux_enrichment_health`,
`v_sec_definer_anon_grants`). Políticas: **345** policies em `public`; cron:
**51 jobs ativos**.

Este documento responde **"onde está o dado de negócio X?"**. Colunas, tipos, PK
e FK de cada tabela vivem em [schema-tabelas-principais.md](./schema-tabelas-principais.md);
regras de negócio, em [contexto/regras/](./contexto/regras/); inventário de
runtime, em [estado/03-dados-e-runtime.md](./estado/03-dados-e-runtime.md).

Coluna **Tela** = o dado aparece em alguma tela/hook do app (`src/`). `—` =
consumido só por edge function, cron ou RPC.

---

## 1. Organização, usuários e permissões

| Tabela | O que guarda | Tela |
|---|---|---|
| `organizations` | O tenant. Toda tabela de negócio aponta para cá por `organization_id`. Tem `slug` (usado na URL/status page), `owner_id`, `ip_allowlist_enabled` + `last_known_ip` (restrição de acesso por IP). | Sim |
| `organization_members` | Quem pertence a qual organização e com qual papel (`admin`, `sdr`, `viewer` — enum `app_role`). | Sim |
| `organization_invites` | Convite por token, com papel, validade (7 dias) e revogação. | Sim |
| `profiles` | Dados do usuário logado (nome, avatar) espelhando `auth.users`. | Sim |
| `user_roles` | Papel global do usuário, separado do papel por organização. | — |
| `role_permissions` | Matriz papel × permissão que a UI de administração lê para decidir o que mostrar. | Sim |
| `ip_allowlist` | Faixas de IP liberadas por organização (complementa `organizations.ip_allowlist_enabled`). | Sim |
| `account_deletion_requests` | Pedido de exclusão de conta (LGPD, direito ao esquecimento) e seu estado. | — |
| `data_subject_requests` | Pedidos de titular de dados (acesso, correção, exclusão) com rastro de atendimento. | — |

## 2. CRM — empresas, pessoas, negócios

| Tabela | O que guarda | Tela |
|---|---|---|
| `companies` | A empresa prospectada: razão social, domínio, porte, localização, score, origem (`name_source`), `place_id` do Google. É o núcleo do CRM. | Sim |
| `company_reviews` | Avaliações públicas do Google coletadas para a empresa (usadas no diagnóstico de reputação). | Sim |
| `company_score_history` | Série histórica do score da empresa (para ver evolução, não só o valor atual). | Sim |
| `company_lifecycle_history` | Mudanças de estágio de vida da empresa (lead → cliente → inativo), com autor e data. | Sim |
| `stakeholders` | Pessoas de contato dentro da empresa (cargo, e-mail, telefone, LinkedIn), inclusive as descobertas pela Lusha. | Sim |
| `deals` | O negócio/oportunidade: valor, estágio, previsão de fechamento, dono. | Sim |
| `deal_stages` | Cadastro dos estágios do funil (nome, ordem, se é ganho/perdido). | Sim |
| `deal_tasks` | Tarefas ligadas a um negócio: responsável, prazo, recorrência, lembrete. Cron `notificar-tarefas-5min` dispara as notificações. | Sim |
| `deal_activities` | Histórico de interações do negócio (ligação, e-mail, reunião, nota). | Sim |
| `deal_lost_reasons` | Motivos padronizados de perda, para análise de win/loss. | Sim |
| `deal_predictions` | Probabilidade de fechamento calculada por modelo, por negócio. | Sim |
| `lead_scores` | Score de propensão por lead/empresa. | Sim |
| `next_best_actions` | Próxima ação sugerida por lead (gerada por heurística/modelo, consumida pelo painel). | — |
| `intent_signals` | Sinais de intenção de compra detectados (contratação, expansão, tecnologia). | Sim |
| `sales_goals` | Metas de venda por período e responsável (base da view `sales_goals_detailed`). | Sim |
| `satisfaction_surveys` / `satisfaction_responses` | Pesquisa de satisfação/NPS e as respostas (base da view `satisfaction_stats`). | Sim |
| `bulk_imports` | Importação em lote de empresas/contatos: arquivo, progresso, erros por linha. | Sim |

## 3. Raspagem de dados (Google Maps, Instagram, web)

| Tabela | O que guarda | Tela |
|---|---|---|
| `scrape_jobs` | Um job de coleta (critério ICP, quantidade alvo, status — enum `scrape_job_status`). | Sim |
| `scrape_queue` | Fila de execução do job, item a item, com tentativa e agendamento. | Sim |
| `scrape_results` | Resultado bruto de cada item coletado, antes de virar `companies`. | Sim |
| `scrape_dead_letter` | Itens que esgotaram tentativas; ninguém reprocessa sozinho. | Sim |
| `scrape_worker_state` | Estado interno do worker (última passada, lock) para não rodar duas vezes. | — |
| `instagram_scrape_queue` / `instagram_scrape_results` / `instagram_scrape_dead_letter` | Mesmo trio, para coleta de Instagram. | Sim |
| `web_scrape_queue` / `web_scrape_results` / `web_scrape_dead_letter` | Mesmo trio, para raspagem de sites (Firecrawl/robots). | Sim |
| `org_proxies` | Proxy por organização, com saúde e rotação — sem proxy válido a raspagem para. | Sim |
| `org_scrape_rate_limits` | Limite de requisições de raspagem por organização/janela. | Sim |
| `places_api_usage` | Consumo da API do Google Places (custo por organização). | Sim |
| `robots_cache` | Cache de `robots.txt` por domínio. | — |
| `job_exports` | Exportações de resultado de job (arquivo gerado, validade, link). | Sim |

## 4. Oráculo / Lusha (enriquecimento de contatos)

| Tabela | O que guarda | Tela |
|---|---|---|
| `lusha_contacts` | Contato enriquecido pela Lusha (e-mail, telefone, cargo) vinculado a empresa e/ou stakeholder. | Sim |
| `lusha_search_sessions` | Uma sessão de busca no Oráculo: filtros usados, resultado, custo. | Sim |
| `lusha_dm_search_history` | Buscas de decision makers — quem procurou, quais domínios, quantos voltaram. | Sim |
| `lusha_credit_usage_log` | **Todo** consumo de crédito Lusha (`operation`, `credits_charged`, `records_returned`, `success`, `error_code`). É a fonte do teto por organização (`org_credit_budgets` + `_org_credit_used`). | Sim |
| `org_credit_budgets` | Teto de créditos por organização e provider; ausência de linha = sem teto. | — |
| `oracle_rate_limits` | Controle de ritmo das chamadas ao provider de enriquecimento. | — |
| `apollo_search_cache` / `apollo_rate_state` | Cache de busca e estado de rate limit do Apollo. | — |

## 5. Campanhas, e-mail e prospecção ativa

| Tabela | O que guarda | Tela |
|---|---|---|
| `campaigns` | Campanha de prospecção (status, janela de envio, template, conta remetente). | Sim |
| `campaign_recipients` | Quem entra na campanha e em que estado (elegível, enviado, respondido, suprimido). | Sim |
| `campaign_messages` | Cada mensagem a enviar/enviada, com `scheduled_at` e estado — a fila real de envio. | Sim |
| `campaign_events` | Eventos de engajamento da mensagem (abertura, clique, bounce). | Sim |
| `campaign_replies` | Respostas recebidas, classificadas (interessado, não agora, não perturbe). | Sim |
| `campaign_meetings` | Reuniões geradas a partir de resposta de campanha. | — |
| `campaign_warmup_state` | Estado de aquecimento do domínio/conta (volume crescente por dia). | — |
| `email_accounts` | Contas de e-mail conectadas (SMTP/IMAP/OAuth), com credencial e saúde. | Sim |
| `email_templates` | Templates de e-mail reutilizáveis (base da view `email_template_stats`). | Sim |
| `email_suppressions` | Lista de não-contatar (bounce, reclamação, opt-out) — protege entregabilidade. | Sim |
| `email_sync_log` | Sincronização de caixa (última passada por conta, erros). | Sim |
| `warmup_profiles` | Perfis de aquecimento aplicados às contas. | Sim |

## 6. Automação e workflows

| Tabela | O que guarda | Tela |
|---|---|---|
| `workflows` | Definição de automação (gatilho, condições, passos). | Sim |
| `workflow_runs` | Cada execução de workflow, com status e resultado. | Sim |
| `workflow_run_events` | Eventos dentro de uma execução (passo a passo), para depurar. | — |
| `automation_steps` | Passos configurados de uma automação (ação, ordem, parâmetros). | Sim |
| `automation_execution_logs` | Log de execução por passo. | Sim |
| `automation_alerts` | Alertas de automação que falhou repetidamente. | Sim |

## 7. Integrações, API pública e webhooks

| Tabela | O que guarda | Tela |
|---|---|---|
| `org_integrations` | Integração por organização (provider, estado, credencial referenciada). | Sim |
| `api_keys` | Chaves da API pública (hash, escopo, última utilização, revogação). | Sim |
| `webhooks` | Endpoints de webhook por organização (URL, secret, eventos assinados). | Sim |
| `webhook_deliveries` | Cada tentativa de entrega, com resposta e retry. | Sim |
| `api_request_logs` | Log de requisição da API pública (rota, status, latência, org). | — |
| `idempotency_keys` | Chaves de idempotência para não duplicar operação repetida. | — |
| `oauth_state_nonces` | Nonce do fluxo OAuth (anti-CSRF), curta duração. | — |
| `oauth_sandbox_snapshots` | Snapshot de configuração de OAuth para testes. | Sim |
| `mirror_origins` / `mirror_suppliers` / `mirror_carriers` / `mirror_contacts` / `mirror_employees` | Espelho do ERP (origens, fornecedores, transportadoras, contatos, colaboradores) sincronizado pelo cron `sync-espelho-6h`. | Sim |
| `cnpj_enrich_queue` / `cnpj_enrich_cache` / `cnpj_enrich_rate_state` | Fila, cache e rate limit do enriquecimento de CNPJ (Receita). | Sim (fila) |
| `ipc_config` | Critérios de ICP (segmento, porte, região) usados na raspagem. **0 linhas em produção**: a tela existe e nunca gravou — ver §12. | Sim |

## 8. Observabilidade, saúde e alertas

| Tabela | O que guarda | Tela |
|---|---|---|
| `audit_logs` | Trilha de auditoria (`create/update/delete/execute`, antes/depois em JSONB, `trace_id`). | Sim |
| `client_error_reports` | Erro capturado no navegador do usuário. | — |
| `notifications` | **Canal de alerta interno**: `type` (`system`, `signal`, `task`…), título, mensagem, `metadata`, destinatário. Todo alerta das edge functions cai aqui. | Sim |
| `health_checks` | Último estado por serviço (`status`, `latency_ms`) — público por design (monitor externo). | — |
| `db_health_snapshots` | Snapshot periódico do banco (conexões, tamanho, locks) a cada 5 min. | Sim |
| `api_latency_snapshots` | Latência p50/p95/p99 e taxa de erro por rota a cada 15 min. | — |
| `dlq_health_snapshots` / `pg_net_health_snapshots` | Saúde da DLQ e do `pg_net` (envio HTTP dos crons). | Sim |
| `circuit_breakers` | Estado por serviço externo (`closed`/`open`/`half_open`, falhas, threshold). | Sim |
| `circuit_breaker_snapshots` / `circuit_breaker_alert_settings` / `circuit_breaker_alert_history` | Histórico, limiares e alertas já emitidos dos disjuntores. | Sim |
| `api_latency_alert_settings` / `api_latency_alert_history` | Limiares de p95/erro por organização e alertas emitidos. | Sim |
| `dlq_alert_settings` / `dlq_alert_history` | Limiares e histórico de alerta de DLQ. | Sim |
| `reaper_alert_settings` / `reaper_alert_history` | Limiares e histórico de alerta de fila parada. | Sim |
| `sla_alert_settings` / `sla_alert_history` / `sla_snapshots` / `sla_autotune_runs` | SLO de fila: limiares, violações, snapshots e ajuste automático. | Sim |
| `queue_sla_defaults` / `queue_sla_history` | SLO padrão por fila e sua evolução. | Sim |
| `org_violation_alert_settings` / `org_violation_alerts` | Detecção de acesso cross-org: limiar e ocorrências. | Sim |
| `vault_cookie_snapshots` / `vault_cookie_alert_history` | Validade das credenciais guardadas no Vault e alertas de vencimento. | Sim |
| `incidents` | Incidente publicado (título, impacto, status, componentes, `postmortem`, `is_public`) — alimenta `/status`. | Sim |
| `changelog_entries` | Novidades do produto mostradas no app. | Sim |
| `feature_flags` | Liga/desliga funcionalidade por organização (ou global). | Sim |
| `dashboard_layouts` | Layout personalizado do dashboard por usuário. | Sim |
| `scheduled_reports` / `scheduled_report_runs` | Relatório agendado (frequência, destinatários) e cada execução. | Sim |
| `partition_policies` / `partition_advisories` | Política de particionamento das tabelas grandes e avisos de partição faltando. | Sim |
| `retry_policy_advisories` / `org_retry_policies` | Sugestão e configuração de política de retry por organização. | Sim (advisories) |
| `cron_job_esperado` | Quais jobs **deveriam** existir — `verificar_crons_parados()` compara com `cron.job`. | — |
| `cron_http_archive` | Arquivo das respostas HTTP dos crons (retenção curta). | — |
| `api_rate_limits` / `api_org_rate_limits` / `org_function_rate_limits` / `auth_rate_limits` | Contadores de rate limit por rota, organização, function e login. | — |
| `pii_redaction_rules` | Regras de mascaramento de PII aplicadas em log/export. | — |
| `agent_chat_messages` | Mensagens do chat de agente dentro do app. | Sim |

## 9. QA e ambiente de teste

| Tabela | O que guarda | Tela |
|---|---|---|
| `qa_test_runs` / `qa_reaper_runs` | Execuções do harness de QA e do reaper durante testes. | Sim |
| `qa_ingest_tokens` | Token de ingestão de resultado de teste (sem policy: só service_role). | — |

## 10. Views de leitura

| View | Entrega |
|---|---|
| `org_leaderboard` | Ranking de desempenho por usuário/organização. |
| `sales_goals_detailed` | Metas com realizado e percentual. |
| `deal_lost_reason_stats` | Distribuição de motivos de perda. |
| `satisfaction_stats` | Agregação de NPS/satisfação. |
| `email_template_stats` | Desempenho por template (enviados, abertos, respostas). |
| `sales_goal_progress` | Progresso de meta (realizado vs alvo) por período. |
| `oracle_v2_health` | Saúde do Oráculo v2: cache, filas e taxa de acerto. |
| `v_lusha_cache_stats` | Aproveitamento do cache Lusha por período. |
| `v_lux_enrichment_health` | Saúde do enriquecimento (origem/falhas por provedor). |
| `v_extensions_audit` | Auditoria de extensões: quais estão fora do schema `extensions`. |
| `v_sec_definer_anon_grants` | Guarda de segurança: funções `SECURITY DEFINER` executáveis por `anon`. |

## 11. Funções de saúde usadas no diagnóstico

| Função | Para que serve |
|---|---|
| `public.system_recovery_health()` | Backlog das filas (`scrape_backlog`, `web_scrape_backlog`, `dlq_web_pending`, `dlq_legacy_pending`) + idade dos snapshots. Usado em [runbooks/INCIDENTE.md](./runbooks/INCIDENTE.md). |
| `public.verificar_crons_parados()` | Compara `cron.job` com `cron_job_esperado` e grava alerta em `notifications`. |
| `public.dlq_health_metrics()` / `dlq_health_trend()` / `dlq_top_reasons()` | Saúde e principais motivos de falha das DLQs. |
| `public.evaluate_api_latency_alerts()` | Avalia p95/erro e grava em `api_latency_alert_history` + `notifications`. |
| `public.evaluate_dlq_alerts()` | Avalia limiares de DLQ. |
| `public._org_credit_used(org, provider)` / `check_org_credit_budget(...)` | Consumo do mês e se a próxima chamada cabe no teto. |

## 12. Lacunas conhecidas do modelo

Registradas aqui porque afetam decisão de negócio, não para serem "resolvidas
silenciosamente":

1. **`ipc_config` com 0 linhas** — a tela de critérios de ICP existe
   (`src/components/lux/ICPConfigView`) e o hook `useICPConfig.ts` carrega, mas
   nenhuma configuração foi salva em produção. Ou o fluxo de salvar nunca
   funcionou, ou ninguém usou. A raspagem cai no critério padrão.
2. **`organizations` sem `plan`/`settings`** — não existe modelo de plano/limite
   comercial na tabela; cobrança por seat não tem onde ser registrada hoje.
3. **Canal externo de alerta ausente** — todo alerta morre em `notifications`;
   ver §3 de [runbooks/INCIDENTE.md](./runbooks/INCIDENTE.md).
4. **Auditoria de tentativa de login** — resolvido por `login_attempts` (migration `20261223190000`):
   a edge `auth-rate-limit` grava a tentativa e `conciliar_tentativas_login()` fecha o resultado pelas
   sessões reais. Erro de senha enviado direto à API de Auth não passa por ali e não fica registrado.
   Não há expurgo: prazo de guarda é decisão do dono.

---

## Retrato de 2026-01-02

Medido no snapshot `docs/contexto/supabase/snapshot.json` (branch `contexto`): **164 tabelas** em
`public`, **1.984 colunas**, **404 policies** cobrindo **145** tabelas e **8 extensões**; são **2.970 testes** em 405 arquivos
cobrindo o acesso a esses dados.
As **19 sem policy** são **7 tabelas `service_role`-only** (`cnpj_enrich_cache`,
`cnpj_enrich_rate_state`, `consentimento_atual`, `cron_http_archive`, `cron_job_esperado`,
`oauth_state_nonces`, `qa_ingest_tokens`, `organizations_deleted_audit`) e **12 views** de leitura
(`oracle_v2_health`, `sales_goal_progress`, `sales_goals_detailed`, `org_leaderboard`,
`email_template_stats`, `satisfaction_stats`, `deal_lost_reason_stats`, `v_extensions_audit`,
`v_lusha_cache_stats`, `v_lux_enrichment_health`, `v_sec_definer_anon_grants`).

### Extensões instaladas

| Extensão | Versão | Esquema | Para que serve aqui |
|---|---:|---|---|
| `pg_cron` | 1.6.4 | `pg_catalog` | agenda os jobs de automação no próprio banco |
| `pg_net` | 0.20.4 | `extensions` | chamadas HTTP a partir do banco (cron → edge function) |
| `pg_stat_statements` | 1.11 | `extensions` | diagnóstico de queries lentas |
| `pg_trgm` | 1.6 | `extensions` | busca por similaridade (nome de empresa/contato) |
| `pgcrypto` | 1.3 | `extensions` | `gen_random_uuid()` e hashes |
| `plpgsql` | 1.0 | `pg_catalog` | linguagem das funções e triggers |
| `supabase_vault` | 0.3.1 | `vault` | guarda segredos usados por funções do banco |
| `uuid-ossp` | 1.1 | `extensions` | geração de UUID v1/v4 |

### Tabelas que entraram depois da medição de 2026-12-12

As 17 abaixo existem no banco mas não estavam descritas acima. Uma linha por tabela:

| Tabela | O que guarda |
|---|---|
| `audit_log_streams` | destinos externos (webhook/SIEM) para onde a auditoria é exportada |
| `audit_log_stream_deliveries` | fila e resultado de cada entrega aos destinos acima |
| `bi_embed_tokens` | tokens de curta duração para embutir painel de BI |
| `consent_records` | histórico de consentimento LGPD por titular (versão e data) |
| `consentimento_atual` | view com o consentimento vigente de cada titular |
| `deal_task_calendar_links` | liga tarefa de negociação ao evento de calendário |
| `enrichment_provider_pricing` | custo por crédito de cada provedor de enriquecimento |
| `enrichment_provider_runs` | execução de cada provedor: linhas, créditos e custo |
| `lead_score_models` | versões do modelo de pontuação de lead, com pesos |
| `message_channels` | canais de mensagem (WhatsApp, e-mail) ligados a cada organização |
| `message_logs` | cada mensagem enviada, com status de entrega |
| `organizations_deleted_audit` | o que existia na organização no momento da exclusão (lixeira) |
| `plans` | planos comerciais e seus limites |
| `public_api_event_stream` | eventos da API pública para integradores externos |
| `push_subscriptions` | inscrições de notificação push do navegador |
| `team_members` | quem pertence a qual time dentro da organização |
| `teams` | times e sua hierarquia |

O esquema completo (coluna, tipo, PK, FK) de todas as 164 está em
[contexto/supabase/](./contexto/supabase/README.md) na branch `contexto`, que é regenerado a cada 10 minutos
e portanto nunca fica velho como este resumo.
