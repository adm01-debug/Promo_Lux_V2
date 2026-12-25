# Onda 5: Publicação, rotinas e credenciais — E123 a E131

Objetivo da onda: o que entra na main é barrado se quebrar, a senha do banco fica restrita e rotina parada avisa alguém. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E123 — Versionar a análise automática de vulnerabilidade

- **Rastreio:** A-139
- **Onda / ordem:** onda 5 · depois de E002 · paralelizável com E118, E121, E132, E133
- **Objetivo de negócio:** falha conhecida no código é apontada antes do merge.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D30
- **Contexto mínimo:** A-139 (`12` §4.8): Não há workflow do CodeQL no repositório: depende da configuração padrão do GitHub, cuja última execução conhecida é de 14/11.
- **Escopo — fazer:**
  1. Dono/admin: desligar o default setup em Settings → Code security.
  2. Criar .github/workflows/codeql.yml com actions fixadas por SHA, linguagens javascript-typescript e actions.
  3. Triar os alertas da primeira execução em issue.
- **Escopo — NÃO fazer:** Não tornar check obrigatório antes de triar os primeiros alertas.
- **Arquivos/objetos esperados:** `.github/workflows/codeql.yml` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] gh api 'repos/adm01-debug/Promo_Lux_V2/code-scanning/analyses?per_page=1' --jq '.[0].created_at' → data de hoje
  - [ ] gh run list --workflow=codeql.yml --limit 1 → success
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-139 → resolvido (E123)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E124 — Reprovar permissão pública indevida e visão insegura na própria PR

- **Rastreio:** A-130, A-123
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E121, E132–E134
- **Objetivo de negócio:** tabela aberta ao público não chega à produção.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D07
- **Contexto mínimo:** A-130: detalhe só no item da auditoria (`12` §4.7); reconfirmar antes de mexer. · A-123 (`12` §4.7): Nenhum passo do CI compara os lints do banco. Hoje são 5 lints ALTA (visões que rodam com privilégio do dono): org_leaderboard, sales_goal_progress, sales_goals_detailed (…)
- **Escopo — fazer:**
  1. (A-130) Em PR que toca supabase/migrations/**, subir a imagem de replay no db-guards, aplicar só as migrations novas da PR e usar esse banco como alvo.
  2. (A-130) Remover continue-on-error dos 3 passos quando o alvo for o replay com a migration da PR.
  3. (A-130) Provar com PR de teste que faz GRANT SELECT TO anon.
  4. (A-123) Criar scripts/sql/check-view-security-definer.sql + scripts/check-view-security-definer.sh, no molde de check-security-definer.sh, com allowlist scripts/sql/view-security-definer-allowlist.txt (5 linhas, cada uma com o motivo).
  5. (A-123) Ligar o passo no job db-guards do ci.yml e no job shadow do db-migrations.yml.
  6. (A-123) Provar por mutação: criar visão sem security_invoker no banco local e ver o passo reprovar.
- **Escopo — NÃO fazer:** Não aplicar migration em produção a partir do CI; Não trocar as 3 visões de meta/ranking para security_invoker (quebra o nome dos colegas); a correção das 2 visões de diagnóstico é do item A-028.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`, `scripts/check-security-definer.sh`, `.github/workflows/db-migrations.yml`, `scripts/sql/check-view-security-definer.sql` (novo, ⚠️ confirmar), `scripts/check-view-security-definer.sh` (novo, ⚠️ confirmar), `scripts/sql/view-security-definer-allowlist.txt` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] bash scripts/check-view-security-definer.sh contra o banco → exit 0 com as 5 da allowlist
  - [ ] Mesma execução com `CREATE VIEW public.zz_teste AS SELECT * FROM companies` no banco local → exit 1 citando zz_teste
  - [ ] PR de teste com `GRANT SELECT ON public.deals TO anon` → `Database Guards` vermelho
  - [ ] grep -c "continue-on-error: " .github/workflows/ci.yml → 0 nos passos de grants
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-123, A-130 → resolvido (E124)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E125 — Rodar o teste de isolamento em toda PR de banco

- **Rastreio:** A-122
- **Onda / ordem:** onda 5 · depois de E115, E124 · paralelizável com E132–E135
- **Objetivo de negócio:** mudança de permissão é testada antes de entrar.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D07
- **Contexto mínimo:** A-122 (`12` §4.7): (1) `E2E (Playwright)` roda 10 de 16 specs mas não é check obrigatório (ruleset exige só 3). (2) Os 2 casos de isolamento em rls-guarantees se pulam por falta de E2E_USER_A/B.
- **Escopo — fazer:**
  1. Fazer o job rls-tests rodar também em pull_request que toque supabase/migrations/** ou supabase/functions/rls-tests/** (edge-tests-daily.yml:16-19,115).
  2. Em e2e/rls-guarantees.spec.ts, exigir pelo menos 1 empresa em cada lado antes de comparar, ou apontar os 2 casos para o Supabase local do job rls-tests.
- **Escopo — NÃO fazer:** Não usar dado nem usuário real de cliente nos testes; não criar organização de teste em produção sem o dono pedir.
- **Arquivos/objetos esperados:** `.github/workflows/edge-tests-daily.yml`, `e2e/rls-guarantees.spec.ts`, `supabase/functions/rls-tests/index.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] PR de teste que remove uma policy de companies → job vermelho
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Matriz atualizada: parte desta etapa feita em A-122
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E126 — Tornar o teste de ponta a ponta obrigatório para o merge

- **Rastreio:** A-122
- **Onda / ordem:** onda 5 · depois de E125 · paralelizável com E133–E136
- **Objetivo de negócio:** tela quebrada não entra na main.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D07
- **Contexto mínimo:** A-122 (`12` §4.7): (1) `E2E (Playwright)` roda 10 de 16 specs mas não é check obrigatório (ruleset exige só 3). (2) Os 2 casos de isolamento em rls-guarantees se pulam por falta de E2E_USER_A/B.
- **Escopo — fazer:**
  1. Medir 10 execuções seguidas do job E2E na main e corrigir instabilidade.
  2. Dono: incluir `E2E (Playwright)` nos checks do ruleset 27261319 e atualizar docs/agentes/github-ci.md.
- **Escopo — NÃO fazer:** Não usar dado nem usuário real de cliente nos testes; não criar organização de teste em produção sem o dono pedir.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`, `e2e/rls-guarantees.spec.ts`, `.github/workflows/edge-tests-daily.yml`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] gh api repos/adm01-debug/Promo_Lux_V2/rulesets/27261319 --jq '.rules[]|select(.type=="required_status_checks").parameters.required_status_checks[].context' → inclui `E2E (Playwright)`
  - [ ] PR de teste que remove uma policy de companies → job rls-tests vermelho
  - [ ] Log do job E2E: 0 'skipped' na suíte rls-guarantees
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-122 → resolvido (E126)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E127 — Exigir a aprovação escolhida pelo dono para banco, CI e publicação

- **Rastreio:** A-136, A-143
- **Onda / ordem:** onda 5 · depois de E002 · paralelizável com E134–E137
- **Objetivo de negócio:** mudança sensível tem um responsável.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D08
- **Contexto mínimo:** A-136 (`12` §4.8): Nada técnico pendente antes da escolha: o ruleset exige 3 checks e 0 aprovações, e a integração Supabase aplica a migration no merge. · A-143 (`12` §4.8): Nada técnico pendente antes da escolha: são 2 chaves do Environment Production.
- **Escopo — fazer:**
  1. (A-136) Dono decide o modelo.
  2. (A-136) Criar .github/CODEOWNERS para supabase/migrations/** e .github/**.
  3. (A-136) Ligar require_code_owner_review no ruleset 27261319.
  4. (A-136) Abrir PR de teste só de docs e PR de teste de migration.
  5. (A-143) Dono: cadastrar 2º revisor no Environment Production.
  6. (A-143) Desligar 'Allow administrators to bypass'.
  7. (A-143) Com o 2º revisor ativo, ligar 'Prevent self-review'.
- **Escopo — NÃO fazer:** Não travar PR comum de tela e documentação; Não ligar a proibição de autoaprovação com um único revisor.
- **Arquivos/objetos esperados:** `AGENTS.md`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] PR só de docs → mergeável sem aprovação
  - [ ] PR com migration sem aprovação → `mergeStateStatus: BLOCKED`
  - [ ] gh api repos/adm01-debug/Promo_Lux_V2/environments/Production --jq '.can_admins_bypass' → false
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-136, A-143 → resolvido (E127)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E128 — Travar a versão da automação de terceiro e desligar o workflow de teste

- **Rastreio:** A-150, A-152
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E135–E137
- **Objetivo de negócio:** código de terceiro não muda sozinho dentro do CI.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-150 (`12` §4.8): Trocar a única referência por tag pelo código fixo já usado nos demais. · A-152 (`12` §4.8): Desativar o workflow id 438316683 (zz-teste-aviso.yml): continua ativo no GitHub e não existe na main.
- **Escopo — fazer:**
  1. (A-150) Trocar a linha 46 pelo SHA com comentário # v7.0.1.
  2. (A-150) Acrescentar guarda no security-scan do ci.yml que reprove `uses:` de terceiro sem SHA de 40 caracteres.
  3. (A-152) gh workflow disable 438316683 (ou PUT /actions/workflows/438316683/disable).
  4. (A-152) Apagar o arquivo da branch em que ele ainda existir.
- **Escopo — NÃO fazer:** Não atualizar versões das ações nesta PR; Não apagar histórico de execuções.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`, `.github/workflows/functions-retirement.yml`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] grep -rnE 'uses: [^.].*@' .github/workflows | grep -vE '@[0-9a-f]{40}' → vazio
  - [ ] gh api repos/adm01-debug/Promo_Lux_V2/actions/workflows/438316683 --jq .state → disabled_manually
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-150, A-152 → resolvido (E128)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E129 — Fixar a versão da biblioteca do banco em 5 funções piloto

- **Rastreio:** A-080
- **Onda / ordem:** onda 5 · depois de E006, E115 · paralelizável com E116, E117, E119, E122
- **Objetivo de negócio:** atualização de terceiro não derruba função sem aviso.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D07
- **Contexto mínimo:** A-080 (`12` §4.4): O caminho inexistente saiu e tem guarda. Restam 55 importações `@supabase/supabase-js@2` sem versão fixa, convivendo com 2.45.0 (30), 2.49.4 (2) e 2.120.1 (1).
- **Escopo — fazer:**
  1. Baixar LIMITE_DE_FLUTUANTES para 55 no teste.
  2. Escolher a versão e fixar em um lote piloto de 5 funções de baixo risco, com `deno check` no CI.
- **Escopo — NÃO fazer:** Não editar supabase/functions/mcp/index.ts à mão (arquivo gerado). Não fazer tudo numa PR só.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/__tests__/importacoes-de-edge.test.ts`.
- **Checklist de conclusão:**
  - [ ] `deno check` e testes das 5 funções → passam
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-080
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E130 — Fixar a versão da biblioteca nas demais funções

- **Rastreio:** A-080
- **Onda / ordem:** onda 5 · depois de E129 · paralelizável com E116, E117, E119, E122
- **Objetivo de negócio:** todas as funções usam a mesma versão testada.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D07
- **Contexto mínimo:** A-080 (`12` §4.4): O caminho inexistente saiu e tem guarda. Restam 55 importações `@supabase/supabase-js@2` sem versão fixa, convivendo com 2.45.0 (30), 2.49.4 (2) e 2.120.1 (1).
- **Escopo — fazer:**
  1. Fixar o restante em lotes de até 15 funções e zerar o limite.
- **Escopo — NÃO fazer:** Não editar supabase/functions/mcp/index.ts à mão (arquivo gerado). Não fazer tudo numa PR só.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/__tests__/importacoes-de-edge.test.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n 'supabase-js@2["\x27]' supabase/functions -g '*.ts' -g '!**/__tests__/**' | wc -l -> 0 no fim
  - [ ] npx vitest run supabase/functions/_shared/__tests__/importacoes-de-edge.test.ts -> passa com limite 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-080 → resolvido (E130)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E131 — Tirar o endereço de produção das rotinas agendadas

- **Rastreio:** A-141
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E115, E116, E119, E122
- **Objetivo de negócio:** uma cópia do banco nunca chama a produção.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-141 (`12` §4.8): O problema cresceu: 21 migrations têm o endereço de produção escrito (eram 15) e nenhuma trava impede novas.
- **Escopo — fazer:**
  1. Migration: função public.chamar_edge(nome, corpo) que lê o endereço do Vault e não faz nada se ele não existir; gravar o endereço no Vault de produção.
  2. Migration: reagendar os jobs HTTP usando a função, em lotes, conferindo cron.job antes e depois.
  3. Acrescentar em scripts/check-migrations.sh regra fail_if_new para endereço de produção em cron.
- **Escopo — NÃO fazer:** Não editar migration já aplicada; não mudar horário nem frequência dos jobs.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/check-migrations.sh`, `supabase/migrations/20261214231000_audit_stream_cron.sql`, `supabase/migrations/20261223041000_cron_calendario_bidirecional.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select count(*) from cron.job where command like '%pttzwlbidamibjssqiqb.supabase.co%' → 0
  - [ ] Banco local sem o segredo no Vault: select public.chamar_edge('health','{}') → não gera linha em net.http_request_queue
  - [ ] Migration de teste com o endereço literal → npm run db:lint reprova
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-141 → resolvido (E131)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).
