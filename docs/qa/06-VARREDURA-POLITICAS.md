# Varredura de políticas por papel (etapas 020 e 023)

Gerado em 2026-11-28 a partir das 262 migrations de `supabase/migrations/`.

## Etapa 020 — `has_role` (global) em tabela com `organization_id`

Busca: `has_role\s*\(` em todas as migrations → 72 ocorrências, 18 dentro de
`CREATE POLICY`, em 8 tabelas.

| Tabela                    | Tem `organization_id`? | Políticas com `has_role`                               | Estado                                                                                                                                                                                                                          |
| ------------------------- | ---------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audit_logs`              | sim                    | `Admins view audit logs`                               | **resolvida** — anulada por `20261126000000_audit_logs_escopo_organizacao.sql` (etapa 018, PR #246) e substituída por `Admins view org audit logs`, que usa `has_org_role`                                                      |
| `retry_policy_advisories` | sim                    | `Admins select advisories`, `Admins update advisories` | **resolvidas** — anuladas por `20260721204338_c3449eb5` e substituídas por `Advisories select scoped`, que usa `has_org_role` quando a linha tem organização e `has_role` só para o advisory global (`organization_id IS NULL`) |
| `reaper_alert_settings`   | não                    | `admins read/update reaper settings`                   | manter global: configuração de monitoramento da instalação, sem dado de cliente                                                                                                                                                 |
| `sla_alert_settings`      | não                    | `sla_alert_settings_admin_insert/select/update/delete` | manter global, mesmo motivo                                                                                                                                                                                                     |
| `sla_alert_history`       | não                    | `sla_alert_history_admin_select`                       | manter global, mesmo motivo                                                                                                                                                                                                     |
| `queue_sla_defaults`      | não                    | `queue_sla_defaults_admin_insert/update/delete`        | manter global, mesmo motivo                                                                                                                                                                                                     |
| `queue_sla_history`       | não                    | `queue_sla_history_admin_select`                       | manter global, mesmo motivo                                                                                                                                                                                                     |
| `sla_autotune_runs`       | não                    | `sla_autotune_runs_admin_select`                       | manter global, mesmo motivo                                                                                                                                                                                                     |

**Resultado: nenhuma troca pendente.** As duas tabelas com escopo de organização
já usam `has_org_role`; as seis restantes são tabelas de monitoramento sem
coluna de organização, que a própria etapa classifica como legítimas com papel
global.

## Etapa 023 — `USING (true)` que não é `TO service_role`

Busca: `USING\s*\(\s*true\s*\)` em todas as migrations, excluindo as políticas
declaradas `FOR ALL TO service_role` (padrão correto) e descontando as que foram
anuladas por `DROP POLICY` posterior. Sobraram **4 políticas ativas**.

Antes de classificar, descontei o que a PR #247 já resolveu:
`20261126020000_caches_apollo_cnpj_sem_leitura_authenticated.sql` remove as
quatro leituras `USING (true)` de `apollo_search_cache`, `apollo_rate_state`,
`cnpj_enrich_cache` e `cnpj_enrich_rate_state` — as duas que revelavam
estratégia comercial de um cliente para outro aparecem ali como **removidas**,
não mantidas. Feito o desconto, sobraram 2 políticas ativas:

| Tabela               | Política                    | Contém dado de cliente?                                                                                                | Ação   |
| -------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------ |
| `robots_cache`       | `robots_cache_read_all`     | não — `robots.txt` de domínio público, mesmo conteúdo para todos                                                       | manter |
| `queue_sla_defaults` | `queue_sla_defaults_select` | não — parâmetros de SLA da instalação, lidos pela tela `SlaRecommendationsCard`; a escrita continua restrita a `admin` | manter |

Nenhuma delas permite ver dado de um cliente a partir de outro.

## Conclusão

As etapas 020 e 023 não exigem migration. Este documento é o relatório que a
PR entrega; o progresso foi marcado em `docs/qa/05-PROGRESSO.md`.
