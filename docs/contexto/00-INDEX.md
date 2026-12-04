# CONTEXTO PARA AGENTES DE IA — ÍNDICE ÚNICO

> Gerado automaticamente por indice.py · 2026-12-04 10:42 UTC · HEAD `9c2d362bfb` · Não edite à mão.

Um sistema, três fontes de verdade, três produtores independentes. **Leia este arquivo e vá direto à fonte certa.** Cada fato tem um dono: se duas fontes discordarem, vale o dono.

## Onde está cada coisa

| Preciso de… | Fonte (dona do fato) | Onde ler | Estado |
|---|---|---|---|
| Regras que não podem ser quebradas: RLS por operação, estados e transições, validações, fórmulas, prazos, erros de negócio, testes como especificação, inconsistências código×schema (NÃO VERIFICADO) e regras humanas (`manual/`) | **regras de negócio** | `docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md` | ok · 1 min atrás |
| Tabelas, colunas, RLS/políticas, funções, triggers, cron, storage, lints — **como está em produção agora** | **banco real** | `docs/contexto/supabase/README.md` | parcial · 12h atrás · ⚠️ 1 erro(s) de coleta no manifest (erros); 1 seção(ões) com erro em errors.md; desatualizado há 12h36 |
| Rotas, telas, módulos, hooks, edge functions, grafo de dependências, testes, scripts, convenções | **código** | `docs/contexto/codigo/INDEX.md` | ok · 0 min atrás |

## Ordem de leitura antes de qualquer tarefa ou planejamento

1. **regras de negócio** — Qualquer mudança de comportamento · Antes de criar status/valor/validação · Antes de planejar.
2. **banco real** — Vou tocar tabela/coluna/política/função SQL · Quero saber se algo existe de verdade no banco.
3. **código** — Vou mexer em tela/rota/hook/edge · Preciso saber onde uma coisa vive e quem a usa.

## Regras do protocolo

- Tabela/coluna/política existe? → **banco real**. Migrations do repo são histórico, não estado.
- Onde fica, quem chama, o que importa o quê? → **código**.
- Pode fazer isso? Qual estado vem depois? Qual o limite? → **regras de negócio** (inclui `manual/`, escrito por humanos, prioridade máxima).
- Item listado como **NÃO VERIFICADO** ou **inconsistência** em qualquer fonte: confirme na fonte dona antes de assumir.
- Nada aqui é editado à mão. Para registrar uma regra que só o negócio sabe, escreva em `manual/` da fonte de regras.

<details><summary>Arquivos de <b>banco real</b> (`docs/contexto/supabase/`)</summary>

- `docs/contexto/supabase/CHANGELOG.md`
- `docs/contexto/supabase/README.md`
- `docs/contexto/supabase/auth.md`
- `docs/contexto/supabase/cron-runs.md`
- `docs/contexto/supabase/cron.md`
- `docs/contexto/supabase/edge-functions.md`
- `docs/contexto/supabase/errors.md`
- `docs/contexto/supabase/extensions.md`
- `docs/contexto/supabase/foreign-servers.md`
- `docs/contexto/supabase/functions.md`
- `docs/contexto/supabase/grants.md`
- `docs/contexto/supabase/indexes.md`
- `docs/contexto/supabase/lints.md`
- `docs/contexto/supabase/manifest.json`
- `docs/contexto/supabase/migrations.md`
- `docs/contexto/supabase/policies.md`
- `docs/contexto/supabase/project-config.md`
- `docs/contexto/supabase/queues.md`
- `docs/contexto/supabase/realtime.md`
- `docs/contexto/supabase/relationships.md`
- `docs/contexto/supabase/roles.md`
- `docs/contexto/supabase/schemas.md`
- `docs/contexto/supabase/sequences.md`
- `docs/contexto/supabase/snapshot.json`
- `docs/contexto/supabase/stats.json`
- `docs/contexto/supabase/stats.md`
- `docs/contexto/supabase/storage.md`
- `docs/contexto/supabase/tables.md`
- `docs/contexto/supabase/tables/_supabase_internal_triggers.md`
- `docs/contexto/supabase/tables/mcp_audit_test/t1.md`
- `docs/contexto/supabase/tables/public/account_deletion_requests.md`
- `docs/contexto/supabase/tables/public/agent_chat_messages.md`
- `docs/contexto/supabase/tables/public/api_keys.md`
- `docs/contexto/supabase/tables/public/api_latency_alert_history.md`
- `docs/contexto/supabase/tables/public/api_latency_alert_settings.md`
- `docs/contexto/supabase/tables/public/api_latency_snapshots.md`
- `docs/contexto/supabase/tables/public/api_org_rate_limits.md`
- `docs/contexto/supabase/tables/public/api_rate_limits.md`
- `docs/contexto/supabase/tables/public/api_request_logs.md`
- `docs/contexto/supabase/tables/public/apollo_rate_state.md`
- `docs/contexto/supabase/tables/public/apollo_search_cache.md`
- `docs/contexto/supabase/tables/public/audit_logs.md`
- `docs/contexto/supabase/tables/public/auth_rate_limits.md`
- `docs/contexto/supabase/tables/public/automation_alerts.md`
- `docs/contexto/supabase/tables/public/automation_execution_logs.md`
- `docs/contexto/supabase/tables/public/automation_steps.md`
- `docs/contexto/supabase/tables/public/bulk_imports.md`
- `docs/contexto/supabase/tables/public/campaign_events.md`
- `docs/contexto/supabase/tables/public/campaign_messages.md`
- `docs/contexto/supabase/tables/public/campaign_recipients.md`
- `docs/contexto/supabase/tables/public/campaign_replies.md`
- `docs/contexto/supabase/tables/public/campaign_warmup_state.md`
- `docs/contexto/supabase/tables/public/campaigns.md`
- `docs/contexto/supabase/tables/public/changelog_entries.md`
- `docs/contexto/supabase/tables/public/circuit_breaker_alert_history.md`
- `docs/contexto/supabase/tables/public/circuit_breaker_alert_settings.md`
- `docs/contexto/supabase/tables/public/circuit_breaker_snapshots.md`
- `docs/contexto/supabase/tables/public/circuit_breakers.md`
- `docs/contexto/supabase/tables/public/client_error_reports.md`
- `docs/contexto/supabase/tables/public/cnpj_enrich_cache.md`
- `docs/contexto/supabase/tables/public/cnpj_enrich_queue.md`
- `docs/contexto/supabase/tables/public/cnpj_enrich_rate_state.md`
- `docs/contexto/supabase/tables/public/companies.md`
- `docs/contexto/supabase/tables/public/company_reviews.md`
- `docs/contexto/supabase/tables/public/cron_http_archive.md`
- `docs/contexto/supabase/tables/public/cron_job_esperado.md`
- `docs/contexto/supabase/tables/public/dashboard_layouts.md`
- `docs/contexto/supabase/tables/public/data_subject_requests.md`
- `docs/contexto/supabase/tables/public/db_health_snapshots.md`
- `docs/contexto/supabase/tables/public/deal_activities.md`
- `docs/contexto/supabase/tables/public/deal_lost_reasons.md`
- `docs/contexto/supabase/tables/public/deal_predictions.md`
- `docs/contexto/supabase/tables/public/deal_stages.md`
- `docs/contexto/supabase/tables/public/deal_tasks.md`
- `docs/contexto/supabase/tables/public/deals.md`
- `docs/contexto/supabase/tables/public/dlq_alert_history.md`
- `docs/contexto/supabase/tables/public/dlq_alert_settings.md`
- `docs/contexto/supabase/tables/public/dlq_health_snapshots.md`
- `docs/contexto/supabase/tables/public/email_accounts.md`
- `docs/contexto/supabase/tables/public/email_suppressions.md`
- … +83

</details>

<details><summary>Arquivos de <b>código</b> (`docs/contexto/codigo/`)</summary>

- `docs/contexto/codigo/GRAPH_REPORT.md`
- `docs/contexto/codigo/INDEX.md`
- `docs/contexto/codigo/banco.json`
- `docs/contexto/codigo/baseline.json`
- `docs/contexto/codigo/componentes.json`
- `docs/contexto/codigo/convencoes.json`
- `docs/contexto/codigo/edge-functions.json`
- `docs/contexto/codigo/ferramentas.json`
- `docs/contexto/codigo/grafo-arestas.json`
- `docs/contexto/codigo/grafo-graphify.json`
- `docs/contexto/codigo/grafo.json`
- `docs/contexto/codigo/hooks.json`
- `docs/contexto/codigo/logica.json`
- `docs/contexto/codigo/manifest.json`
- `docs/contexto/codigo/modulos.json`
- `docs/contexto/codigo/rotas.json`
- `docs/contexto/codigo/scripts.json`
- `docs/contexto/codigo/testes.json`

</details>

<details><summary>Arquivos de <b>regras de negócio</b> (`docs/contexto/regras/`)</summary>

- `docs/contexto/regras/07-REGRAS-DE-NEGOCIO.md`
- `docs/contexto/regras/10-ACESSO-E-SEGURANCA.md`
- `docs/contexto/regras/11-GLOSSARIO-E-LACUNAS.md`
- `docs/contexto/regras/context.json`
- `docs/contexto/regras/manifest.json`
- `docs/contexto/regras/manual/README.md`

</details>
