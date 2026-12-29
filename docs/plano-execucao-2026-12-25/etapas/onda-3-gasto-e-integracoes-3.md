# Onda 3: Gasto, campanhas e integrações — E079 a E089

Objetivo da onda: nenhum serviço pago gasta sem limite, e campanha, relatório e integração passam a rodar de verdade. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E079 — Retirar Bright Data, Apify e o simulador antigo da tela de conexões

- **Rastreio:** A-083, A-082, I05-A1
- **Onda / ordem:** onda 3 · depois de E005 · paralelizável com E076–E078, E082
- **Objetivo de negócio:** a tela não oferece fornecedor que não coleta nada.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D23
- **Contexto mínimo:** A-083 (`12` §4.4): Bright Data e Apify aparecem como opção, mas não coletam (…) · A-082 (`12` §4.4): Contadores do simulador Apify ainda saem da função de saúde (…) · I05-A1 (`05`): Guia do modo simulado descreve um motor que não existe mais
- **Escopo — fazer:**
  1. (A-083) Remover `checkBrightData` e `checkApify` de `instagram-connection-status/index.ts` e os cartões correspondentes do painel.
  2. (A-083) Ajustar `PrivacyPolicy.tsx`, docs/LGPD.md e docs/LGPD-DPA.md para listar só quem recebe dado de verdade.
  3. (A-083) Apagar os segredos APIFY_* e BRIGHTDATA_API_TOKEN, se existirem, com o OK do dono.
  4. (A-082) Remover `getMockStats`, `counters`, `by_actor`, `by_fault`, `fault_config` e `last_errors` de `instagram-worker-health/index.ts`, mantendo fila e fila de erros.
  5. (A-082) Mover os tipos ainda usados de `apify-fixtures.ts` (NormalizedInstagramItem) para um módulo neutro e apagar `apify-gateway.ts`, fixtures e testes, se a A-083 confirmar a saída do Apify.
  6. (A-082) Atualizar ou arquivar docs/apify-mock-mode.md (ver I05-A1).
  7. (I05-A1) Reescrever o guia para HIKER_MOCK_MODE ou marcar como histórico, na mesma PR da A-082.
- **Escopo — NÃO fazer:** Não contratar nem ativar provedor novo; Não mexer no motor HikerAPI nem na fila; Não ligar mock em produção.
- **Arquivos/objetos esperados:** `supabase/functions/instagram-connection-status/index.ts`, `src/pages/PrivacyPolicy.tsx`, `supabase/functions/instagram-worker-health/index.ts`, `supabase/functions/_shared/apify-fixtures.ts`, `supabase/functions/_shared/apify-gateway.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Segredos sem uso apagados só com aprovação registrada
  - [ ] rg -n 'apify-gateway' supabase/functions/instagram-worker-health/index.ts -> 0
  - [ ] npx vitest run --project edge -> passa
  - [ ] rg -il 'brightdata|bright data' src supabase/functions docs/LGPD-DPA.md -> 0
  - [ ] rg -n 'enqueue-instagram-task' docs/apify-mock-mode.md -> 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-082, A-083, I05-A1 → resolvido (E079)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E080 — Remover o simulador de produção se a conferência achar algum

- **Rastreio:** I05-S6
- **Onda / ordem:** onda 3 · depois de E005 · paralelizável com E076, E078, E081, E082
- **Objetivo de negócio:** nenhum resultado simulado passa por real.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-S6 (`05`): Se HIKER_MOCK_MODE ou APIFY_MOCK_MODE estiverem ligados no Supabase, a tela mostra dado inventado como real. Falta acesso à lista de nomes de segredos do projeto (sem os valores).
- **Escopo — fazer:**
  1. Se existir: remover com o OK do dono.
- **Escopo — NÃO fazer:** Não exibir valores. Não apagar segredo sem o dono.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/hiker-client.ts`, `supabase/functions/_shared/apify-gateway.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] supabase secrets list --project-ref pttzwlbidamibjssqiqb | grep -c MOCK -> 0
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-S6 → resolvido (E080)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E081 — Trocar o provedor de IA padrão e testar as 5 funções

- **Rastreio:** A-071, D12-S81-A071
- **Onda / ordem:** onda 3 · depois de E005 · paralelizável com E077, E078, E080, E083
- **Objetivo de negócio:** a IA do produto não depende da conta antiga da Lovable.
- **Tipo:** config · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D24
- **Contexto mínimo:** A-071 (`12` §4.4): O provedor já é configurável por variável de ambiente. Falta o dono escolher o provedor e gravar `AI_BASE_URL`, `AI_MODEL` e `AI_API_KEY` no Supabase. · D12-S81-A071 (`12` §8.1): O fornecedor já é configurável por AI_ENDPOINT e AI_MODEL, com a Lovable como padrão. Atualizar o ADR com o que vale e com a decisão do A-071 (qual fornecedor fica).
- **Escopo — fazer:**
  1. (A-071) Dono: escolher provedor, modelo e limite mensal.
  2. (A-071) Gravar os 3 segredos no projeto Supabase e testar as 5 funções com um caso cada (áudio incluído, na conversation-intel).
  3. (A-071) PR de documentação: atualizar docs/adr/005-ai-gateway.md, docs/LGPD.md, docs/LGPD-DPA.md e src/pages/PrivacyPolicy.tsx com o provedor novo.
  4. (D12-S81-A071) Atualizar o ADR-005 junto com a execução do A-071.
- **Escopo — NÃO fazer:** Não trocar o padrão no código antes de os segredos existirem. Não registrar valor de chave em PR ou documento; Não trocar o fornecedor aqui.
- **Arquivos/objetos esperados:** `src/pages/PrivacyPolicy.tsx`, `supabase/functions/conversation-intel/index.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] grep -c AI_ENDPOINT docs/adr/005-ai-gateway.md -> maior que 0
  - [ ] GET /functions/v1/health com credencial de serviço -> sonda de IA aponta para o host novo e responde
  - [ ] rg -n 'Status' -A1 docs/adr/005-ai-gateway.md -> cita a substituição
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: D12-S81-A071, A-071 → resolvido (E081)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E082 — Despublicar o site antigo da Lovable

- **Rastreio:** DPEN-S5-3
- **Onda / ordem:** onda 3 · depois de E081 · paralelizável com E077–E080
- **Objetivo de negócio:** ninguém entra por engano numa versão velha.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D24
- **Contexto mínimo:** DPEN-S5-3 (`docs/pendencias`): O backlog deixou para o dono desligar o projeto antigo no painel da Lovable, que servia versão velha apontando para banco extinto. Falta confirmar se responde e despublicar.
- **Escopo — fazer:**
  1. Conferir com o A-071 se a chave de IA depende desse projeto.
  2. Despublicar no painel e anotar em docs/agentes/lovable-deploy.md.
- **Escopo — NÃO fazer:** Não apagar o projeto antes de resolver a chave de IA. Acesso que falta: painel da Lovable.
- **Arquivos/objetos esperados:** `AGENTS.md`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] curl -s -o /dev/null -w '%{http_code}' no endereço antigo -> diferente de 200
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: DPEN-S5-3 → resolvido (E082)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E083 — Renovar os acessos vencidos de Lusha, LeadContact e LinkedIn

- **Rastreio:** I05-O1
- **Onda / ordem:** onda 3 · depois de E004 · paralelizável com E077, E081, E085, E086
- **Objetivo de negócio:** a busca de contato não para sem aviso.
- **Tipo:** config · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-O1 (`05`): O Oráculo só funciona com os três acessos válidos num cofre externo, renovado por automação fora deste repositório.
- **Escopo — fazer:**
  1. Se vencido: avisar o dono, que renova o acesso no cofre externo; conferir se a automação de renovação ainda roda.
  2. Se saudável: fechar o item com data.
- **Escopo — NÃO fazer:** Nunca copiar o conteúdo do acesso para log, PR ou documento.
- **Arquivos/objetos esperados:** `supabase/functions/vault-cookie-health/index.ts`.
- **Checklist de conclusão:**
  - [ ] select distinct on (servico) servico, is_healthy, days_until_expiry, checked_at from vault_cookie_snapshots order by servico, checked_at desc -> 3 linhas com is_healthy = true
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-O1 → resolvido (E083)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

#### Diagnóstico (2026-12-28) — bloqueada no dono

Lido em produção (`vault_cookie_snapshots`, ordem decrescente):

| servico | is_healthy | days_until_expiry | checked_at | erro |
| --- | --- | --- | --- | --- |
| lusha | null | null | 2026-12-28T09:00:03Z | `EXTERNAL_VAULT_ANON_KEY ausente` |
| leadcontact | null | null | 2026-12-28T09:00:03Z | `EXTERNAL_VAULT_ANON_KEY ausente` |
| linkedin | null | null | 2026-12-28T09:00:03Z | `EXTERNAL_VAULT_ANON_KEY ausente` |

- A automação **roda** (foto nova todos os dias às 09:00 UTC), então o cron está vivo.
- Mas `EXTERNAL_VAULT_ANON_KEY` **não existe** na lista de secrets do projeto
  (`GET /v1/projects/pttzwlbidamibjssqiqb/secrets`): não há nem `EXTERNAL_VAULT_ANON_KEY`
  nem `SUPABASE_EXTERNAL_ANON_KEY`. Com isso `fetchVault()`
  (`supabase/functions/vault-cookie-health/index.ts:55-59`) desiste antes de consultar o
  cofre `https://supabase.atomicabr.com.br`, e os 3 serviços ficam com saúde desconhecida.
- **Checklist não atendido:** `is_healthy = true` nos 3 serviços. Não é código errado —
  é credencial faltando.

**O que falta (só o dono tem):** a chave anon do Supabase self-hosted
`supabase.atomicabr.com.br`, obtida no dashboard desse cofre. Registrada como secret
`SUPABASE_EXTERNAL_ANON_KEY` do projeto `pttzwlbidamibjssqiqb`, a foto seguinte já sai
com `is_healthy` preenchido.

**Nenhum conteúdo de acesso foi copiado** para log, PR ou documento.

### E084 — Tornar opcional o telefone que depende da sessão do LinkedIn

- **Rastreio:** I05-P6
- **Onda / ordem:** onda 3 · depois de E083 · paralelizável com E085–E088
- **Objetivo de negócio:** o sistema não depende de prática que pode bloquear a conta.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D25
- **Contexto mínimo:** I05-P6 (`05`): A pesquisa do próprio projeto recomendou eliminar esse uso por risco de termos e de LGPD. O fluxo continua: a busca de telefone lê o acesso do LinkedIn no cofre e o preflight do (…)
- **Escopo — fazer:**
  1. Dono: decidir, de preferência com orientação jurídica.
  2. Se desligar: tirar 'linkedin' de REQUIRED_SERVICES em `oracle-cookies-preflight/index.ts` e condicionar `findPhone` a uma chave de configuração.
  3. Atualizar docs/ORACLE_V2.md e docs/LGPD-DPA.md.
- **Escopo — NÃO fazer:** Não trocar por outra conta do LinkedIn. Não registrar acesso em documento.
- **Arquivos/objetos esperados:** `supabase/functions/oracle-cookies-preflight/index.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Com a chave desligada: rg -n 'findPhone\(' mostra chamada só atrás da condição; Oráculo busca e enriquece e-mail sem o acesso do LinkedIn
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-P6 → resolvido (E084)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E085 — Provar ou remover a tela de consentimento para assistentes

- **Rastreio:** A-081
- **Onda / ordem:** onda 3 · depois de E003, E007 · paralelizável com E083, E084, E086, E087
- **Objetivo de negócio:** a porta para assistentes funciona ou deixa de existir.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D26
- **Contexto mínimo:** A-081 (`12` §4.4): A rota `/.lovable/oauth/consent`, a página e a função `mcp` existem. Falta ver se o servidor OAuth 2.1 está ligado no painel de autenticação do Supabase e se aponta para essa (…)
- **Escopo — fazer:**
  1. Se ligado: fazer uma conexão de teste com um cliente MCP e aprovar na tela.
  2. Se não for usar: remover a rota em `src/App.tsx`, `OAuthConsent.tsx`, `src/lib/mcp/`, o plugin em `vite.config.ts` e pôr `mcp` em `supabase/functions/retired.txt`.
- **Escopo — NÃO fazer:** Não ligar o servidor OAuth sem o dono: abre acesso aos dados por aplicativos externos.
- **Arquivos/objetos esperados:** `src/App.tsx`, `src/pages/OAuthConsent.tsx`, `vite.config.ts`, `supabase/functions/retired.txt`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] curl -s -o /dev/null -w '%{http_code}' https://pttzwlbidamibjssqiqb.supabase.co/.well-known/oauth-authorization-server/auth/v1 -> 200 se ligado, 404 se desligado
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-081 → resolvido (E085)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E086 — Avisar quantas contas do CRM externo ficaram sem correspondente

- **Rastreio:** G02-G6
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E083–E085, E087
- **Objetivo de negócio:** conta nova do CRM não some em silêncio.
- **Tipo:** front · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D27
- **Contexto mínimo:** G02-G6 (`02`): Conta criada no Salesforce/Pipedrive é contada como `unmatched` e some; a tela não mostra o número. Etapa de negócio do CRM não volta para o LUX nos três.
- **Escopo — fazer:**
  1. CrmPanel.tsx: mostrar 'N contas do CRM sem correspondente no LUX' e enviar action both no botão manual.
  2. Com integração real: tela de mapa etapa do CRM → etapa do LUX, gravada em org_integrations.config.
  3. Aplicar o mapa no pull de negócios das três edges, com testes.
- **Escopo — NÃO fazer:** Não importar conta nova sozinho nem traduzir etapa por palpite.
- **Arquivos/objetos esperados:** `src/components/lux/settings/CrmPanel.tsx`, `supabase/functions/pipedrive-sync/index.ts`, `supabase/functions/salesforce-sync/index.ts`, `supabase/functions/hubspot-sync/index.ts`.
- **Checklist de conclusão:**
  - [ ] Partes 2 e 3 só com a resposta da decisão; sem ela, anotar `bloqueado` na matriz
  - [ ] rg -n 'unmatched' src/components/lux/settings/CrmPanel.tsx → ao menos 1 linha
  - [ ] Teste de CrmPanel: resposta com unmatched 3 mostra '3' na tela → passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-G6 → resolvido (E086)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E087 — Usar um cliente único da Lusha nas duas buscas

- **Rastreio:** I05-L7
- **Onda / ordem:** onda 3 · depois de E015, E059 · paralelizável com E084–E086, E088
- **Objetivo de negócio:** correção na Lusha passa a valer para as duas buscas.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-L7 (`05`): `lusha-search` faz as chamadas à Lusha por conta própria, com lista de origens (CORS) também própria. O Oráculo usa `_shared/lusha-client.ts`, que tem repetição e disjuntor.
- **Escopo — fazer:**
  1. Trocar os fetch de `lusha-search` pelas funções de `_shared/lusha-client.ts` e `_shared/cookies.ts`, depois das PRs da A-061 e da A-063.
  2. Trocar o CORS próprio por `corsPara(req)`.
  3. Cobrir a paridade com teste de contrato, sem rede.
- **Escopo — NÃO fazer:** não retirar nenhuma das duas buscas; reavaliar a busca comum depois de 60 dias sem uso; Não mudar cota diária nem o formato da resposta que a tela lê.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/lusha-client.ts`, `supabase/functions/_shared/cookies.ts`, `supabase/functions/lusha-search/index.ts`, `supabase/functions/_shared/__tests__/lusha-client.test.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n 'dashboard-services.lusha.com' supabase/functions/lusha-search/index.ts -> 0
  - [ ] npx vitest run supabase/functions/_shared/__tests__/lusha-client.test.ts -> passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-L7 → resolvido (E087)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E088 — Usar um cliente único do CNPJá nas duas funções

- **Rastreio:** I05-S1
- **Onda / ordem:** onda 3 · depois de E006 · paralelizável com E084, E087
- **Objetivo de negócio:** erro do fornecedor é tratado igual nas duas telas.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-S1 (`05`): `cnpj-enrich` e `cnpj-enrich-worker` montam cada uma a sua chamada ao CNPJá; não há cliente comum em `_shared/`, como manda a regra do projeto.
- **Escopo — fazer:**
  1. Criar `_shared/cnpja-client.ts` com URL, cabeçalho, prazo e tradução de erro, com teste.
  2. Trocar as duas funções para usar o cliente, sem mudar limite por minuto nem cache.
- **Escopo — NÃO fazer:** Não mudar plano, chave nem limites do CNPJá.
- **Arquivos/objetos esperados:** `supabase/functions/cnpj-enrich/index.ts`, `supabase/functions/cnpj-enrich-worker/index.ts`, `_shared/cnpja-client.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] rg -l 'api.cnpja.com/office' supabase/functions -g '*.ts' -g '!**/__tests__/**' -> só _shared/cnpja-client.ts
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-S1 → resolvido (E088)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E089 — Verificar a onda 3 em produção: consumo registrado, teto barrando, relatório recebido e campanha interna

- **Rastreio:** todos os IDs da onda 3: A-061, A-063, G02-D7, O23-teto-places-unidade, O23-teto-places, O23-use_places_api_new, Q03-061, A-132, DLG-DPA-S4-3, A-062, A-067, C-10, A-070, I05-P2, A-068, A-227, I05-F1, A-055, A-054, I05-F10, I05-F2, A-083, A-082, I05-A1, I05-S6, A-071, D12-S81-A071, DPEN-S5-3, I05-O1, I05-P6, A-081, G02-G6, I05-L7, I05-S1
- **Onda / ordem:** onda 3 · depois de E058–E088 · paralelizável com nenhuma
- **Objetivo de negócio:** a onda só fecha quando nenhum serviço pago gasta sem limite, e campanha, relatório e integração passam a rodar de verdade.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs e evidências estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Exercitar em produção, só leitura ou com registro de teste, os comportamentos do título.
  2. Anexar as evidências e listar o que ficou bloqueado e por qual decisão.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Etapas E058–E088: cada uma ✅ concluída ou ⛔ bloqueada com a decisão que falta
  - [ ] Uma evidência de produção por comportamento do título (query, request, run ou captura com data)
  - [ ] Nenhum erro novo dessas telas e funções em `client_error_reports` nas últimas 24 h
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda / reabrir Exxx)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).
