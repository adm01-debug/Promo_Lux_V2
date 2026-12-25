# Onda 3: Gasto, campanhas e integrações — E068 a E078

Objetivo da onda: nenhum serviço pago gasta sem limite, e campanha, relatório e integração passam a rodar de verdade. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E068 — Conectar a caixa corporativa que envia relatórios e campanhas

- **Rastreio:** A-062, A-067
- **Onda / ordem:** onda 3 · depois de E067 · paralelizável com E070, E072, E074, E075
- **Objetivo de negócio:** relatórios e campanhas deixam de falhar por falta de remetente.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D03
- **Contexto mínimo:** A-062 (`12` §4.4): O código está resolvido e no ar: o motivo do pulo é gravado (42 execuções registradas hoje). O e-mail continua não saindo porque nenhuma conta está conectada. · A-067 (`12` §4.4): O impedimento técnico dos destinatários caiu: o banco tem índice único total em (campaign_id, stakeholder_id), igual ao `onConflict` do código.
- **Escopo — fazer:**
  1. (A-062) Dono: conectar a conta em API & Webhooks > contas de e-mail (depende dos segredos GOOGLE_OAUTH_* ou MS_OAUTH_* no Supabase).
  2. (A-067) Dono: conectar a caixa de e-mail (mesma ação da A-062).
- **Escopo — NÃO fazer:** Não criar provedor de envio novo (Resend etc.) nem apagar agendamento sem o dono confirmar; Não disparar para contato externo como teste. Não mudar o texto do dono.
- **Arquivos/objetos esperados:** `supabase/functions/send-scheduled-reports/index.ts`, `supabase/functions/_shared/registro-de-pulo-do-relatorio.ts`, `src/components/lux/analytics/ScheduledReportsTab.tsx`, `supabase/functions/campaign-enqueue-recipients/index.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `select count(*) from email_accounts` → 1 ou mais
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-062, A-067
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E069 — Provar o relatório agendado e desligar os agendamentos de teste

- **Rastreio:** A-062
- **Onda / ordem:** onda 3 · depois de E068 · paralelizável com E070–E073
- **Objetivo de negócio:** o gestor recebe o relatório no dia combinado.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D03
- **Contexto mínimo:** A-062 (`12` §4.4): O código está resolvido e no ar: o motivo do pulo é gravado (42 execuções registradas hoje). O e-mail continua não saindo porque nenhuma conta está conectada.
- **Escopo — fazer:**
  1. Verificar a primeira execução com status 'sent' em `scheduled_report_runs` e o recebimento na caixa de destino.
  2. Rever os 28 agendamentos e desligar os que forem de teste, com o OK do dono.
- **Escopo — NÃO fazer:** Não criar provedor de envio novo (Resend etc.) nem apagar agendamento sem o dono confirmar.
- **Arquivos/objetos esperados:** `supabase/functions/send-scheduled-reports/index.ts`, `supabase/functions/_shared/registro-de-pulo-do-relatorio.ts`, `src/components/lux/analytics/ScheduledReportsTab.tsx`.
- **Checklist de conclusão:**
  - [ ] select count(*) from email_accounts where active -> >= 1
  - [ ] select count(*) from scheduled_report_runs where status='sent' -> >= 1
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
  - [ ] Inventário atualizado: A-062 → resolvido (E069)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** parar o teste e voltar ao estado anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E070 — Registrar se funil e campanhas ficam no Lux ou em outro sistema

- **Rastreio:** C-10
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E066–E069
- **Objetivo de negócio:** os sistemas da empresa param de disputar a mesma tarefa.
- **Tipo:** docs · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D04
- **Contexto mínimo:** C-10 (`13`): Pipeline (Deals) e Campanhas seguem no menu do Lux. Pelo manual, pedido e cadência são do Champions, envio é do Zapp e cadastro de cliente é do Singu.
- **Escopo — fazer:**
  1. Dono: decidir e registrar a decisão num ADR em docs/adr/.
  2. Se restringir: esconder Campanhas e as etapas de venda por configuração, sem apagar dados.
  3. Ajustar o manual em promo-ecossistema-docs com o que for decidido.
- **Escopo — NÃO fazer:** Não apagar telas, tabelas ou os 6 negócios antes da decisão. Afeta A-062, A-067 e A-097.
- **Arquivos/objetos esperados:** `src/components/lux/layout/nav-items.ts`, `supabase/functions/oracle-push-crm/index.ts`.
- **Checklist de conclusão:**
  - [ ] ls docs/adr | rg -i 'fronteira' -> 1 arquivo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: C-10 → resolvido (E070)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E071 — Enviar a primeira campanha para um grupo interno pequeno

- **Rastreio:** A-067
- **Onda / ordem:** onda 3 · depois de E065, E068, E070 · paralelizável com E069, E074–E076
- **Objetivo de negócio:** a primeira campanha a clientes sai com o caminho já provado.
- **Tipo:** verificação · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D04; D03
- **Contexto mínimo:** A-067 (`12` §4.4): O impedimento técnico dos destinatários caiu: o banco tem índice único total em (campaign_id, stakeholder_id), igual ao `onConflict` do código.
- **Escopo — fazer:**
  1. Dono: escrever a mensagem de uma das 3 campanhas.
  2. Enfileirar um grupo interno pequeno e conferir o envio, o link de descadastro e o rastreio de abertura e clique.
  3. Registrar o resultado e só então liberar volume.
- **Escopo — NÃO fazer:** Não disparar para contato externo como teste. Não mudar o texto do dono.
- **Arquivos/objetos esperados:** `supabase/functions/campaign-enqueue-recipients/index.ts`.
- **Checklist de conclusão:**
  - [ ] select count(*) from campaign_recipients -> >= 1
  - [ ] select count(*) from campaign_events -> >= 1 depois do envio de teste
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
  - [ ] Inventário atualizado: A-067 → resolvido (E071)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** parar o teste e voltar ao estado anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E072 — Provar em produção a sondagem de caixa de e-mail e fechar o caminho

- **Rastreio:** A-070
- **Onda / ordem:** onda 3 · depois de E006 · paralelizável com E066–E069
- **Objetivo de negócio:** o selo de e-mail verificado diz a verdade.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D20
- **Contexto mínimo:** A-070 (`12` §4.4): O código está pronto e a tela pede a sondagem, mas não há prova de que o Supabase deixe sair pelas portas 25 e 587; o próprio código avisa que a 25 costuma ser bloqueada.
- **Escopo — fazer:**
  1. Chamar `email-verify` em produção com check_smtp=true para uma caixa própria e uma inexistente do mesmo domínio e anotar o campo `smtp`.
  2. Se for conclusivo: trocar REMETENTE_SONDAGEM por um endereço de domínio próprio e encerrar.
  3. Se for sempre 'indefinido': desligar `check_smtp` em `EmailVerifyBadge.tsx`, retirar o botão de permutação e registrar o limite em docs/agentes/servicos-externos.md.
- **Escopo — NÃO fazer:** Não sondar listas de contatos reais no teste. Não contratar API paga sem o dono.
- **Arquivos/objetos esperados:** `src/components/lux/lusha/EmailVerifyBadge.tsx`, `supabase/functions/email-verify/index.ts`.
- **Checklist de conclusão:**
  - [ ] Resposta de email-verify para caixa própria: smtp='entregavel' ou 'catch_all' -> funciona; 'indefinido' nas duas -> porta fechada
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-070 → resolvido (E072)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E073 — Checar o e-mail enriquecido e tirar contato inexistente da campanha

- **Rastreio:** I05-P2
- **Onda / ordem:** onda 3 · depois de E065, E072 · paralelizável com E067, E069, E074, E075
- **Objetivo de negócio:** campanha não queima a reputação do domínio com e-mail morto.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D20
- **Contexto mínimo:** I05-P2 (`05`): A verificação só roda quando alguém clica no selo. `oracle-enrich-contact` não chama `email-verify`, e a montagem de destinatários (que usa `stakeholders`) não cruza o e-mail com (…)
- **Escopo — fazer:**
  1. Depois do resultado da A-070, extrair a checagem de sintaxe e MX de `email-verify` para `_shared/` e gravar `email_validation_status` ao salvar o e-mail enriquecido.
  2. Em `campaign-enqueue-recipients` e `_shared/lista-destinatarios.ts`, buscar os e-mails 'invalido' ou 'inexistente' de `lusha_contacts` da organização, excluí-los como já se faz com `email_suppressions` e informar quantos ficaram de fora.
  3. Testes: contato marcado como inexistente não entra na lista.
- **Escopo — NÃO fazer:** Não bloquear contato nunca verificado (status nulo). Não depender de SMTP se a A-070 mostrar porta fechada.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/__tests__/lista-destinatarios.test.ts`, `supabase/functions/campaign-enqueue-recipients/index.ts`, `supabase/functions/_shared/lista-destinatarios.ts`, `supabase/functions/email-verify/index.ts`.
- **Checklist de conclusão:**
  - [ ] npx vitest run supabase/functions/_shared/__tests__/lista-destinatarios.test.ts -> passa com o caso novo
  - [ ] rg -c 'email_validation_status' supabase/functions/campaign-enqueue-recipients/index.ts supabase/functions/_shared/lista-destinatarios.ts -> >= 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-P2 → resolvido (E073)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E074 — Disparar webhook para mudança feita por qualquer membro

- **Rastreio:** A-068
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E067, E068, E071, E073
- **Objetivo de negócio:** sistema integrado não perde evento de colega.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-068 (`12` §4.4): A função `enqueue_webhook_event` ainda filtra por `user_id = v_user_id`. Falta usar só a organização e gravar a entrega em nome do dono do webhook.
- **Escopo — fazer:**
  1. Criar migration que redefine `enqueue_webhook_event` a partir da versão de produção: filtrar por organization_id, active, deleted_at e evento; gravar `webhook_deliveries.user_id` com o user_id do webhook.
  2. Acrescentar em `scripts/sql/check-auth-gates.sql` um bloco com 2 usuários da mesma organização e 1 de outra, com ROLLBACK.
  3. Atualizar `docs/webhooks.md` dizendo que o evento vale para qualquer membro da organização.
  4. Conferir a definição nova no retrato do banco depois da aplicação.
- **Escopo — NÃO fazer:** Preservar a guarda `lux.exclusao_de_workspace` e o filtro da lixeira. Não mudar o formato do payload.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/check-auth-gates.sh`, `scripts/sql/check-auth-gates.sql`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] rg -c 'user_id = v_user_id' na definição de enqueue_webhook_event do retrato -> 0
  - [ ] bash scripts/check-auth-gates.sh -> passa, com o bloco novo: colega dispara, outra organização não dispara
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-068 → resolvido (E074)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E075 — Aplicar a decisão sobre webhooks de saída com uma entrega provada

- **Rastreio:** A-227
- **Onda / ordem:** onda 3 · depois de E074 · paralelizável com E068, E071, E073, E076
- **Objetivo de negócio:** o recurso passa a ter uso ou sai da tela.
- **Tipo:** config · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D21
- **Contexto mínimo:** A-227 (`12` §4.4): Tela, fila, despachante e assinatura funcionam no código, mas `webhooks` e `webhook_deliveries` têm 0 linhas. Falta decidir se o recurso fica.
- **Escopo — fazer:**
  1. Dono: decidir manter ou remover.
  2. Se manter: depois da A-068, cadastrar um webhook interno (n8n) e provar uma entrega com sucesso e uma repetição.
  3. Se remover: retirar tela, cron e função numa mesma PR.
- **Escopo — NÃO fazer:** Não cadastrar endereço de terceiro.
- **Arquivos/objetos esperados:** `src/hooks/useWebhooks.ts`.
- **Checklist de conclusão:**
  - [ ] select status, count(*) from webhook_deliveries group by 1 -> 'success' >= 1 depois da prova
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-227 → resolvido (E075)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E076 — Descartar da resposta da IA o que não foi pedido na extração de sites

- **Rastreio:** I05-F1
- **Onda / ordem:** onda 3 · depois de E006 · paralelizável com E071, E075, E079, E080
- **Objetivo de negócio:** dado inventado não entra na ficha da empresa.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-F1 (`05`): `web-scrape-extract` grava qualquer JSON que a IA devolver em `extracted_json`, sem conferir com o schema pedido.
- **Escopo — fazer:**
  1. Criar função pura em `_shared/web-scrape/` que mantém só as chaves do schema pedido, confere o tipo e devolve a lista do que foi descartado; com teste.
  2. Usar a função antes do update e devolver `descartados` na resposta e no painel.
- **Escopo — NÃO fazer:** Não ligar a raspagem de sites (A-055 é decisão à parte).
- **Arquivos/objetos esperados:** `supabase/functions/_shared/__tests__/web-scrape.test.ts`, `supabase/functions/web-scrape-extract/index.ts`, `src/components/lux/monitoring/WebScrapeExtractPanel.tsx`.
- **Checklist de conclusão:**
  - [ ] npx vitest run supabase/functions/_shared/__tests__/web-scrape.test.ts -> passa com caso de chave extra e tipo errado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-F1 → resolvido (E076)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E077 — Rodar o piloto de raspagem de sites e provar Instagram e avaliações

- **Rastreio:** A-055, A-054, I05-F10
- **Onda / ordem:** onda 3 · depois de E076 · paralelizável com E079, E081–E083
- **Objetivo de negócio:** o dono decide com número se a coleta vale a pena.
- **Tipo:** verificação · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D22
- **Contexto mínimo:** A-055 (`12` §4.3): Raspagem de sites e Instagram nunca produziu resultado · A-054 (`12` §4.3): Avaliações de empresa ainda sem nenhum registro · I05-F10 (`05`): Site feito só em JavaScript sempre falha na raspagem
- **Escopo — fazer:**
  1. (A-055) Com o sim, ligar web_scrape_enabled e enfileirar 5 sites de teste.
  2. (A-055) Conferir resultados e fila de erros por 24 h antes de abrir aos usuários.
  3. (A-055) Instagram: com chave, 1 perfil de prova; sem chave, esconder o painel de enfileirar e pausar o cron instagram-worker-1min.
  4. (A-054) Rodar 1 busca pequena com avaliações extras ligadas e conferir company_reviews.
  5. (A-054) Se vier vazio, comparar a resposta real do fornecedor com extrairReviews e corrigir com teste.
  6. (I05-F10) Medir no piloto.
  7. (I05-F10) Se passar do corte, criar executor externo atrás de chave e teto de gasto.
- **Escopo — NÃO fazer:** Não ligar nenhuma das duas sem o sim do dono (custo e termos de terceiros); Não ligar avaliações extras por padrão; Não tentar rodar navegador dentro da função do Supabase.
- **Arquivos/objetos esperados:** `supabase/functions/web-scrape-worker/index.ts`, `supabase/functions/_shared/hiker-client.ts`, `supabase/functions/_shared/scrape-results-save.ts`, `supabase/functions/_shared/schemas.ts`, `src/components/lux/GmapsScraperView.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Proporção de `spa_empty_shell` do piloto registrada
  - [ ] select count(*) from public.company_reviews → > 0 depois da busca de prova
  - [ ] select count(*) from public.web_scrape_results → ≥ 1 após a prova
  - [ ] select is_enabled from public.feature_flags where flag_key='web_scrape_enabled' → o valor decidido
  - [ ] select count(*) from web_scrape_dead_letter where failure_reason='spa_empty_shell' -> comparado ao total de tarefas do piloto
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
  - [ ] Inventário atualizado: A-054, A-055, I05-F10 → resolvido (E077)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** parar o teste e voltar ao estado anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E078 — Ligar ou remover o botão de buscar contato no site da empresa

- **Rastreio:** I05-F2
- **Onda / ordem:** onda 3 · depois de E077 · paralelizável com E079–E082
- **Objetivo de negócio:** a descoberta de páginas vira contato na ficha ou sai do sistema.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D22
- **Contexto mínimo:** I05-F2 (`05`): A função `web-scrape-discover` e o hook `useDescobrirPaginasWebScrape` existem, sem nenhum componente que os chame.
- **Escopo — fazer:**
  1. Dono: decidir junto com a A-055.
  2. Se sim: botão 'Buscar contato no site' na ficha da empresa (`CompanyDetailModal.tsx`) chamando o hook, e gravação do e-mail achado só se o campo estiver vazio.
  3. Se não: remover hook e função e pôr o nome em `retired.txt`.
- **Escopo — NÃO fazer:** Não rodar na base inteira.
- **Arquivos/objetos esperados:** `src/components/lux/CompanyDetailModal.tsx`, `supabase/functions/retired.txt`, `src/hooks/useWebScrape.ts`, `supabase/functions/web-scrape-discover/index.ts`, `supabase/functions/_shared/site-email.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n 'useDescobrirPaginasWebScrape' src -g '*.tsx' -> >= 1 (ou 0 no hook, se removido)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-F2 → resolvido (E078)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).
