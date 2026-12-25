# Onda 5: Publicação, rotinas e credenciais — E115 a E122

Objetivo da onda: o que entra na main é barrado se quebrar, a senha do banco fica restrita e rotina parada avisa alguém. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E115 & E116 & E124 & E128 & E131
  E115 --> E117 & E125 & E129
  E116 --> E117 & E119
  E002 --> E118 & E123 & E127
  E118 --> E119
  E119 --> E120 & E121
  E006 --> E122 & E129
  E121 --> E122
  E124 --> E125
  E125 --> E126
  E129 --> E130
  E131 --> E132 & E133 & E134 & E137
  E134 --> E135 & E136
  subgraph fim [todas as etapas da onda]
    E138
  end
```

### E115 — Consertar a rotina diária que testa o isolamento entre clientes

- **Rastreio:** A-121
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E118, E120, E121, E131
- **Objetivo de negócio:** volta a existir prova diária de que um cliente não vê o outro.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-121 (`12` §4.7): O agendamento diário já existe. Falta a rotina ficar verde: a execução de 25/12 07:09Z do workflow falhou e não se sabe daqui se caiu o job `deno-edge-tests` ou o `rls-tests`.
- **Escopo — fazer:**
  1. Ler o log da execução agendada de 25/12 do workflow Edge Functions Daily Tests e registrar qual job e qual passo falhou.
  2. Corrigir a causa em 1 PR (supabase/functions/rls-tests/**, migration que quebra o `supabase start`, ou .github/workflows/edge-tests-daily.yml).
  3. Disparar o workflow manualmente na branch e exigir os 2 jobs verdes.
  4. Conferir as 3 execuções agendadas seguintes.
- **Escopo — NÃO fazer:** Não desligar o agendamento nem marcar o job com continue-on-error para ficar verde.
- **Arquivos/objetos esperados:** `.github/workflows/edge-tests-daily.yml`, `supabase/functions/rls-tests/index.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] gh run list --workflow=edge-tests-daily.yml --event=schedule --limit 3 --json conclusion → 3x success
  - [ ] gh run view <id> --json jobs --jq '.jobs[]|[.name,.conclusion]' → `RLS tests (supabase local)` success (não skipped)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-121 → resolvido (E115)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E116 — Fazer o guarda diário olhar a produção e avisar quando rotina ou deploy falhar

- **Rastreio:** I07-82, Q04-286
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E118, E129–E131
- **Objetivo de negócio:** falha da madrugada e desvio no banco são vistos no mesmo dia.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I07-82 (`07`): O CI ganhou agendamento às 09:17Z para vigiar produção, mas a condição do job `Database Guards` só aceita push, dispatch ou PR interna: no agendamento ele é pulado. · Q04-286 (`04`): O aviso por issue só é usado pelo CI (push na main) e pelo smoke. Sem aviso: testes noturnos de edge/RLS (falharam hoje), replay noturno das migrations, deploy das funções (…)
- **Escopo — fazer:**
  1. (I07-82) Incluir `github.event_name == 'schedule'` no `if` do db-guards.
  2. (I07-82) No passo `alvo`, usar produção também no agendamento da main (o segredo existe nesse evento).
  3. (I07-82) Corrigir o comentário das linhas 13-15 e ligar o aviso de falha para schedule (Q04-286).
  4. (Q04-286) Chamar avisar-falha.yml em edge-tests-daily, db-migrations, edge-functions-deploy e functions-retirement, com título fixo por workflow e só em schedule/push/dispatch na main.
  5. (Q04-286) Em ci.yml:450, incluir o evento schedule.
  6. (Q04-286) No contexto (roda a cada 10 min), avisar só após 3 falhas seguidas.
- **Escopo — NÃO fazer:** Só leitura em produção; os guardas que escrevem continuam no banco descartável; Não abrir issue por falha em PR; não criar segredo novo.
- **Arquivos/objetos esperados:** `.github/workflows/avisar-falha.yml`, `.github/workflows/ci.yml`, `.github/workflows/production-smoke.yml`, `.github/workflows/edge-tests-daily.yml`, `.github/workflows/db-migrations.yml`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Disparar edge-tests-daily com filtro que force falha → issue aberta com título fixo
  - [ ] Repetir → comentário na mesma issue, sem issue nova
  - [ ] gh run view <run agendado> --json jobs --jq '.jobs[]|select(.name|startswith("Database Guards")).conclusion' → success (não skipped)
  - [ ] Resumo do run agendado → 'Guardas do banco: producao'
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: Q04-286, I07-82 → resolvido (E116)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E117 — Corrigir as rotinas agendadas que falham ou são canceladas

- **Rastreio:** A-140
- **Onda / ordem:** onda 5 · depois de E115, E116 · paralelizável com E118, E120, E129, E130
- **Objetivo de negócio:** toda rotina agendada fica verde ou tem motivo escrito.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-140 (`12` §4.8): O retrato do banco voltou a rodar a cada ~10 min e o vigia de deploy abriu a issue #750. Resta: testes noturnos vermelhos hoje (A-121), aviso de falha só em 2 workflows (Q04-286) (…)
- **Escopo — fazer:**
  1. Listar as últimas 7 execuções agendadas de cada workflow com cron e registrar taxa de sucesso.
  2. Corrigir as que falham ou são canceladas; atualizar a tabela de docs/agentes/github-ci.md.
- **Escopo — NÃO fazer:** Não aumentar a frequência dos agendamentos.
- **Arquivos/objetos esperados:** `.github/workflows/production-smoke.yml`, `.github/workflows/contexto.yml`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] gh run list --workflow=production-smoke.yml --event=schedule --limit 3 --json conclusion → 3x success
  - [ ] gh run list --workflow=contexto.yml --limit 10 --json conclusion → ≥9 success
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-140 → resolvido (E117)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E118 — Criar o usuário de banco só de leitura para o CI

- **Rastreio:** A-135
- **Onda / ordem:** onda 5 · depois de E002 · paralelizável com E115–E117, E123
- **Objetivo de negócio:** o robô de testes não consegue escrever em produção.
- **Tipo:** segredo · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D06
- **Contexto mínimo:** A-135: detalhe só no item da auditoria (`12` §4.8); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration/ação: criar papel ci_leitura (LOGIN, sem escrita, só catálogo e o que o coletor precisa) e testar o coletor e os guardas com ele.
- **Escopo — NÃO fazer:** não escrever a senha em arquivo, log, PR ou resposta; Não escrever valor de credencial em arquivo, log ou PR; não reduzir os guardas da main.
- **Arquivos/objetos esperados:** painel do serviço, sem arquivo.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Com o papel novo: `INSERT INTO public.companies …` → permission denied
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-135
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** manter a credencial anterior válida até provar a nova · **Se travar:** registrar aqui e parar (regra 11).

### E119 — Restringir a credencial do banco à main e trocar os workflows

- **Rastreio:** A-135
- **Onda / ordem:** onda 5 · depois de E116, E118 · paralelizável com E129–E132
- **Objetivo de negócio:** uma branch qualquer não alcança a senha do banco.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D06
- **Contexto mínimo:** A-135: detalhe só no item da auditoria (`12` §4.8); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Criar Environment `banco-leitura` com política de branch = main e gravar ali o SUPABASE_DB_URL do papel novo.
  2. Apontar contexto.yml e o db-guards (push/dispatch) para esse Environment; em PR o db-guards cai no replay (ci.yml:336-367).
- **Escopo — NÃO fazer:** Não escrever valor de credencial em arquivo, log ou PR; não reduzir os guardas da main.
- **Arquivos/objetos esperados:** `.github/workflows/contexto.yml`, `.github/workflows/ci.yml`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Workflow Contexto e Database Guards na main → success
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Matriz atualizada: parte desta etapa feita em A-135
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E120 — Apagar o segredo antigo, trocar a senha e corrigir os runbooks

- **Rastreio:** A-135, D12-S81-A135
- **Onda / ordem:** onda 5 · depois de E119 · paralelizável com E115, E117, E121, E122
- **Objetivo de negócio:** a senha antiga deixa de valer.
- **Tipo:** segredo · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D06
- **Contexto mínimo:** A-135: detalhe só no item da auditoria (`12` §4.8); reconfirmar antes de mexer. · D12-S81-A135 (`12` §8.1): Parte documental do A-135: o runbook diz que as credenciais vivem só nos Environments, o volta-atrás diz que é preciso o ambiente production, e o comentário do ci.yml diz que (…)
- **Escopo — fazer:**
  1. (A-135) Apagar o segredo de nível de repositório e trocar a senha do papel antigo.
  2. (A-135) Corrigir volta-atras.md:54, migrations.md §6 e o comentário ci.yml:172.
  3. (D12-S81-A135) Depois do A-135, alinhar os três textos ao lugar final do segredo.
- **Escopo — NÃO fazer:** Não escrever valor de credencial em arquivo, log ou PR; não reduzir os guardas da main; Não mover o segredo aqui; isso é o A-135.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] grep -n 'que não existe neste repositório' .github/workflows/ci.yml -> vazio
  - [ ] gh api repos/adm01-debug/Promo_Lux_V2/actions/secrets --jq '.secrets[].name' → sem SUPABASE_DB_URL
  - [ ] Com o papel novo: `INSERT INTO public.companies …` → permission denied
  - [ ] Workflow Contexto e Database Guards na main → success depois da troca
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: D12-S81-A135, A-135 → resolvido (E120)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** manter a credencial anterior válida até provar a nova · **Se travar:** registrar aqui e parar (regra 11).

### E121 — Incluir no retrato as funções publicadas e a configuração de login

- **Rastreio:** A-149
- **Onda / ordem:** onda 5 · depois de E119 · paralelizável com E115, E120, E123, E124
- **Objetivo de negócio:** a próxima conferência não depende de abrir painel.
- **Tipo:** segredo · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D30
- **Contexto mínimo:** A-149 (`12` §4.8): edge-functions.md, auth.md e project-config.md seguem vazios: falta credencial de leitura da API de gestão no workflow de contexto.
- **Escopo — fazer:**
  1. Dono: gerar token de escopo mínimo (leitura de functions, auth config e backups deste projeto).
  2. Gravar no Environment `banco-leitura` e passar SUPABASE_ACCESS_TOKEN e SUPABASE_PROJECT_REF ao passo do coletor.
  3. Revisar a saída para não publicar valor sensível da configuração de login.
- **Escopo — NÃO fazer:** não publicar valor sensível da configuração de login; Não reaproveitar o token de deploy, que escreve.
- **Arquivos/objetos esperados:** `.github/workflows/contexto.yml`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] head -5 docs/contexto/supabase/edge-functions.md na branch contexto → tabela com nomes e versões
  - [ ] README do retrato → linha `edge functions` com número, não n/d
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-149 → resolvido (E121)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** manter a credencial anterior válida até provar a nova · **Se travar:** registrar aqui e parar (regra 11).

### E122 — Comparar toda semana as funções publicadas com o repositório

- **Rastreio:** A-145
- **Onda / ordem:** onda 5 · depois de E006, E121 · paralelizável com E120, E129–E131
- **Objetivo de negócio:** função esquecida no ar aparece em até 7 dias.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-145 (`12` §4.8): Depende da API de gestão do Supabase (token só no Environment Production). O repositório tem 80 funções.
- **Escopo — fazer:**
  1. Acrescentar ao fim do deploy um comparativo: funções publicadas x repositório, com data da última atualização.
  2. Agendar o check-functions-orphans semanalmente (junto do A-149).
- **Escopo — NÃO fazer:** Não usar deploy com --prune.
- **Arquivos/objetos esperados:** `supabase/functions/retired.txt`, `scripts/check-functions-orphans.sh`, `.github/workflows/functions-retirement.yml`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Log do passo 'Detectar functions publicadas fora do repositorio' → 0 órfãs
  - [ ] GET /functions/v1/gmaps-places-search, /oracle-push-bitrix e /bitrix-pull → 404
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-145 → resolvido (E122)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).
