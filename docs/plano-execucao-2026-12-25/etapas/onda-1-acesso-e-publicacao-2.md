# Onda 1: Publicação presa e acesso indevido — E015 a E023

Objetivo da onda: o que já foi corrigido chega à produção e cada pessoa só vê e altera o que é dela. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E015 — Respeitar a empresa ativa em Lusha, mensagens, e-mail em lote, agenda e push

- **Rastreio:** A-017
- **Onda / ordem:** onda 1 · depois de E006 · paralelizável com E007–E010
- **Objetivo de negócio:** quem participa de duas empresas não gasta nem fala em nome da errada.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-017: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Criar _shared/organizacao-ativa.ts: recebe organization_id do corpo, valida o vínculo por is_org_member e só na ausência usa a padrão.
  2. lusha-reveal + LushaIntelligenceView: enviar e respeitar a organização ativa.
  3. message-send, email-writer-bulk, calendar-sync e push-send passam a usar o helper.
  4. Teste que reprova edge nova com default_org_for_current_user fora do helper.
- **Escopo — NÃO fazer:** Não mexer em cobrança de crédito nem em limites por hora.
- **Arquivos/objetos esperados:** `supabase/functions/lusha-reveal/index.ts`, `supabase/functions/message-send/index.ts`, `supabase/functions/email-writer-bulk/index.ts`, `supabase/functions/calendar-sync/index.ts`, `supabase/functions/push-send/index.ts`, `_shared/organizacao-ativa.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] rg -l 'default_org_for_current_user' supabase/functions --glob index.ts → só arquivos liberados pelo teste
  - [ ] lusha-reveal com organization_id alheia → 403
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-017 → resolvido (E015)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E016 — Listar e revogar as funções privilegiadas que só o servidor usa

- **Rastreio:** A-018
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E019, E024, E027, E028
- **Objetivo de negócio:** menos portas do banco abertas a qualquer pessoa logada.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-018: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Gerar a lista das 36 e separar: chamadas com service_role, chamadas com JWT do usuário dentro de edge (ficam) e sem chamador.
  2. Migration: REVOKE EXECUTE FROM authenticated nas que só service_role usa.
- **Escopo — NÃO fazer:** Não revogar função chamada por edge com o JWT do usuário nem por policy (is_org_member, has_role, pode_ver_registro).
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo).
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Tabela das 36 funções com quem chama anexada à PR
  - [ ] `has_function_privilege('authenticated', …)` → false nas revogadas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-018
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E017 — Criar a lista oficial de funções abertas e reprovar o que fugir dela

- **Rastreio:** A-018, A-166
- **Onda / ordem:** onda 1 · depois de E016 · paralelizável com E007, E011, E014, E019
- **Objetivo de negócio:** função nova não nasce aberta sem revisão.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-018: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer. · A-166 (`12` §4.10): O ADR-009 promete lista revisada para anon e para authenticated. Hoje 158 funções privilegiadas são executáveis por usuário logado, o ADR lista 19, e a lista e o guard só olham (…)
- **Escopo — fazer:**
  1. (A-018) Completar scripts/sql/authenticated-required.txt com as que ficam e fazer scripts/check-function-grants.sh falhar em função SECURITY DEFINER nova fora da lista.
  2. (A-018) Revisar por amostragem o portão interno das que ficam.
  3. (A-166) Gerar scripts/sql/security-definer-authenticated-baseline.txt a partir do banco, com uma linha de motivo por função.
  4. (A-166) Estender scripts/check-security-definer.sh para comparar nos dois sentidos também para authenticated.
  5. (A-166) Atualizar o ADR-009 (números, critério, link para as duas listas).
- **Escopo — NÃO fazer:** Não revogar função chamada por edge com o JWT do usuário nem por policy (is_org_member, has_role, pode_ver_registro); Não revogar em massa: 62 nomes são chamados pela tela.
- **Arquivos/objetos esperados:** `scripts/sql/authenticated-required.txt`, `scripts/check-function-grants.sh`, `scripts/check-security-definer.sh`, `scripts/sql/security-definer-authenticated-baseline.txt` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `bash scripts/check-security-definer.sh` → exit 0 no replay
  - [ ] SELECT count(*) FROM pg_proc p WHERE pronamespace='public'::regnamespace AND prosecdef AND prorettype<>'trigger'::regtype AND has_function_privilege('authenticated',oid,'EXECUTE') → ≤ 115
  - [ ] E2E e smoke de produção verdes depois do merge
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-018 → resolvido (E017)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E018 — Revogar as funções que a revisão marcar como sem chamador

- **Rastreio:** A-166
- **Onda / ordem:** onda 1 · depois de E017 · paralelizável com E024, E027–E029
- **Objetivo de negócio:** a revisão prometida no documento vira mudança real.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-166 (`12` §4.10): O ADR-009 promete lista revisada para anon e para authenticated. Hoje 158 funções privilegiadas são executáveis por usuário logado, o ADR lista 19, e a lista e o guard só olham (…)
- **Escopo — fazer:**
  1. Abrir migration separada de REVOKE só para as funções que a revisão marcar sem chamador (cruza com A-018 e A-019).
- **Escopo — NÃO fazer:** Não revogar em massa: 62 nomes são chamados pela tela.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/check-security-definer.sh`, `scripts/sql/security-definer-allowlist.txt`, `scripts/sql/authenticated-required.txt`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] bash scripts/check-security-definer.sh -> exit 0 com 'authenticated' na saída
  - [ ] teste em banco efêmero: criar função SECURITY DEFINER com grant a authenticated fora da lista -> o guard sai com exit 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-166 → resolvido (E018)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E019 — Retirar o caminho antigo de autenticação da API pública

- **Rastreio:** R08-7
- **Onda / ordem:** onda 1 · depois de E006 · paralelizável com E011, E014, E016, E017
- **Objetivo de negócio:** a API tem uma única forma de validar chave.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** R08-7: detalhe só no item da auditoria (`08`); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Remover o ramo legado de public-api: função ausente passa a responder 503.
  2. Ajustar o comentário de extension-ingest/index.ts:62-68.
- **Escopo — NÃO fazer:** Não apagar a função do banco antes de a edge nova estar publicada.
- **Arquivos/objetos esperados:** `supabase/functions/extension-ingest/index.ts`, `supabase/functions/public-api/index.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Com a função nova ausente em teste → 503, nunca caminho antigo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em R08-7
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E020 — Apagar do banco a função antiga de chave de API

- **Rastreio:** R08-7
- **Onda / ordem:** onda 1 · depois de E019 · paralelizável com E027–E030
- **Objetivo de negócio:** não sobra código de autenticação sem uso no banco.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** R08-7: detalhe só no item da auditoria (`08`); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration posterior ao deploy: REVOKE de authenticated e DROP FUNCTION verify_api_key.
  2. Regenerar src/integrations/supabase/types.ts.
- **Escopo — NÃO fazer:** Não apagar a função do banco antes de a edge nova estar publicada.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/integrations/supabase/types.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] rg -n 'rpc\("verify_api_key"' supabase/functions → 0
  - [ ] GET /public-api com chave excluída → 401; com chave válida → 200
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: R08-7 → resolvido (E020)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E021 — Preencher a empresa dona nos registros recuperáveis

- **Rastreio:** A-024
- **Onda / ordem:** onda 1 · depois de E004 · paralelizável com E028–E030, E032
- **Objetivo de negócio:** registro sem dono passa a aparecer para a equipe certa.
- **Tipo:** dado · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-024: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration: preencher pelo vínculo do user_id as recuperáveis.
- **Escopo — NÃO fazer:** Não apagar linhas sem organização; não mexer em audit_logs.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo).
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado e cópia do dado guardada fora do repositório
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Contagem de `organization_id` nulo antes e depois anexada, por tabela
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-024
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** restaurar a cópia guardada antes; reverter a PR não devolve dado · **Se travar:** registrar aqui e parar (regra 11).

### E022 — Proibir registro novo sem empresa dona, com exceções documentadas

- **Rastreio:** A-024
- **Onda / ordem:** onda 1 · depois de E021 · paralelizável com E029, E030, E032
- **Objetivo de negócio:** nenhum dado novo fica órfão.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-024: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Documentar as exceções legítimas em COMMENT ON COLUMN.
  2. Migration: SET NOT NULL em automation_alerts, bulk_imports, dashboard_layouts, deal_predictions, job_exports, lead_scores, lusha_dm_search_history, retry_policy_advisories e scheduled_reports.
  3. Guard que compara as colunas opcionais com a lista de exceções.
- **Escopo — NÃO fazer:** Não apagar linhas sem organização; não mexer em audit_logs.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo).
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] SELECT count(*) FROM information_schema.columns c JOIN information_schema.tables t USING (table_schema,table_name) WHERE table_schema='public' AND table_type='BASE TABLE' AND column_name='organization_id' AND is_nullable='YES' → 7
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-024 → resolvido (E022)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E023 — Converter visões de diagnóstico para o privilégio de quem consulta

- **Rastreio:** A-028, D12-S81-A028
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E030, E032
- **Objetivo de negócio:** o verificador de segurança para de acusar risco alto.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-028 (`12` §4.1): São 5 no lint: v_extensions_audit e v_sec_definer_anon_grants (só ci_guards_ro e service_role leem) e org_leaderboard, sales_goal_progress e sales_goals_detailed (lidas por (…) · D12-S81-A028 (`12` §8.1): docs/prod-readiness.md é retrato de 14/11 sem aviso de superado e diz que os 2 erros do verificador são falso positivo. Hoje são 5 alertas ALTA de visão com privilégio de dono.
- **Escopo — fazer:**
  1. (A-028) Converter v_extensions_audit e v_sec_definer_anon_grants para security_invoker=true (ou mover para schema interno), conferindo a leitura do ci_guards_ro.
  2. (A-028) Em scripts/supabase_snapshot/snapshot.py, rebaixar a exceção quando a visão filtra por is_org_member e tem comentário declarado.
  3. (A-028) Registrar as 3 exceções e o motivo em docs/prod-readiness.md.
  4. (D12-S81-A028) Pôr cabeçalho de documento histórico e a lista das 5 visões com o veredito do A-028.
- **Escopo — NÃO fazer:** Não pôr security_invoker nas 3 visões de metas sem provar que o nome do colega continua aparecendo.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `docs/prod-readiness.md`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] head -8 docs/prod-readiness.md | grep -ci histórico -> 1
  - [ ] lints.md da coleta seguinte → 0 linhas ALTA view_security_definer
  - [ ] GET /rest/v1/org_leaderboard com usuário sem vínculo → []
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: D12-S81-A028, A-028 → resolvido (E023)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).
