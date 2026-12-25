# Onda 7: Provas automáticas — E166 a E173

Objetivo da onda: as regras que valem dinheiro ou protegem dado têm teste que roda sozinho. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E166 — Testar os fluxos principais com usuário logado

- **Rastreio:** Q04-284
- **Onda / ordem:** onda 7 · depois de E165 · paralelizável com E167–E169
- **Objetivo de negócio:** o caminho do vendedor real é provado a cada mudança.
- **Tipo:** teste · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Q04-284 (`04`): Criar empresa e navegar no Monitoramento com sessão real se pulam sempre no CI, porque E2E_TEST_EMAIL/E2E_TEST_PASSWORD não são passados ao passo (os segredos foram cadastrados (…)
- **Escopo — fazer:**
  1. Criar semente local (organização, admin, vendedor, leitor) para o Supabase do job rls-tests.
  2. Rodar companies-crud e monitoring-navigation apontando o app para o Supabase local com esses usuários.
  3. Acrescentar 1 caso com papel leitor: não vê ações de escrita nem telas de administrador.
- **Escopo — NÃO fazer:** Não passar credencial real para job de PR nem escrever em produção.
- **Arquivos/objetos esperados:** `e2e/companies-crud.spec.ts`, `supabase/functions/rls-tests/index.ts`, `e2e/monitoring-navigation.spec.ts`, `.github/workflows/ci.yml`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Log do job: companies-crud e monitoring-navigation com 0 skipped
  - [ ] npx playwright test e2e/companies-crud.spec.ts com Supabase local → todos passed
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: Q04-284 → resolvido (E166)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E167 — Testar enriquecimento de CNPJ, cookie da Lusha e perfil ideal

- **Rastreio:** Q04-J3, Q04-J4
- **Onda / ordem:** onda 7 · depois de E088 · paralelizável com E165, E166, E168, E169
- **Objetivo de negócio:** regra de crédito e de qualificação não muda sem aviso.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Q04-J3 (`04`): Cenários J3-01, J3-02, J3-04 e J3-07: nada testa que CNPJ repetido usa o cache em vez de pagar de novo, que falha de rede devolve o item à fila, nem que lusha-cookie-health (…) · Q04-J4 (`04`): Cenários J4-06, J4-07 e J4-08: a regra está no banco (gatilho + índice de um perfil ativo por organização e ipc_qualified_threshold), mas nenhum teste protege a troca de perfil, a (…)
- **Escopo — fazer:**
  1. (Q04-J3) Extrair a decisão cache/consulta/retentativa de cnpj-enrich para módulo puro e testar com e sem pontuação, cache vencido e erro de rede.
  2. (Q04-J3) Testar classificação do cookie Lusha (saudável, expirando, vencido, erro) e o status 500.
  3. (Q04-J4) SQL no banco local: ativar o 2º perfil desativa o 1º; o limite da função é o usado por get_dashboard_stats.
  4. (Q04-J4) Teste do front: isQualifiedScore usado por mapa, tabela e relatório, sem número solto.
  5. (Q04-J4) Decidir no teste o comportamento de duas abas: último grava com aviso.
- **Escopo — NÃO fazer:** Não chamar fornecedor real; Não mudar o valor do limite.
- **Arquivos/objetos esperados:** `supabase/functions/cnpj-enrich/index.ts`, `supabase/functions/cnpj-enrich-worker/index.ts`, `supabase/functions/lusha-cookie-health/index.ts`, `src/hooks/useICPConfig.ts`.
- **Checklist de conclusão:**
  - [ ] npx vitest run supabase/functions/cnpj-enrich supabase/functions/lusha-cookie-health → passa
  - [ ] bash do novo guard → exit 0; remover o gatilho no banco local → exit ≠ 0
  - [ ] npx vitest run do teste de limite → passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: Q04-J3, Q04-J4 → resolvido (E167)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E168 — Testar rastreio de abertura, disparo de campanha e entrega de webhook

- **Rastreio:** Q04-J6, Q04-J7
- **Onda / ordem:** onda 7 · depois de E065, E074 · paralelizável com E165–E167, E169
- **Objetivo de negócio:** número de campanha e entrega a terceiros ficam confiáveis.
- **Tipo:** teste · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Q04-J6 (`04`): Cenários J6-03, J6-05, J6-07 e J6-08: nada testa que abrir o e-mail duas vezes conta uma abertura única, que repetição não infla a métrica, que usuário de outra empresa não (…) · Q04-J7 (`04`): Cenários J7-10, J7-11, J7-12 e J7-14: há teste da assinatura, do formato e do intervalo entre tentativas, mas não da decisão do despachante: 400/401/404 desiste na hora, 429 (…)
- **Escopo — fazer:**
  1. (Q04-J6) SQL no banco local: 2 opens → campaigns.opened = 1 e open_count = 2; update completed→active → erro.
  2. (Q04-J6) Teste do portão de campaign-dispatch: sem campaign_id 403, organização alheia 403, papel leitor 403.
  3. (Q04-J7) Extrair a decisão pós-resposta do webhook-dispatcher para módulo puro e testar 200, 400, 401, 404, 410, 429, 500 e tempo esgotado.
  4. (Q04-J7) Testar o portão de organização do reenvio manual.
  5. (Q04-J7) Teste em gmaps-proxy: consulta a org_proxies sempre filtrada pela organização do pedido.
- **Escopo — NÃO fazer:** Duplicidade de envio fica no A-132; Não mexer nos intervalos publicados em docs/webhooks.md.
- **Arquivos/objetos esperados:** `supabase/functions/campaign-dispatch/index.ts`, `supabase/functions/webhook-dispatcher/index.ts`, `supabase/functions/gmaps-proxy/index.ts`.
- **Checklist de conclusão:**
  - [ ] bash do novo guard no banco local → exit 0
  - [ ] npx vitest run supabase/functions/campaign-dispatch → passa
  - [ ] npx vitest run supabase/functions/webhook-dispatcher supabase/functions/gmaps-proxy → passa
  - [ ] Mutação: remover o filtro organization_id de org_proxies → teste vermelho
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: Q04-J6, Q04-J7 → resolvido (E168)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E169 — Testar API pública, lixeira e consulta administrativa

- **Rastreio:** Q04-J8, Q04-J9
- **Onda / ordem:** onda 7 · depois de E007, E149 · paralelizável com E166–E168, E170
- **Objetivo de negócio:** item apagado não vaza pela API.
- **Tipo:** teste · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Q04-J8 (`04`): Cenários J8-07, J8-08, J8-09, J8-10 e J10-01: nada prova que a API pública exclui só para a lixeira, não lista excluídos e devolve tudo da organização (não só do dono da chave). · Q04-J9 (`04`): Cenários J9-11, J9-12, J10-07 e J10-08: não há teste de que run_readonly_query recusa escrita e leitura de credenciais, que a saúde sem credencial não grava nem consulta serviço (…)
- **Escopo — fazer:**
  1. (Q04-J8) SQL no banco local: 2 usuários da mesma organização + 1 item na lixeira → public_api_list devolve os vivos dos dois e nenhum excluído.
  2. (Q04-J8) SQL: excluir empresa esconde os contatos dela; record_org_violation grava 1 linha em audit_logs.
  3. (Q04-J8) Teste de rota: DELETE da API grava deleted_at.
  4. (Q04-J9) SQL no banco local: run_readonly_query aceita SELECT e recusa DELETE, WITH … DELETE, cofre e auth.
  5. (Q04-J9) Teste de health sem credencial: 200 só com status, 0 gravações.
  6. (Q04-J9) SQL: dismiss_retry_advisory grava dismissed_at e recusa quem não é admin.
- **Escopo — NÃO fazer:** Não mudar o contrato da API; Não ampliar o que a consulta administrativa aceita.
- **Arquivos/objetos esperados:** `supabase/functions/mcp-query/index.ts`, `supabase/functions/_shared/__tests__/portao-admin-de-plataforma.test.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] bash do novo guard no banco local → exit 0
  - [ ] npx vitest run supabase/functions/public-api → inclui o caso DELETE reversível
  - [ ] Mutação: tirar `delete` da lista negativa → exit ≠ 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: Q04-J8, Q04-J9 → resolvido (E169)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E170 — Rodar o isolamento com duas empresas reais de teste

- **Rastreio:** R08-62
- **Onda / ordem:** onda 7 · depois de E027, E125 · paralelizável com E169, E171, E172
- **Objetivo de negócio:** a separação entre clientes é provada no sistema real.
- **Tipo:** dado · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D39
- **Contexto mínimo:** R08-62 (`08`): Os 2 casos de isolamento entre dois usuários são pulados porque E2E_USER_A_* e E2E_USER_B_* não estão cadastrados. O rls-tests diário cobre o banco local, não a produção.
- **Escopo — fazer:**
  1. Dono autoriza; criar 2 usuários e 1 organização de teste identificados como E2E.
  2. Cadastrar os 4 segredos no GitHub.
  3. Rodar a CI e conferir que os casos não são mais pulados.
- **Escopo — NÃO fazer:** Não usar conta de pessoa real nem dado de cliente.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `e2e/rls-guarantees.spec.ts`, `.github/workflows/ci.yml`, `.github/workflows/edge-tests-daily.yml`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado e cópia do dado guardada fora do repositório
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Relatório do Playwright de rls-guarantees → 0 skipped
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: R08-62 → resolvido (E170)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** restaurar a cópia guardada antes; reverter a PR não devolve dado · **Se travar:** registrar aqui e parar (regra 11).

### E171 — Automatizar os 20 cenários de maior risco do plano de QA

- **Rastreio:** R08-68, D00-68
- **Onda / ordem:** onda 7 · depois de E166 · paralelizável com E170
- **Objetivo de negócio:** a matriz de testes mostra o que está coberto hoje.
- **Tipo:** teste · **Risco:** R0 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** R08-68 (`08`): A matriz registra 22 cenários executados e 117 só rastreados no código. · D00-68 (`00`): A matriz tem 139 cenários, 22 executados e 117 só rastreados na leitura, e não foi atualizada depois das correções de dezembro.
- **Escopo — fazer:**
  1. (R08-68) Escolher os 20 cenários de maior risco (login, convite, exclusão, exportação, campanha).
  2. (R08-68) Automatizar os que faltam em e2e/.
  3. (R08-68) Marcar o resultado e a data em docs/qa/02-CENARIOS.md.
  4. (D00-68) Acrescentar coluna 'teste hoje' (arquivo ou nenhum) nos 139 cenários.
  5. (D00-68) Recontar o quadro do topo e listar os 10 sem teste de maior impacto para a frente de testes (A-122 a A-134).
- **Escopo — NÃO fazer:** Não executar contra dados de cliente em produção; Não escrever os testes neste item.
- **Arquivos/objetos esperados:** `docs/qa/02-CENARIOS.md`.
- **Checklist de conclusão:**
  - [ ] grep -c 'teste hoje' docs/qa/02-CENARIOS.md -> maior que 0
  - [ ] docs/qa/02-CENARIOS.md → EXECUTADOS ≥ 42
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: D00-68, R08-68 → resolvido (E171)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E172 — Subir o piso de cobertura para o valor medido

- **Rastreio:** Q04-283, R08-64
- **Onda / ordem:** onda 7 · depois de E171 · paralelizável com E170
- **Objetivo de negócio:** a cobertura conquistada não cai.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D40
- **Contexto mínimo:** Q04-283 (`04`): A catraca segue em 58/45/45/55 e o próprio arquivo diz que subir é decisão do dono. Desde então entraram centenas de testes, então o piso já pode estar abaixo do real. · R08-64 (`08`): O piso do CI é 58/55/45/45 e a meta escrita era 70%. Subir é escolha de custo.
- **Escopo — fazer:**
  1. (Q04-283) Rodar npm run test:coverage na main e anotar os 4 números.
  2. (Q04-283) Atualizar vitest.config.ts:23-28 para medido −2 e a nota em docs/agentes/github-ci.md.
  3. (R08-64) Medir a cobertura atual na main.
  4. (R08-64) Subir o piso para o valor medido menos 1 ponto.
- **Escopo — NÃO fazer:** Não criar teste vazio para subir número; Não escrever teste só para número.
- **Arquivos/objetos esperados:** `vitest.config.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] npm run test -- --coverage → verde com o piso novo
  - [ ] npm run test:coverage → exit 0 com os novos limites
  - [ ] Remover um arquivo de teste grande → exit ≠ 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: R08-64, Q04-283 → resolvido (E172)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E173 — Verificar a onda 7 em produção: todas as suítes novas no CI da main

- **Rastreio:** todos os IDs da onda 7: A-124, A-125, Q04-J5, A-126, Q04-J2, A-127, A-129, A-133, I07-37, Q04-284, Q04-J3, Q04-J4, Q04-J6, Q04-J7, Q04-J8, Q04-J9, R08-62, R08-68, D00-68, Q04-283, R08-64
- **Onda / ordem:** onda 7 · depois de E160–E172 · paralelizável com nenhuma
- **Objetivo de negócio:** a onda só fecha quando as regras que valem dinheiro ou protegem dado têm teste que roda sozinho.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs e evidências estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Exercitar em produção, só leitura ou com registro de teste, os comportamentos do título.
  2. Anexar as evidências e listar o que ficou bloqueado e por qual decisão.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Etapas E160–E172: cada uma ✅ concluída ou ⛔ bloqueada com a decisão que falta
  - [ ] Uma evidência de produção por comportamento do título (query, request, run ou captura com data)
  - [ ] Nenhum erro novo dessas telas e funções em `client_error_reports` nas últimas 24 h
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda / reabrir Exxx)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).
