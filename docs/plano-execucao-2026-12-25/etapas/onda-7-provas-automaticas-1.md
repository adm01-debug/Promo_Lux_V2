# Onda 7: Provas automáticas — E160 a E165

Objetivo da onda: as regras que valem dinheiro ou protegem dado têm teste que roda sozinho. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E124 --> E160 & E161
  E078 --> E162
  E151 --> E162 & E164
  E154 --> E162
  E110 --> E163
  E126 --> E165
  E162 --> E165
  E165 --> E166
  E088 --> E167
  E065 --> E168
  E074 --> E168
  E007 --> E169
  E149 --> E169
  E027 --> E170
  E125 --> E170
  E166 --> E171
  E171 --> E172
  subgraph fim [todas as etapas da onda]
    E173
  end
```

### E160 — Provar no banco a exclusão e a exportação LGPD

- **Rastreio:** A-124
- **Onda / ordem:** onda 7 · depois de E124 · paralelizável com E162–E165
- **Objetivo de negócio:** a promessa de apagar dados tem prova automática.
- **Tipo:** teste · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-124 (`12` §4.7): O front está coberto (useDsar e AccountDeletionPanel). Falta: ligar scripts/sql/check-dsar-erasure.sql no CI (existe e nenhum workflow chama) e testar (…)
- **Escopo — fazer:**
  1. Criar scripts/check-dsar-erasure.sh no molde de check-auth-gates.sh (recusa host remoto) e ligar no job shadow de db-migrations.yml.
  2. Acrescentar ao SQL um cenário de pedido vencido, pedido no prazo e pedido cancelado passando por process_due_account_deletions.
  3. No mesmo job, ligar supabase/tests/status_page_incidente_publico.sql (prova pronta sem executor).
- **Escopo — NÃO fazer:** Não rodar o script contra produção; não mudar o que é apagado (escopo é do A-158).
- **Arquivos/objetos esperados:** `scripts/check-auth-gates.sh`, `.github/workflows/db-migrations.yml`, `supabase/tests/status_page_incidente_publico.sql`, `scripts/check-dsar-erasure.sh` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] SUPABASE_DB_URL=<banco local> bash scripts/check-dsar-erasure.sh → exit 0
  - [ ] grep -c 'check-dsar-erasure' .github/workflows/db-migrations.yml → ≥1
  - [ ] Mutação: comentar o apagamento de stakeholders na função → exit ≠ 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-124 → resolvido (E160)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E161 — Testar ranking, metas e regras do funil no banco

- **Rastreio:** A-125, Q04-J5
- **Onda / ordem:** onda 7 · depois de E124 · paralelizável com E162–E165
- **Objetivo de negócio:** número de venda errado reprova a PR.
- **Tipo:** teste · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-125 (`12` §4.7): Só existe teste da mensagem de erro ao criar meta e do valor padrão do autor. Falta teste do cálculo: mês/trimestre/ano, soma por moeda, negócio perdido ou na lixeira fora da (…) · Q04-J5 (`04`): Cenários J5-02, J5-03, J5-04, J5-05, J5-06, J5-09, J5-10 e J5-15: os gatilhos que gravam a data de fechamento, barram transição inválida e exigem motivo de perda só têm teste da (…)
- **Escopo — fazer:**
  1. (A-125) Extrair a agregação por membro de useLeaderboard para função pura em src/lib e testar 1 e 3 meses, duas moedas e empate.
  2. (A-125) Criar scripts/sql/check-metas-ranking.sql (transação com ROLLBACK): 2 vendedores, BRL e USD, 1 negócio perdido, 1 na lixeira, metas mensal e trimestral, e comparar achieved/pct.
  3. (A-125) Ligar o SQL no job shadow de db-migrations.yml.
  4. (Q04-J5) Criar scripts/sql/check-funil.sql (ROLLBACK): ganhar grava closed_at; ganho→aberto é recusado; perder sem motivo é recusado, também na inserção.
  5. (Q04-J5) No mesmo arquivo: get_dashboard_stats ignora lixeira e vira o dia à meia-noite de São Paulo; compute_deal_prediction e list_next_best_actions devolvem resultado para um funil semeado.
  6. (Q04-J5) Ligar no job shadow de db-migrations.yml.
- **Escopo — NÃO fazer:** Não mudar a regra de negócio das metas nem converter moedas; Metas e ranking ficam no A-125; não alterar regra de transição.
- **Arquivos/objetos esperados:** `.github/workflows/db-migrations.yml`, `src/hooks/useLeaderboard.ts`, `src/hooks/useSalesGoals.ts`, `src/hooks/__tests__/motivoDeFalhaAoCriarMeta.test.ts`, `scripts/sql/check-auth-gates.sql`, `src/lib/__tests__/ranking.test.ts` (novo, ⚠️ confirmar), `scripts/check-metas-ranking.sh` (novo, ⚠️ confirmar), `scripts/sql/check-metas-ranking.sql` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] npx vitest run src/lib/__tests__/ranking.test.ts → todos passam
  - [ ] bash scripts/check-metas-ranking.sh no banco local → exit 0; trocar SUM por COUNT na visão → exit ≠ 0
  - [ ] bash scripts/check-funil.sh no banco local → exit 0
  - [ ] ALTER TABLE deals DISABLE TRIGGER trg_deals_set_closed_at no banco local → exit ≠ 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-125, Q04-J5 → resolvido (E161)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E162 — Testar enfileiramento de Instagram e raspagem, alertas da fila e retentativa

- **Rastreio:** A-126, Q04-J2, A-127
- **Onda / ordem:** onda 7 · depois de E078, E151, E154 · paralelizável com E160, E161, E163, E164
- **Objetivo de negócio:** pedido repetido não gasta duas vezes e o alerta dispara na hora certa.
- **Tipo:** teste · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-126 (`12` §4.7): Falta teste do enfileiramento do Instagram · Q04-J2 (`04`): Enfileiramento de raspagem sem teste de empresa ativa (…) · A-127 (`12` §4.7): Alertas da fila de erros e ajuste de retentativa sem teste
- **Escopo — fazer:**
  1. (A-126) Extrair BodySchema, cálculo de SLA e tratamento do 23505 para supabase/functions/instagram-enqueue/entrada.ts sem mudar comportamento.
  2. (A-126) Criar supabase/functions/instagram-enqueue/__tests__/entrada.test.ts com os 4 casos.
  3. (A-126) Deploy da edge pelo workflow com aprovação.
  4. (Q04-J2) Extrair a resolução de organização usada por web-scrape-enqueue e instagram-enqueue para _shared e testar: ativa válida, de fora (403), sem organização.
  5. (Q04-J2) Testar o pedido repetido (23505 → tarefa existente).
  6. (Q04-J2) Ampliar check-reaper-dlq.sql com entrega de webhook, CNPJ e contato travados.
  7. (A-127) Extrair a decisão de alerta (limite, consecutivas, cooldown) para dlq-alerts/decisao.ts e testar limite, histórico insuficiente, cooldown e fila instagram.
  8. (A-127) Extrair simulate/bootstrapPValue/candidatesFor para retry-policy-tuner/simulacao.ts e testar amostra <50, sem melhora e melhora real com semente fixa.
  9. (A-127) Deploy das 2 edges com aprovação.
- **Escopo — NÃO fazer:** Não alterar preços, limites nem o formato da resposta; Não mudar limites de uso nem prioridade das filas; Não mudar limites nem frequência dos alertas.
- **Arquivos/objetos esperados:** `scripts/check-reaper-dlq.sh`, `scripts/sql/check-reaper-dlq.sql`, `supabase/functions/instagram-enqueue/index.ts`, `supabase/functions/web-scrape-enqueue/index.ts`, `supabase/functions/dlq-alerts/index.ts`, `supabase/functions/instagram-enqueue/entrada.ts` (novo, ⚠️ confirmar), `supabase/functions/instagram-enqueue/__tests__/entrada.test.ts` (novo, ⚠️ confirmar), `dlq-alerts/decisao.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] npx vitest run supabase/functions/instagram-enqueue → passa
  - [ ] Mutação: aceitar limit 100000 no schema → teste vermelho
  - [ ] npx vitest run supabase/functions/dlq-alerts supabase/functions/retry-policy-tuner → passa
  - [ ] Mutação: `>=` por `>` no limite crítico → teste vermelho
  - [ ] npx vitest run supabase/functions/web-scrape-enqueue → passa
  - [ ] bash scripts/check-reaper-dlq.sh no banco local → exit 0 com as 6 filas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-126, A-127, Q04-J2 → resolvido (E162)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E163 — Testar busca e revelação da Lusha com clique real

- **Rastreio:** A-129
- **Onda / ordem:** onda 7 · depois de E110 · paralelizável com E160–E162, E164
- **Objetivo de negócio:** o caminho que gasta crédito é testado como o usuário usa.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-129 (`12` §4.7): e2e/lusha-flows.spec.ts (11 casos) não está na lista do CI, e chama as funções por fetch em vez de clicar em Buscar/Revelar.
- **Escopo — fazer:**
  1. Rodar a suíte localmente e trocar `import.meta` por URL passada como argumento do page.evaluate.
  2. Reescrever 3 casos (buscar, revelar, erro 429) com clique real, usando e2e/helpers/lushaMocks.ts.
  3. Incluir e2e/lusha-flows.spec.ts na lista do job E2E.
- **Escopo — NÃO fazer:** Nunca chamar a Lusha de verdade no CI; sempre com os mocks (zero crédito).
- **Arquivos/objetos esperados:** `e2e/lusha-flows.spec.ts`, `.github/workflows/ci.yml`, `e2e/helpers/lushaMocks.ts`.
- **Checklist de conclusão:**
  - [ ] npx playwright test e2e/lusha-flows.spec.ts → 11 passed, 0 skipped
  - [ ] grep -c '.click(' e2e/lusha-flows.spec.ts → ≥3
  - [ ] grep -c 'lusha-flows' .github/workflows/ci.yml → 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-129 → resolvido (E163)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E164 — Levar 10 testes de funções para a verificação obrigatória

- **Rastreio:** A-133
- **Onda / ordem:** onda 7 · depois de E151 · paralelizável com E160–E163
- **Objetivo de negócio:** teste que existe passa a barrar erro.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-133 (`12` §4.7): Os 11 arquivos do achado já rodam em toda PR. Sobraram 10 arquivos Deno fora de pasta __tests__ (API pública 3, Pipedrive, Salesforce, agenda, formato de webhook, Apify, funil (…)
- **Escopo — fazer:**
  1. Mover os 10 arquivos para __tests__/ e renomear os 4 `_test.ts` para `.test.ts` (o include exige os dois), ajustando os imports relativos; a ponte já cobre as asserções que eles usam.
  2. Trocar a lista fixa da guarda por varredura: todo arquivo com Deno.test( fora de rls-tests tem que casar com o include do vitest.
- **Escopo — NÃO fazer:** Não reescrever os testes; rls-tests continua fora do vitest.
- **Arquivos/objetos esperados:** `supabase/functions/rls-tests/index.ts`, `vitest.config.ts`, `supabase/functions/salesforce-sync/pull-e-vinculo_test.ts`, `supabase/functions/calendar-sync/decisao_test.ts`, `supabase/functions/webhook-dispatcher/payload-do-destino.test.ts`.
- **Checklist de conclusão:**
  - [ ] npx vitest run --project edge → lista os 10 arquivos
  - [ ] Criar um *_test.ts com Deno.test fora de __tests__ → a guarda reprova
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-133 → resolvido (E164)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E165 — Religar 5 suítes de ponta a ponta paradas

- **Rastreio:** I07-37
- **Onda / ordem:** onda 7 · depois de E126, E162 · paralelizável com E160, E161, E167, E168
- **Objetivo de negócio:** fila, Instagram e Oráculo voltam a ser testados.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I07-37 (`07`): dlq-web-smoke, instagram-dlq-replay, instagram-worker-smoke, oracle-decisor-flow e oracle-v2 não têm executor.
- **Escopo — fazer:**
  1. Corrigir a chamada em dlq-web-smoke.spec.ts para a assinatura atual.
  2. Rodar as suítes de fila e Instagram no job rls-tests (Supabase local, HIKER_MOCK_MODE) em vez de produção.
  3. Rodar oracle-v2 no job E2E se passar só com demonstração; aposentar oracle-decisor-flow se exigir fornecedor real.
- **Escopo — NÃO fazer:** Não rodar contra produção nem gastar crédito de fornecedor.
- **Arquivos/objetos esperados:** `e2e/dlq-web-smoke.spec.ts`, `supabase/functions/rls-tests/index.ts`, `.github/workflows/ci.yml`, `e2e/instagram-dlq-replay.spec.ts`, `e2e/instagram-worker-smoke.spec.ts`.
- **Checklist de conclusão:**
  - [ ] npx playwright test e2e/dlq-web-smoke.spec.ts com Supabase local → 1 passed
  - [ ] Toda spec de e2e/ aparece em algum workflow ou numa lista de exceções com motivo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: I07-37 → resolvido (E165)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).
