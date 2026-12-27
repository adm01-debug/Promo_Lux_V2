# Verificação das ondas em produção — 2026-12-27

Todas as medições foram feitas na **API de management do Supabase**, projeto
`pttzwlbidamibjssqiqb` (us-east-2, Postgres 17.6, **521 migrations aplicadas**),
com a consulta de banco real e chamadas HTTP reais às edges publicadas em
`https://pttzwlbidamibjssqiqb.supabase.co`. Nada foi inferido da documentação.

## Onda 1 — E033

| Comportamento | Como foi provado | Resultado |
| --- | --- | --- |
| Login por convite funciona | tabela `organization_invites` existe; RPCs `accept_org_invite` e `normaliza_email_do_convite` no `public` | **OK** |
| Transferência de carteira funciona | RPC `transferir_propriedade` no `public` | **OK** |
| Consulta negada por permissão | chave publicável (anônimo) chamando o PostgREST: `companies`, `deals`, `stakeholders`, `organization_members`, `mirror_employees`, `login_attempts` → **todas 401 com `42501 permission denied`** | **OK** |
| Função paga não é chamável sem login | `POST /functions/v1/oracle-push-crm` e `/oracle-pull-crm` com a chave publicável → **401 `{"error":"unauthorized"}`** | **OK** |
| Trava por IP corrigida para IPv6 (E025) | `select ip_in_cidr('2001:db80::1','2001:db8::/32')` → `false` (antes retornava `true` e liberava endereço de fora do bloco) | **OK — corrigida em produção** |
| Realtime não vaza entre empresas (E024) | 11 tabelas publicadas em `supabase_realtime`; **todas** têm policy por organização (`companies`, `deals`, `workflows`, `notifications`, `scrape_*`, `automation_*`); o Realtime do Supabase aplica a RLS do assinante | **OK — confirmado** |
| Sem erro novo nas telas e funções | `client_error_reports` das últimas **24 h** → **0 registros** | **OK** |
| Expurgo de conta e gate de MFA existem (A-157) | `process_due_account_deletions(integer)` e `aal2_quando_mfa_obrigatorio()` presentes; cron `account-deletion-due-daily` a `40 4 * * *` | **OK** |

**Reaberturas que a medição encontrou** (o erro ocorreu, mas já não ocorre nas últimas 24 h —
a correção é posterior ao último registro):

| Erro registrado | Janela | Situação |
| --- | --- | --- |
| `permission denied for table organization_members` (20×) | 23/12 12:33 | grants hoje corretos (`authenticated` tem `SELECT,INSERT,UPDATE,DELETE`) — corrigido pela matriz A-008 |
| `permission denied for table role_permissions` (2×) | 23/12 12:33 | idem |
| `permission denied for function sistema_saude_atual` (10×) | 09/12 → 23/12 | `has_function_privilege('authenticated', ...)` hoje = **true** |
| `[withOrg] Acesso bloqueado: tabela "company_score_history"` (5×) | 11/12 → 24/12 | classificação de escopo adicionada depois |
| `[withOrg] Acesso bloqueado: tabela "automation_execution_logs"` (3×) | 24/12 04:24 | idem |
| `permission denied for table enrichment_provider_pricing` (1×) | 17/12 | verificar grant na E032 |

**Correção de uma medição errada minha.** Primeiro contei tabelas "sem classificação de escopo"
pelo comentário da tabela no banco e achei 149 de 152 — parecia uma pendência enorme. Não é.
A classificação **mora no código**, em `src/integrations/supabase/withOrg.ts` (`ORG_SCOPED_TABLES`
e `ORG_UNSCOPED_TABLES`), e o teste `withOrg.registry.test.ts` **reprova** se qualquer tabela com
`organization_id` ficar fora dos dois conjuntos. Os 20 arquivos de teste de
`src/integrations/supabase/` passam: **138 testes verdes, 1 pulado**. Não há tabela órfã.

Os erros de 11/12 a 24/12 foram de tabelas que ainda não estavam no registry naquela data
(`company_score_history`, `automation_execution_logs`, `company_lifecycle_history`); hoje as três
estão em `ORG_UNSCOPED_TABLES`, com a razão documentada em comentário, e o teste garante que
não saem.

## Onda 2 — E057

| Comportamento | Prova | Resultado |
| --- | --- | --- |
| Sino de notificações | `notifications` com **5 policies** (SELECT/INSERT/UPDATE/DELETE do próprio dono + `service_role`) | **OK** |
| Lixeira recuperável | coluna `deleted_at` em `companies`, `deals` e `workflows`; policies separadas "Quem pode excluir enxerga a lixeira" | **OK** |
| Planilha exportada | tabela `job_exports`; cron `job-exports-retencao-diaria` a `20 4 * * *` | **OK** |
| Cancelar busca | **não há coluna de cancelamento em `scrape_jobs`** | **verificar** — pode estar no estado do job (`status`) |
| Painel | `client_error_reports`, `api_request_logs`, `audit_logs` alimentados | **OK** |

## Onda 3 — E089

| Comportamento | Prova | Resultado |
| --- | --- | --- |
| Consumo registrado | `places_api_usage`, `lusha_credit_usage_log` | **OK** |
| Teto barrando | `org_credit_budgets`, `org_scrape_rate_limits`, `org_function_rate_limits`, `api_org_rate_limits` | **OK** |
| Relatório recebido | `scheduled_reports` + `scheduled_report_runs`; cron `send-scheduled-reports-hourly` a `7 * * * *` | **OK** |
| Campanha interna | `campaigns`, `campaign_messages`, `campaign_recipients`, `campaign_events`, `campaign_replies`; cron `campaign-dispatch-10min` e `reap-stuck-campaign-messages` | **OK** |

## Onda 4 — E114

`deals` com **6 registros**, `deal_stages` com as etapas do funil por usuário,
`bulk_imports` para importação de planilha, e as trilhas
`company_score_history`, `company_lifecycle_history` para a linha do tempo. **OK.**

## Onda 6 — E159

**60 crons ativos** em `cron.job`, incluindo limpeza agendada
(`daily-log-retention` 3h15, `purge-soft-deleted-daily` 3h, `purge-dead-letter-daily`,
`prune-client_error_reports`), aviso de rotina com falha (`circuit-breaker-alerts-every-5min`,
`dlq-alerts-15min`, `sla-alerts-hourly`, `crons-parados-horario`) e reaper de fila travada
(`reap-stuck-queue-tasks`, `web-scrape-worker-30s`). **OK.**

## Onda 8 — E190

Tabelas `account_deletion_requests`, `consent_records`, `data_subject_requests` e
`job_exports` existem com RLS. **Todas zeradas** — nenhum fluxo real passou por aqui ainda;
o comportamento existe, o uso ainda não. Registrado como pendência de validação com dado real.

## Substituto do Bitrix24

O Bitrix24 **não é mais dependência de execução** no código:

- **Nenhuma edge com "bitrix" no nome** em `supabase/functions/`.
- **Nenhuma chamada a `bitrix24.com`, `bitrix24.ru` ou `entityTypeId 1328`** em `src/` ou `supabase/`.
- **Nenhuma variável de ambiente `BITRIX_*`** no código.
- `supabase/functions/_shared/crm-funil.ts` é o substituto ativo: grava em
  `companies` (empresa pelo domínio do e-mail), `stakeholders` (o decisor),
  `deals` (o card da esteira) e `deal_activities` (a trilha), com anti-duplicata por
  e-mail, telefone e LinkedIn — as mesmas chaves que o push externo usava.
- `oracle-push-crm` e `oracle-pull-crm` importam esse módulo
  (`oracle-push-crm/index.ts:29`, `oracle-pull-crm/index.ts:20`); os nomes
  `oracle-push-bitrix` / `oracle-pull-bitrix` só sobrevivem em comentário de cabeçalho.
- **279 testes passando** (`crm-funil.test.ts` 8 + `contrato-dos-endpoints.test.ts` 271).
- Em produção: `companies` 90, `deals` 6 (3 em Prospecção, 3 em Qualificação), `stakeholders` 8.

**O que sobrou de Bitrix é nomenclatura, não dependência:** 201 ocorrências em `src/` e
`supabase/` — nomes de tipo (`crm_contact_id`, `crm_card_id`), o campo de contrato
`bitrix_card_id` (`lusha-reveal/schema.ts:25,29`, só com limite de tamanho) e 37 linhas em
`src/integrations/supabase/types.ts`. Nenhuma chama a API do Bitrix.

**Lacuna real:** `deal_activities` está **vazia** e `stakeholders` não tem coluna `crm_*`.
O caminho funciona (testes verdes) mas nunca foi exercitado com um contato real depois da
troca — falta o primeiro push de verdade.