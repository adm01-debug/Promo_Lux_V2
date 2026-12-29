# Onda 3: Gasto, campanhas e integrações — E058 a E067

Objetivo da onda: nenhum serviço pago gasta sem limite, e campanha, relatório e integração passam a rodar de verdade. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E006 --> E058 & E062 & E065 & E072 & E076 & E088
  E058 --> E059
  E059 --> E060 & E087
  E060 --> E061
  E062 --> E063
  E063 --> E064
  E002 --> E066
  E066 --> E067
  E067 --> E068
  E068 --> E069 & E071
  E001 --> E070 & E074 & E086
  E065 --> E071 & E073
  E070 --> E071
  E072 --> E073
  E074 --> E075
  E076 --> E077
  E077 --> E078
  E005 --> E079 & E080 & E081
  E081 --> E082
  E004 --> E083
  E083 --> E084
  E003 --> E085
  E007 --> E085
  E015 --> E087
  subgraph fim [todas as etapas da onda]
    E089
  end
```

### E058 — Registrar o consumo da busca comum da Lusha

- **Rastreio:** A-061
- **Onda / ordem:** onda 3 · depois de E006 · paralelizável com E062–E065
- **Objetivo de negócio:** o gasto real com a Lusha aparece no painel.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-061 (`12` §4.4): Só falta `lusha-search`: a função não importa `lusha-credit-log.ts` nem grava linha em `lusha_credit_usage_log`. A revelação já grava (o CHECK do banco aceita 'reveal').
- **Escopo — fazer:**
  1. Em `supabase/functions/lusha-search/index.ts`, ao concluir ou falhar a sessão, chamar `logLushaCreditUsage(buildLushaLinhaDeUso({operation:'search_contacts', endpoint:'/search/agent', creditsCharged:0, recordsReturned:totalFound, sessionId}))`, com o cliente service_role, sem derrubar a busca se o registro falhar.
  2. Incluir `lusha-search` no teste estático de registro em `_shared/__tests__/teto-de-credito-aplicado.test.ts` (mesma PR da A-063).
  3. Depois do deploy aprovado, conferir uma linha 'search_contacts' gerada por uma busca real feita pelo dono.
- **Escopo — NÃO fazer:** Não inventar crédito: a resposta por cookie não traz creditsCharged, então gravar 0 e o volume. Não disparar busca paga só para testar.
- **Arquivos/objetos esperados:** `supabase/functions/lusha-search/index.ts`, `supabase/functions/_shared/__tests__/teto-de-credito-aplicado.test.ts`, `supabase/functions/oracle-search-decisors/index.ts`.
- **Checklist de conclusão:**
  - [ ] rg -c 'logLushaCreditUsage\(' supabase/functions/lusha-search/index.ts -> >= 1
  - [ ] npx vitest run supabase/functions/_shared/__tests__/teto-de-credito-aplicado.test.ts -> passa
  - [ ] select count(*) from lusha_credit_usage_log where operation='search_contacts' -> >= 1 depois de uma busca real
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-061 → resolvido (E058)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E059 — Aplicar o teto de crédito na busca comum da Lusha

- **Rastreio:** A-063
- **Onda / ordem:** onda 3 · depois de E058 · paralelizável com E062–E065
- **Objetivo de negócio:** a busca para quando o limite do mês acaba.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D02
- **Contexto mínimo:** A-063 (`12` §4.4): Faltam duas partes: (1) `lusha-search` não consulta `checkOrgCreditBudget`; hoje só tem cota de 50 buscas por usuário por dia.
- **Escopo — fazer:**
  1. PR 1: chamar `checkOrgCreditBudget` em `lusha-search/index.ts` antes de criar a sessão, recusando com 402/503 como no Oráculo, e incluir a função em COM_TETO no teste.
- **Escopo — NÃO fazer:** Não pôr teto em `mcp` (não faz chamada paga). Não ligar um teto com valor escolhido por conta própria.
- **Arquivos/objetos esperados:** `supabase/functions/lusha-search/index.ts`, `supabase/functions/_shared/__tests__/teto-de-credito-aplicado.test.ts`, `supabase/functions/oracle-enrich-contact/index.ts`.
- **Checklist de conclusão:**
  - [ ] Teste: organização acima do teto → recusa e 0 chamada paga
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-063
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E060 — Estender o teto de crédito ao LeadContact

- **Rastreio:** A-063
- **Onda / ordem:** onda 3 · depois de E059 · paralelizável com E063–E066
- **Objetivo de negócio:** o segundo fornecedor pago também tem freio.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D02
- **Contexto mínimo:** A-063 (`12` §4.4): Faltam duas partes: (1) `lusha-search` não consulta `checkOrgCreditBudget`; hoje só tem cota de 50 buscas por usuário por dia.
- **Escopo — fazer:**
  1. PR 2 (se aprovado): migration ampliando o CHECK de `org_credit_budgets.provider` para 'leadcontact' e fazendo `org_credit_used` somar as tentativas de `enrichment_provider_runs` no mês.
  2. PR 3 (se aprovado): checar o teto no início do lote em `oracle-enrich-contact/index.ts` e mostrar o segundo provedor em `OrgCreditBudgetCard.tsx`.
- **Escopo — NÃO fazer:** Não pôr teto em `mcp` (não faz chamada paga). Não ligar um teto com valor escolhido por conta própria.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/functions/_shared/__tests__/teto-de-credito-aplicado.test.ts`, `supabase/functions/oracle-enrich-contact/index.ts`, `src/components/lux/lusha/OrgCreditBudgetCard.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Teste do início do lote com teto estourado → lote não inicia
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-063
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E061 — Cadastrar o teto mensal e o preço por consulta de cada fornecedor

- **Rastreio:** A-063, G02-D7
- **Onda / ordem:** onda 3 · depois de E060 · paralelizável com E062–E065
- **Objetivo de negócio:** o dono vê o custo em reais e o limite que escolheu.
- **Tipo:** config · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D02
- **Contexto mínimo:** A-063 (`12` §4.4): Faltam duas partes: (1) `lusha-search` não consulta `checkOrgCreditBudget`; hoje só tem cota de 50 buscas por usuário por dia. · G02-D7 (`02`): O motor registra ordem, resultado e custo por fornecedor, mas nenhum preço foi cadastrado, então o painel não mostra custo real. Só há um fornecedor na sequência (LeadContact).
- **Escopo — fazer:**
  1. (A-063) Dono: gravar o teto na tela Oráculo > Consumo de créditos.
  2. (G02-D7) Dono informa os preços do contrato.
  3. (G02-D7) Cadastrar no painel de custo (admin) e fazer 1 enriquecimento real para conferir o cálculo.
- **Escopo — NÃO fazer:** Não pôr teto em `mcp` (não faz chamada paga). Não ligar um teto com valor escolhido por conta própria; Não chutar preço no código.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/__tests__/teto-de-credito-aplicado.test.ts`, `supabase/functions/lusha-search/index.ts`, `supabase/functions/oracle-enrich-contact/index.ts`, `src/components/lux/EnrichmentCostPanel.tsx`.
- **Checklist de conclusão:**
  - [ ] select count(*) from enrichment_provider_pricing → maior ou igual a 1
  - [ ] Depois de 1 enriquecimento: enrichment_provider_runs tem linha com custo preenchido
  - [ ] rg -l 'checkOrgCreditBudget\(' supabase/functions -g index.ts -> lista inclui lusha-search
  - [ ] npx vitest run supabase/functions/_shared/__tests__/teto-de-credito-aplicado.test.ts -> passa com 4 funções
  - [ ] select count(*) from org_credit_budgets -> >= 1 depois da decisão
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-D7, A-063 → resolvido (E061)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E062 — Contar por consulta, e não por raspagem, o limite do Google Maps

- **Rastreio:** O23-teto-places-unidade
- **Onda / ordem:** onda 3 · depois de E006 · paralelizável com E058, E059, E061, E066
- **Objetivo de negócio:** o limite por hora passa a medir o que é cobrado.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D02
- **Contexto mínimo:** O23-teto-places-unidade (`auditoria-orfaos/2026-12-23`): O contador soma 1 por raspagem criada, mas cada palavra-chave é uma consulta cobrada e uma raspagem aceita até 20. O teto real chega a 4.800 consultas por hora por organização.
- **Escopo — fazer:**
  1. Migration: check_org_function_rate_limit ganha parâmetro opcional _custo (padrão 1), mantendo as permissões atuais.
  2. _shared/org-function-rate-limit.ts: aceitar custo e testar.
  3. gmaps-proxy/index.ts: passar o número de palavras-chave.
  4. Atualizar interruptor-places.test.ts.
- **Escopo — NÃO fazer:** Não quebrar as outras funções que usam o mesmo limitador com custo 1.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/functions/_shared/org-function-rate-limit.ts`, `supabase/functions/gmaps-proxy/index.ts`, `supabase/functions/gmaps-proxy/__tests__/interruptor-places.test.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Teste: 12 raspagens de 20 palavras-chave passam e a 13ª recebe 429 → passa
  - [ ] has_function_privilege('authenticated', nova assinatura, 'EXECUTE') → false
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: O23-teto-places-unidade → resolvido (E062)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E063 — Aplicar um teto único do Google Maps em todos os caminhos pagos

- **Rastreio:** O23-teto-places
- **Onda / ordem:** onda 3 · depois de E062 · paralelizável com E058–E061
- **Objetivo de negócio:** a contingência não vira conta inesperada do Google.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D02
- **Contexto mínimo:** O23-teto-places (`auditoria-orfaos/2026-12-23`): Quando o robô externo falha, cinco pontos do código consultam a Places API sem teto: criação da raspagem e releitura de resultados (gmaps-proxy), fila (scrape-queue-worker) e (…)
- **Escopo — fazer:**
  1. supabase/functions/_shared/places-orcamento.ts: função única que confere o teto antes de chamar fetchPlacesResults, com testes.
  2. gmaps-proxy/index.ts: usar na contingência da criação e na releitura; ao estourar, marcar a tarefa como falha com o motivo.
  3. scrape-queue-worker/index.ts: ao estourar, devolver a tarefa para nova tentativa na hora seguinte.
  4. workflow-engine/execucao.ts: usar nos dois pontos e registrar no passo.
  5. Aprovar o deploy das três edges no Environment Production.
- **Escopo — NÃO fazer:** Não bloquear raspagem feita pelo robô próprio, que não tem custo.
- **Arquivos/objetos esperados:** `supabase/functions/gmaps-proxy/index.ts`, `supabase/functions/scrape-queue-worker/index.ts`, `supabase/functions/workflow-engine/execucao.ts`, `supabase/functions/workflow-engine/index.ts`, `supabase/functions/_shared/places-orcamento.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Teste: com contador em 240, a contingência não chama fetch → passa
  - [ ] rg -n 'fetchPlacesResults\(' supabase/functions -g '!*_shared*' -g '!*test*' → cada chamada precedida da checagem de teto (teste de guarda passa)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: O23-teto-places → resolvido (E063)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E064 — Decidir a chave do Google Maps novo com o teto já em vigor

- **Rastreio:** O23-use_places_api_new
- **Onda / ordem:** onda 3 · depois de E063 · paralelizável com E058–E061
- **Objetivo de negócio:** a consulta paga só liga com limite e data combinada.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D02
- **Contexto mínimo:** O23-use_places_api_new (`auditoria-orfaos/2026-12-23`): O código já obedece à chave (#730). Falta decidir se liga e confirmar que a versão nova da gmaps-proxy foi publicada (deploy pendente na issue #750).
- **Escopo — fazer:**
  1. Corrigir antes o teto por consulta (O23-teto-places).
  2. Ligar em janela combinada e conferir o cartão de consumo no dia seguinte.
- **Escopo — NÃO fazer:** Não apagar o que tem chamador; conferir com rg antes.
- **Arquivos/objetos esperados:** `src/components/lux/PlacesApiNewToggle.tsx`, `supabase/functions/gmaps-proxy/index.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] places_api_usage do mês cresce no número de palavras-chave usadas no teste
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: O23-use_places_api_new → resolvido (E064)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E065 — Reenviar e-mail recusado sem travar a fila nem duplicar envio

- **Rastreio:** Q03-061, A-132
- **Onda / ordem:** onda 3 · depois de E006 · paralelizável com E058–E061
- **Objetivo de negócio:** cliente não fica sem e-mail e não recebe duas vezes.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Q03-061 (`03`): Quando o envio falha, a reserva fica gravada como `failed` e o destinatário é reagendado para 1 hora depois. · A-132 (`12` §4.7): A reserva antes do envio existe no código e no índice único, mas nenhum teste prova que dois disparos sobrepostos enviam uma vez só.
- **Escopo — fazer:**
  1. (Q03-061) Em campaign-dispatch, ao receber 23505, tentar retomar a reserva: UPDATE … SET delivery_status='sending' WHERE recipient_id, step_index e delivery_status='failed' RETURNING id; se voltar linha, seguir com o envio.
  2. (Q03-061) Se a reserva existente for sending/sent/needs_review, não enviar e reagendar next_action_at para sair do topo da fila.
  3. (Q03-061) Limitar tentativas por etapa (ex.: 3) e marcar o destinatário como falho ao esgotar.
  4. (Q03-061) Tela: ações 'reenviar' e 'dar como enviado' para itens em revisão.
  5. (Q03-061) Testes junto do A-132.
  6. (A-132) Extrair reserva/envio/confirmação de um destinatário para campaign-dispatch/envio.ts com provedor injetável.
  7. (A-132) Testar: 2 execuções com a mesma reserva → 1 envio; provedor recusa → próxima execução tenta de novo; confirmação falha → não reenvia.
  8. (A-132) Juntar com a correção Q03-061 no mesmo deploy.
- **Escopo — NÃO fazer:** Nunca reenviar automaticamente mensagem presa em sending/needs_review: pode duplicar; Não enviar e-mail real no teste; não alterar a política de revisão humana.
- **Arquivos/objetos esperados:** `supabase/functions/campaign-dispatch/index.ts`, `src/components/lux/campaigns/CampaignTrackingDrawer.tsx`, `campaign-dispatch/envio.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] Teste da tela: reenviar e dar como enviado chamam a função e mudam o status → passa
  - [ ] npx vitest run supabase/functions/campaign-dispatch → passa
  - [ ] Mutação: enviar antes de reservar → teste vermelho
  - [ ] Teste: provedor falha 1x e depois aceita → 1 mensagem `sent` e etapa avançada
  - [ ] Teste: 25 destinatários com reserva failed + 1 novo → o novo é enviado no mesmo ciclo
  - [ ] Teste: reserva `sent` + nova execução → 0 envios
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-132, Q03-061 → resolvido (E065)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E066 — Medir o que a leitura da caixa de e-mail realmente exige

- **Rastreio:** DLG-DPA-S4-3
- **Onda / ordem:** onda 3 · depois de E002 · paralelizável com E060, E062, E070, E072
- **Objetivo de negócio:** o sistema pede só o acesso que usa.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DLG-DPA-S4-3 (`docs/LGPD*`): O DPA pede cláusula ou redução do escopo gmail.readonly/Mail.Read. Depois disso entraram calendar.events e Calendars.ReadWrite, que não constam do DPA nem do DPIA.
- **Escopo — fazer:**
  1. Verificar na edge email-poll-replies que chamadas exigem corpo da mensagem.
- **Escopo — NÃO fazer:** Não mudar escopo de conta já conectada sem avisar quem conectou.
- **Arquivos/objetos esperados:** `supabase/functions/email-poll-replies/index.ts`, `supabase/functions/email-oauth-connect/index.ts`, `docs/LGPD-DPA.md`, `docs/LGPD-DPIA.md`.
- **Checklist de conclusão:**
  - [x] Lista de chamadas da função e do escopo que cada uma exige anexada
  - [x] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
  - [ ] Matriz atualizada: parte desta etapa feita em DLG-DPA-S4-3
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).

#### Resultado (2026-12-27)

**Decisão de fluxo: seguir para a E067** (depende da D19). Nenhuma chamada pede o corpo inteiro da mensagem.
Medido por leitura do código; nenhuma chamada real foi feita ao Google ou à Microsoft.

| Chamada (arquivo:linha) | Lê conteúdo? | Escopo pedido hoje | O que a chamada exige |
| --- | --- | --- | --- |
| Gmail: listar mensagens com `q=` (`email-poll-replies/index.ts:345`) | não (só ids) | `gmail.readonly` | `gmail.readonly`: `q` é recusado com `gmail.metadata` |
| Gmail: ler mensagem com `format=metadata` (`email-poll-replies/index.ts:354`) | cabeçalhos e `snippet` (trecho do texto) | `gmail.readonly` | `gmail.metadata` atende |
| Outlook: listar a caixa de entrada (`email-poll-replies/index.ts:389`) | cabeçalhos e `bodyPreview` (trecho do texto) | `Mail.Read` | `Mail.Read`, porque pede `bodyPreview` |
| Gmail e Outlook: enviar (`campaign-dispatch`, `_shared/email-da-organizacao.ts`) | não | `gmail.send` / `Mail.Send` | os mesmos |
| Google: perfil ao conectar (`email-oauth-callback/index.ts:102`) | não | `userinfo.email`, `openid` | os mesmos |
| Microsoft: perfil ao conectar, `/me` (`email-oauth-callback/index.ts:119`) | não | `User.Read` **não é pedido** | `User.Read` (NÃO VERIFICADO: pode vir do registro do app no Azure) |
| Google Agenda: criar, alterar e ler evento na agenda principal (`calendar-sync/index.ts:417,445,471`) | evento | `calendar.events` | `calendar.events.owned` atende (menor) |
| Outlook Agenda: as mesmas três (`calendar-sync/index.ts:418,446,472`) | evento | `Calendars.ReadWrite` | o mesmo |

A renovação de token não pede escopo novo. As duas leituras gravam `_body: null`.

Para a E067:

- Gmail só troca para `gmail.metadata` **junto com código**: tirar o `q=`, listar por `labelIds=INBOX` e filtrar a
  data na função (ou usar `history.list`). Com o escopo trocado e o código como está, a leitura falha.
- Com `gmail.metadata` o `snippet` pode não vir (NÃO VERIFICADO); a tela já esconde o trecho vazio.
- Outlook: `Mail.ReadBasic` só serve sem o `bodyPreview`, e falta provar que `internetMessageHeaders` continua
  vindo (NÃO VERIFICADO).
- Acredita-se que `gmail.metadata` também seja escopo "restrito" no Google, com a mesma verificação do
  `gmail.readonly` (NÃO VERIFICADO).
- Produção: `email_accounts` com 0 linhas no retrato de 2026-12-27; não há conta conectada a avisar.

Fontes: escopos do Google nos arquivos `gmail.v1.json` (revisão 20261201) e `calendar.v3.json` (20261030) do
pacote `google-api-python-client` 2.204.1. Microsoft: NÃO VERIFICADO na documentação (`learn.microsoft.com`
bloqueado pela rede da sessão).

Achados fora do escopo, que afetam o teste "respostas continuam sendo achadas" da E067:

- O envio grava o `Message-ID` com `<>` (`campaign-dispatch/index.ts:1064`) e a leitura procura sem
  (`normalizeMsgId`): o casamento por cabeçalho nunca acontece; no Gmail só resta o `thread_id`.
- O envio pelo Outlook não grava identificador nenhum (`sendOutlook` devolve tudo nulo): nenhuma resposta do
  Outlook é reconhecida hoje.

### E067 — Separar a agenda e reduzir a permissão pedida ao conectar e-mail

- **Rastreio:** DLG-DPA-S4-3
- **Onda / ordem:** onda 3 · depois de E066 · paralelizável com E070, E072–E074
- **Objetivo de negócio:** a pessoa conecta o e-mail sem entregar agenda e caixa inteira.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D19
- **Contexto mínimo:** DLG-DPA-S4-3 (`docs/LGPD*`): O DPA pede cláusula ou redução do escopo gmail.readonly/Mail.Read. Depois disso entraram calendar.events e Calendars.ReadWrite, que não constam do DPA nem do DPIA.
- **Escopo — fazer:**
  1. Separar o escopo de agenda em conexão opcional em email-oauth-connect.
  2. Trocar a leitura por escopo menor se o teste provar que respostas continuam sendo achadas.
- **Escopo — NÃO fazer:** Não mudar escopo de conta já conectada sem avisar quem conectou.
- **Arquivos/objetos esperados:** `supabase/functions/email-oauth-connect/index.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Tela de consentimento do Google mostra só os escopos aprovados
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em DLG-DPA-S4-3
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).
