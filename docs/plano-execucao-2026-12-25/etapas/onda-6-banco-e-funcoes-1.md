# Onda 6: Banco e funções do servidor — E139 a E148

Objetivo da onda: o banco recusa dado errado, responde mais rápido e o erro diz o que aconteceu. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E137 --> E139
  E139 --> E140
  E132 --> E141 & E158
  E017 --> E142
  E141 --> E142
  E004 --> E143
  E001 --> E144 & E148
  E014 --> E145
  E106 --> E145
  E144 --> E145
  E145 --> E146
  E142 --> E147
  E143 --> E147
  E020 --> E149
  E130 --> E150
  E150 --> E151
  E151 --> E152
  E152 --> E153 & E155
  E153 --> E154
  E154 --> E156
  E155 --> E156
  E006 --> E157
  subgraph fim [todas as etapas da onda]
    E159
  end
```

### E139 — Copiar os restos de empresas apagadas e registrar a prévia

- **Rastreio:** A-030
- **Onda / ordem:** onda 6 · depois de E137 · paralelizável com E141–E144
- **Objetivo de negócio:** nada é apagado sem cópia e sem número na mão.
- **Tipo:** verificação · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D34
- **Contexto mínimo:** A-030 (`12` §4.2): Abrir o cartão em Configurações, ler a contagem por tabela, clicar em limpar e confirmar que as chaves passaram a validadas. As duas funções e a tela já existem.
- **Escopo — fazer:**
  1. Tirar backup lógico das tabelas que a prévia listar.
  2. Rodar a prévia: select public.restos_de_empresa_apagada() (admin de plataforma) e registrar a contagem por tabela.
- **Escopo — NÃO fazer:** Não apagar linhas de audit_logs: ali só o vínculo quebrado vira NULL.
- **Arquivos/objetos esperados:** `src/components/lux/settings/RestosDeEmpresaApagadaCard.tsx`, `src/components/lux/SettingsView.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Cópia das tabelas da prévia guardada fora do repositório, com contagem por tabela
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
  - [ ] Matriz atualizada: parte desta etapa feita em A-030
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** parar o teste e voltar ao estado anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E140 — Executar a limpeza dos restos de empresas apagadas

- **Rastreio:** A-030
- **Onda / ordem:** onda 6 · depois de E139 · paralelizável com E147, E150–E152
- **Objetivo de negócio:** dado de empresa que saiu deixa de existir no sistema.
- **Tipo:** dado · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D34
- **Contexto mínimo:** A-030 (`12` §4.2): Abrir o cartão em Configurações, ler a contagem por tabela, clicar em limpar e confirmar que as chaves passaram a validadas. As duas funções e a tela já existem.
- **Escopo — fazer:**
  1. Com o sim do dono, executar pelo botão do RestosDeEmpresaApagadaCard (limpar_restos_de_empresa_apagada(true)).
  2. Conferir o retrato seguinte do banco e registrar o resultado em docs/auditoria-planejado/12-auditoria-exaustiva-2026-12-14.md.
- **Escopo — NÃO fazer:** Não apagar linhas de audit_logs: ali só o vínculo quebrado vira NULL.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/components/lux/settings/RestosDeEmpresaApagadaCard.tsx`, `src/components/lux/SettingsView.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado e cópia do dado guardada fora do repositório
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select (public.restos_de_empresa_apagada()->>'restos_totais')::int → 0
  - [ ] select count(*) from pg_constraint where contype='f' and confrelid='public.organizations'::regclass and not convalidated → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-030 → resolvido (E140)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** restaurar a cópia guardada antes; reverter a PR não devolve dado · **Se travar:** registrar aqui e parar (regra 11).

### E141 — Agendar a limpeza dos registros técnicos que crescem sem prazo

- **Rastreio:** A-051, B06-AB9, A-019
- **Onda / ordem:** onda 6 · depois de E132 · paralelizável com E139, E150–E152
- **Objetivo de negócio:** o banco não cresce com registro velho e erro repetido gera aviso.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D35
- **Contexto mínimo:** A-051 (`12` §4.3): Coletor de erros do navegador sem limpeza automática e sem (…) · B06-AB9: detalhe só no item da auditoria (`06`); reconfirmar antes de mexer. · A-019 (`12` §4.1): 26 funções do banco sem nenhum chamador
- **Escopo — fazer:**
  1. (A-051) Migration com cron.schedule('prune-client-error-reports-daily','37 3 * * *', prune_client_error_reports(90)) e linha em cron_job_esperado.
  2. (A-051) Função evaluate_client_error_alerts: aviso 'system' aos admins quando o mesmo fingerprint passar de N em 1 h, com cooldown.
  3. (A-051) Acrescentar o prazo de 90 dias em docs/LGPD-ROPA.md.
  4. (B06-AB9) Migration com prune_public_api_event_stream(30), execução só por service_role, e job diário fora do minuto dos demais.
  5. (B06-AB9) Cadastrar o job em cron_job_esperado e documentar o prazo no openapi da API pública e em docs/LGPD-ROPA.md.
  6. (B06-AB9) Teste no banco efêmero: linha com 31 dias sai, com 29 fica, e o cursor continua crescente.
  7. (A-019) Migration: agendar cleanup_old_idempotency_keys e prune_client_error_reports no pg_cron.
- **Escopo — NÃO fazer:** Não contratar serviço externo de erro nesta etapa; Não encurtar o prazo de audit_logs (5 anos); Não usar DROP ... CASCADE; não remover as de manutenção sem o dono confirmar.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `docs/LGPD-ROPA.md`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select count(*) from cron.job where command like '%prune_client_error_reports%' and active → 1
  - [ ] select count(*) from public.client_error_reports where ocorrido_em < now()-interval '91 days' → 0
  - [ ] select count(*) from public.public_api_event_stream where created_at < now()-interval '31 days' → 0
  - [ ] select count(*) from cron.job where command like '%prune_public_api_event_stream%' and active → 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-051, B06-AB9 → resolvido (E141)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E142 — Apagar funções e visões do banco sem uso

- **Rastreio:** A-019, A-046
- **Onda / ordem:** onda 6 · depois de E017, E141 · paralelizável com E139, E150–E152
- **Objetivo de negócio:** menos superfície para manter e auditar.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D36
- **Contexto mínimo:** A-019 (`12` §4.1): Continuam sem chamador em código, cron, gatilho, policy ou outra função: api_latency_percentiles, audit_stream_set_active, can_access, claim_instagram_tasks (…) · A-046 (`12` §4.2): v_sec_definer_anon_grants é usada pelo CI. oracle_v2_health, v_lusha_cache_stats e v_lux_enrichment_health só aparecem em types.ts e docs.
- **Escopo — fazer:**
  1. (A-019) Confirmar função a função que não há chamada dinâmica e registrar a tabela na descrição da PR.
  2. (A-019) Migration: DROP FUNCTION das demais, sem CASCADE.
  3. (A-019) Regenerar src/integrations/supabase/types.ts.
  4. (A-046) Com o sim, migration com DROP VIEW das 4 e retirada de types.ts, docs/DATA_DICTIONARY.md e scripts/schema-drift-baseline.txt.
- **Escopo — NÃO fazer:** Não usar DROP ... CASCADE; não remover as de manutenção sem o dono confirmar; Não remover v_sec_definer_anon_grants (guarda de CI). A troca de privilégio das visões é do A-028.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/integrations/supabase/types.ts`, `scripts/schema-drift-baseline.txt`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select count(*) from pg_views where schemaname='public' and viewname in ('oracle_v2_health','v_lusha_cache_stats','v_lux_enrichment_health','v_extensions_audit') → 0
  - [ ] Replay de migrations do CI verde após os DROP
  - [ ] SELECT count(*) FROM cron.job WHERE command LIKE '%prune_client_error_reports%' OR command LIKE '%cleanup_old_idempotency_keys%' → 2
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-046, A-019 → resolvido (E142)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E143 — Validar a moeda dos negócios e fechar a lista de origens e categorias

- **Rastreio:** A-038, A-039
- **Onda / ordem:** onda 6 · depois de E004 · paralelizável com E139, E150–E152
- **Objetivo de negócio:** relatório de venda e de origem para de misturar valor desconhecido.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D37
- **Contexto mínimo:** A-038 (`12` §4.2): Rodar a consulta de moedas fora da lista e validar a regra. Só há 6 negócios em produção. · A-039 (`12` §4.2): Sem CHECK em companies.source, stakeholders.role, stakeholders.source, webhook_deliveries.event, email_templates.category, workflow_runs.current_step (…)
- **Escopo — fazer:**
  1. (A-038) Migration que corrige eventual linha fora da lista e executa ALTER TABLE public.deals VALIDATE CONSTRAINT deals_currency_lista.
  2. (A-039) Constante única das origens em src/lib e em supabase/functions/_shared, usada por quem grava.
  3. (A-039) Migration que normaliza os desvios e cria os 3 CHECK com NOT VALID seguido de VALIDATE.
  4. (A-039) COMMENT ON COLUMN nas colunas de texto livre dizendo que são livres de propósito.
- **Escopo — NÃO fazer:** Não ampliar nem reduzir a lista de moedas; Não criar enum do Postgres para origem e não restringir stakeholders.role.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/migrations/20261202060200_deals_currency_lista.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select convalidated from pg_constraint where conname='deals_currency_lista' → true
  - [ ] insert de companies com source='xpto' dentro de transação com ROLLBACK → erro 23514
  - [ ] select count(*) from pg_constraint where contype='c' and conname in ('companies_source_check','stakeholders_source_check','email_templates_category_check') and convalidated → 3
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-038, A-039 → resolvido (E143)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E144 — Retirar índices repetidos e criar os que faltam

- **Rastreio:** A-040
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E139, E147, E153, E154
- **Objetivo de negócio:** gravação mais leve e exclusão mais rápida.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-040 (`12` §4.2): Remover os 4 índices redundantes (idx_auth_rate_limits_identifier, idx_satisfaction_responses_token, idx_api_rate_limits_window, places_api_usage_org_month_idx) e indexar as 11 (…)
- **Escopo — fazer:**
  1. Uma migration com 4 DROP INDEX IF EXISTS e 11 CREATE INDEX IF NOT EXISTS.
  2. Guard em scripts/sql que reprova FK nova em public sem índice.
- **Escopo — NÃO fazer:** Não remover os índices únicos equivalentes nem idx_deal_stages_org/idx_teams_org (o par deles é por expressão, não é duplicata).
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo).
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] retrato seguinte do banco: contagem de fk_without_index em lints.md → 0
  - [ ] select count(*) from pg_indexes where indexname in ('idx_auth_rate_limits_identifier','idx_satisfaction_responses_token','idx_api_rate_limits_window','places_api_usage_org_month_idx') → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-040 → resolvido (E144)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E145 — Reescrever as regras de acesso das 6 tabelas mais lidas e barrar o padrão lento

- **Rastreio:** A-042
- **Onda / ordem:** onda 6 · depois de E014, E106, E144 · paralelizável com E147, E153–E155
- **Objetivo de negócio:** listas grandes abrem mais rápido.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-042 (`12` §4.2): 337 das 404 regras ainda chamam auth.uid()/auth.role() sem (select ...); eram 285 em 12/12. Falta reescrever as tabelas que crescem e impedir que regra nova nasça assim.
- **Escopo — fazer:**
  1. Guard em scripts/check-migrations.sh: policy nova com auth.uid() sem (select auth.uid()) reprova (só versões novas).
  2. Migration 1: companies, stakeholders, deals, scrape_results, audit_logs e notifications, com a mesma expressão embrulhada.
- **Escopo — NÃO fazer:** Não mudar a lógica de nenhuma regra na mesma PR; só o embrulho.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/check-migrations.sh`, `.github/workflows/edge-tests-daily.yml`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Resultado de `EXPLAIN ANALYZE` da listagem antes e depois anexado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-042
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E146 — Reescrever as regras de acesso das demais tabelas

- **Rastreio:** A-042
- **Onda / ordem:** onda 6 · depois de E145 · paralelizável com E147, E153–E155
- **Objetivo de negócio:** o ganho vale para o sistema inteiro.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-042 (`12` §4.2): 337 das 404 regras ainda chamam auth.uid()/auth.role() sem (select ...); eram 285 em 12/12. Falta reescrever as tabelas que crescem e impedir que regra nova nasça assim.
- **Escopo — fazer:**
  1. Migration 2: demais tabelas com organization_id, gerada por script a partir de pg_policies.
  2. Comparar EXPLAIN ANALYZE da listagem de empresas antes e depois e rodar rls-tests.
- **Escopo — NÃO fazer:** Não mudar a lógica de nenhuma regra na mesma PR; só o embrulho.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `.github/workflows/edge-tests-daily.yml`, `supabase/functions/rls-tests/index.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] contagem de policy_auth_fn_not_wrapped em lints.md → 0 (ou só exceções listadas)
  - [ ] job rls-tests do edge-tests-daily.yml → verde
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-042 → resolvido (E146)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E147 — Atualizar os tipos do banco no código e comparar no CI

- **Rastreio:** A-035
- **Onda / ordem:** onda 6 · depois de E142, E143 · paralelizável com E140, E144–E146
- **Objetivo de negócio:** código e banco param de divergir em silêncio.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-035 (`12` §4.2): Faltam 4 tabelas (deal_task_calendar_links, login_attempts, plans, public_api_event_stream) e 9 colunas: companies.hubspot_id/pipedrive_id/salesforce_id.
- **Escopo — fazer:**
  1. Acrescentar em src/integrations/supabase/types.ts as 4 tabelas e as 9 colunas (Row/Insert/Update) e rodar o tsc.
  2. Script de CI só-leitura que compara tabelas e colunas de types.ts com o banco do replay efêmero e reprova diferença.
- **Escopo — NÃO fazer:** Não regerar o arquivo inteiro pelo CLI (reformata tudo e traz graphql_public) nem tipar as 60 funções internas.
- **Arquivos/objetos esperados:** `src/integrations/supabase/types.ts`, `tsconfig.app.json`, `src/integrations/supabase/__tests__/typesCobreRpcs.test.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] comparação types.ts × information_schema do replay: tabelas faltantes → 0; colunas faltantes → 0
  - [ ] npx tsc --noEmit -p tsconfig.app.json → sai 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-035 → resolvido (E147)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E148 — Descrever 3 tabelas e corrigir comentários com letras quebradas

- **Rastreio:** A-170, A-179
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E153–E156
- **Objetivo de negócio:** quem ler o banco e os documentos entende o que está lá.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-170 (`12` §4.10): Das 119 sem descrição restam 3 tabelas: circuit_breaker_snapshots, email_sync_log e org_violation_alerts. · A-179 (`12` §4.10): Restam 6 linhas em 3 arquivos (docs/auth.md também tem). Corrigir o texto e fazer scripts/check-encoding.sh recusar caractere de controle, porque o guard atual só pega acento (…)
- **Escopo — fazer:**
  1. (A-170) Uma migration só com COMMENT ON TABLE das 3 tabelas e COMMENT ON VIEW das 2 visões, em UTF-8.
  2. (A-179) Reescrever as 6 linhas.
  3. (A-179) Estender scripts/check-encoding.sh para falhar com caractere de controle fora de tab e quebra de linha em .md.
- **Escopo — NÃO fazer:** Só COMMENT; nenhuma mudança de estrutura.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `CONTRIBUTING.md`, `README.md`, `AGENTS.md`, `CHANGELOG.md`, `scripts/check-encoding.sh`, `docs/contexto/supabase/tables.md` (na branch `contexto`), `docs/contexto/supabase/views.md` (na branch `contexto`).
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] após o merge: grep -E 'circuit_breaker_snapshots|email_sync_log|org_violation_alerts' docs/contexto/supabase/tables.md -> as 3 com comentário
  - [ ] grep -c $'\xef\xbf\xbd' docs/contexto/supabase/views.md -> 0
  - [ ] grep -rnP '[\x00-\x08\x0B\x0C\x0E-\x1F]' docs CONTRIBUTING.md README.md AGENTS.md CHANGELOG.md --include=*.md -> vazio
  - [ ] bash scripts/check-encoding.sh -> exit 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-170, A-179 → resolvido (E148)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).
