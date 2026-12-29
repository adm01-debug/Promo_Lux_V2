# Onda 1: Publicação presa e acesso indevido — E006 a E014

Objetivo da onda: o que já foi corrigido chega à produção e cada pessoa só vê e altera o que é dela. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E006 & E008 & E010 & E012 & E016 & E023 & E025 & E031
  E006 --> E007 & E015 & E019
  E008 --> E009 & E026
  E010 --> E011
  E012 --> E013
  E013 --> E014
  E016 --> E017
  E017 --> E018
  E019 --> E020
  E004 --> E021
  E021 --> E022
  E003 --> E024 & E027 & E028 & E030
  E025 --> E026
  E028 --> E029
  E002 --> E032
  subgraph fim [todas as etapas da onda]
    E033
  end
```

### E006 — Aprovar a publicação parada das funções e tirar do ar as aposentadas

- **Rastreio:** A-137, A-084, O23-gmaps-places-search, A-145
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E008–E011
- **Objetivo de negócio:** as correções de 23 e 24/12 passam a valer e função antiga deixa de poder gastar.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D01
- **Contexto mínimo:** A-137 (`12` §4.8): Publicação das funções do servidor presa esperando aprovação · A-084 (`12` §4.4): Função gmaps-places-search removida do código, falta sair (…) · O23-gmaps-places-search (`auditoria-orfaos/2026-12-23`): Função antiga de busca paga no Google pode continuar no ar · A-145 (`12` §4.8): Não dá para provar daqui que as funções publicadas são (…)
- **Escopo — fazer:**
  1. (A-137) Dono: aprovar o run mais recente em Actions → Review deployments → Production.
  2. (A-137) Conferir versão/horário publicado das 80 funções e a execução do Functions Retirement (oracle-push-bitrix, bitrix-pull, gmaps-places-search).
  3. (A-137) Corrigir volta-atras.md:95 para `git log --oneline -- supabase/functions/<nome>/`.
  4. (A-084) Aprovar o run 'Functions Retirement' do merge da PR #746 (mesmo pacote da aprovação da issue #750).
  5. (A-084) Conferir 404 na URL da função.
  6. (O23-gmaps-places-search) Conferir a lista de funções do projeto e, se ainda ativa, rodar o functions-retirement com aprovação.
  7. (A-145) Depois do deploy do A-137, rodar o Functions Retirement por workflow_dispatch e aprovar.
- **Escopo — NÃO fazer:** Não publicar função pela máquina local nem usar --prune; Não renomear a chave de limite 'gmaps-places-search' usada pelo gmaps-proxy: zeraria a contagem; Não apagar o nome 'gmaps-places-search' do limitador: gmaps-proxy usa como contador; Não usar deploy com --prune.
- **Arquivos/objetos esperados:** `.github/workflows/edge-functions-deploy.yml`, `inventario/estado/edges.json`.
- **Checklist de conclusão:**
  - [x] Estado anterior registrado
  - [x] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `curl` nas 3 funções aposentadas → 404
  - [ ] gh run list --workflow=edge-functions-deploy.yml --status=waiting → vazio
  - [x] gh issue view 750 --json state → CLOSED (o vigia fecha sozinho)
  - [x] grep -c -- '--oneline -- supabase/functions' docs/agentes/volta-atras.md → 1
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-137 → resolvido (E006)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

**Registro de 27/12/2026** (só leitura no GitHub; nada foi aprovado, disparado nem publicado):

- **Deploy que levou 23 e 24/12:** run `51834833662` (`a071a2ea`), aprovado pelo dono; job de Production de 26/12 01:03 a 01:05 UTC, `success`, 79 funções na lista de publicadas. Issue #750 fechada pelo vigia em 25/12 19:32, antes dessa aprovação.
- **Antes (lista do próprio run, 26/12 01:04 UTC):** `UPDATED_AT` de 24/12 17:33:25 na maioria; 24/12 17:08:57 em `email-writer-bulk` e `export-scrape-job`; 25/12 19:14:57 em `gmaps-proxy`. O run não lista versões depois de publicar.
- **Aposentadas:** run `51635126884`, aprovado pelo dono, 24/12 17:41 UTC: `gmaps-places-search` removida; `oracle-push-bitrix` e `bitrix-pull` já não existiam; 79 publicadas e 79 no repositório. `retired.txt` não mudou depois disso, e o disparo manual do passo 7 não foi feito.
- **Falta:** o `curl` (o ambiente desta execução não alcança o domínio do projeto) e o run `51897152565` (`3a7d12b8`), em `waiting` desde 26/12 04:31 UTC (issue #800). Em `supabase/functions/` ele difere do já publicado só em arquivos de `__tests__`; aprovar ou cancelar é decisão do dono.
- **Achado fora de escopo (A-136):** os horários acima indicam que o merge na `main` já publica, sem a aprovação, as funções declaradas em `supabase/config.toml` (integração GitHub do Supabase). `gmaps-proxy` mudou cerca de 30 s depois do push de `a071a2ea`, horas antes da aprovação; `export-scrape-job`, alterada no mesmo merge e fora do `config.toml`, não mudou. Inferência: a configuração da integração não foi lida no painel.

### E007 — Fechar a consulta administrativa por MCP só para admin da plataforma

- **Rastreio:** A-001
- **Onda / ordem:** onda 1 · depois de E006 · paralelizável com E012, E013, E015, E017
- **Objetivo de negócio:** só a administração da plataforma consulta dados pelo assistente.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-001: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Conferir a versão publicada de mcp-query depois da aprovação do deploy da issue #750.
  2. Criar em scripts/sql/check-auth-gates.sql um bloco com casos negativos adicionais do portão de run_readonly_query.
  3. Se algum caso passar, criar migration que troque a lista de bloqueio por papel de leitura dedicado, sem acesso a vault e auth.
- **Escopo — NÃO fazer:** Não ampliar o que o MCP pode ler nem criar rota de escrita.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/functions/mcp-query/index.ts`, `scripts/check-auth-gates.sh`, `scripts/sql/check-auth-gates.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] rg -n 'rpc\("has_role"' supabase/functions/mcp-query/index.ts → 1 ocorrência
  - [ ] Chamar mcp-query com JWT de admin de organização sem papel global → 403
  - [ ] bash scripts/check-auth-gates.sh no banco de replay → todos os blocos OK
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-001 → resolvido (E007)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E008 — Conciliar as funções que decidem o vínculo do membro

- **Rastreio:** A-015
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E006, E012, E013, E015
- **Objetivo de negócio:** o acesso de quem saiu da empresa é decidido igual em produção e no teste.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-015: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration única que concilie os corpos e valha igual em produção e no replay.
  2. Comparar os corpos no retrato do contexto depois do merge.
- **Escopo — NÃO fazer:** tratar os detalhes só com o dono (regra 15); Não mudar o que gerente, sdr e viewer podem fazer hoje.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/check-auth-gates.sh`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Corpo das funções no retrato do contexto igual ao da migration
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-015
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E009 — Barrar no CI função de vínculo diferente da versão oficial

- **Rastreio:** A-015
- **Onda / ordem:** onda 1 · depois de E008 · paralelizável com E006, E012, E013, E015
- **Objetivo de negócio:** a regra de acesso não muda de novo sem ninguém ver.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-015: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Bloco novo no scripts/sql/check-auth-gates.sql testando todas as funções de papel e vínculo, não só has_permission.
  2. Em scripts/check-schema-replay-drift.sh, falhar (não só avisar) quando o corpo diferir numa lista curta de funções de segurança.
- **Escopo — NÃO fazer:** Não mudar o que gerente, sdr e viewer podem fazer hoje.
- **Arquivos/objetos esperados:** `scripts/sql/check-auth-gates.sql`, `scripts/check-auth-gates.sh`, `scripts/check-schema-replay-drift.sh`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] md5(pg_get_functiondef(...)) da função em produção = md5 no banco de replay
  - [ ] bash scripts/check-auth-gates.sh → OK com o bloco novo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-015 → resolvido (E009)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E010 — Restringir 5 funções de plataforma e esconder as telas de quem não pode

- **Rastreio:** A-014
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E006, E012, E013, E015
- **Objetivo de negócio:** admin de uma empresa não roda manutenção que afeta todas.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-014: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration: trocar assert_service_or_admin por assert_service_or_platform_admin nas 5 funções.
  2. Esconder RLSDiscoveryView, RLSRegistryCoverage, rotinas HTTP e avisos de partição de quem não é admin de plataforma, com mensagem clara.
  3. Incluir as 5 no bloco 19 de scripts/sql/check-auth-gates.sql.
- **Escopo — NÃO fazer:** Não trocar a trava das funções de reprocessamento e LGPD: ali admin da organização é legítimo e o escopo já é por organização.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/sql/check-auth-gates.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] rpc pg_net_health com JWT de admin só de organização → 42501
  - [ ] rg -l 'assert_service_or_admin\(' nas definições exportadas → só as funções de replay e LGPD
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-014 → resolvido (E010)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E011 — Exigir segundo fator para as ações de administrador, com aviso na tela

- **Rastreio:** A-009
- **Onda / ordem:** onda 1 · depois de E010 · paralelizável com E006, E017, E019, E024
- **Objetivo de negócio:** senha roubada sozinha não basta para mexer em chave, webhook ou permissão.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-009: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration: acrescentar aal2_quando_mfa_obrigatorio() às policies de escrita de webhooks, org_integrations, role_permissions e bi_embed_tokens.
  2. Migration: criar exigir_aal2_admin() e chamá-la no início das funções administrativas SECURITY DEFINER expostas à tela.
  3. Traduzir a recusa no front com o mesmo aviso de MfaEnrollmentGate.
  4. Bloco novo no scripts/sql/check-auth-gates.sql cobrindo cada tabela e função.
- **Escopo — NÃO fazer:** Não exigir segundo fator de quem não é admin; não mudar a flag require_admin_mfa.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/check-auth-gates.sh`, `scripts/sql/check-auth-gates.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Bloco novo de `scripts/sql/check-auth-gates.sql` passa no banco de replay
  - [ ] SELECT count(DISTINCT tablename) FROM pg_policies WHERE coalesce(qual,'')||coalesce(with_check,'') LIKE '%aal2%' → ≥ 10
  - [ ] INSERT em webhooks com JWT de admin em aal1 → 42501
  - [ ] bash scripts/check-auth-gates.sh → OK
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-009 → resolvido (E011)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E012 — Travar na matriz as linhas que não obedecem à matriz

- **Rastreio:** A-008
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E007–E010
- **Objetivo de negócio:** a tela deixa de prometer uma permissão que o sistema não aplica.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D12
- **Contexto mínimo:** A-008: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Travar na PermissionsMatrix as linhas integrations, members e invites (somente leitura, com explicação) — ou, se o dono quiser editar, levar has_permission às policies dessas tabelas.
- **Escopo — NÃO fazer:** Não mexer na leitura (SELECT) nem mudar os padrões da matriz.
- **Arquivos/objetos esperados:** ⚠️ confirmar na execução.
- **Checklist de conclusão:**
  - [ ] Teste da `PermissionsMatrix`: linhas integrations, members e invites desabilitadas → passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-008
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E013 — Fazer as funções do servidor obedecerem à matriz de permissões

- **Rastreio:** A-008
- **Onda / ordem:** onda 1 · depois de E012 · paralelizável com E007–E010
- **Objetivo de negócio:** perfil de leitura não dispara campanha nem escreve automação.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D12
- **Contexto mínimo:** A-008: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Criar _shared/permissao.ts que chama has_permission e usar em campaign-dispatch, campaign-enqueue-recipients e workflow-engine.
- **Escopo — NÃO fazer:** Não mexer na leitura (SELECT) nem mudar os padrões da matriz.
- **Arquivos/objetos esperados:** `supabase/functions/campaign-dispatch/index.ts`, `supabase/functions/campaign-enqueue-recipients/index.ts`, `supabase/functions/workflow-engine/index.ts`, `_shared/permissao.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Teste: perfil sem permissão chama a função → 403; com permissão → 200
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-008
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E014 — Aplicar a matriz de permissões nas tabelas de automação e raspagem

- **Rastreio:** A-008
- **Onda / ordem:** onda 1 · depois de E013 · paralelizável com E017, E019, E024, E027
- **Objetivo de negócio:** a regra vale também para quem chama o banco direto.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D12
- **Contexto mínimo:** A-008: detalhe só no item da auditoria (`12` §4.1); reconfirmar antes de mexer.
- **Escopo — fazer:**
  1. Migration: escrita de automation_steps e instagram_scrape_queue passa a exigir has_permission(workflows/scrape_jobs).
  2. Ampliar o bloco 11 de scripts/sql/check-auth-gates.sql para essas tabelas.
- **Escopo — NÃO fazer:** Não mexer na leitura (SELECT) nem mudar os padrões da matriz.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/sql/check-auth-gates.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Tirar 'campaigns.update' do sdr e chamar campaign-dispatch com JWT de sdr → 403
  - [ ] rg -l 'has_permission' supabase/functions | wc -l → ≥ 1
  - [ ] INSERT em automation_steps com viewer → 42501
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-008 → resolvido (E014)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).
