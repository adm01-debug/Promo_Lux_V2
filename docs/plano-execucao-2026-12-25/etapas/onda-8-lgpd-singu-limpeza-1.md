# Onda 8: LGPD, ecossistema e limpeza final — E174 a E181

Objetivo da onda: os dados pessoais seguem a lei, a empresa achada chega ao Singu e o que morreu sai do sistema. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E160 --> E174
  E174 --> E175 & E180
  E029 --> E176
  E068 --> E176
  E175 --> E176
  E050 --> E177
  E156 --> E178
  E141 --> E179
  E067 --> E180
  E179 --> E180
  E180 --> E181 & E182
  E181 --> E183
  E070 --> E184
  E184 --> E185
  E075 --> E186
  E185 --> E186
  E186 --> E187
  E087 --> E188
  E111 --> E188
  E147 --> E189
  E188 --> E189
  subgraph fim [todas as etapas da onda]
    E190
  end
```

### E174 — Definir o que sai e o que fica na eliminação e cobrir as tabelas novas

- **Rastreio:** DLG-LGPD-S4
- **Onda / ordem:** onda 8 · depois de E160 · paralelizável com E178, E184, E185, E187
- **Objetivo de negócio:** o pedido de exclusão alcança todos os dados da pessoa.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D41
- **Contexto mínimo:** DLG-LGPD-S4 (`docs/LGPD*`): Ao vencer o prazo, o sistema troca nome e foto do perfil e os contatos nas tabelas da empresa, mas o usuário de login continua existindo, com o e-mail, e o vínculo com a empresa (…)
- **Escopo — fazer:**
  1. Definir com o encarregado a lista do que sai e do que fica como prova (consent_records, data_subject_requests, account_deletion_requests, login_attempts).
  2. Estender erase_subject_data para organization_invites, message_logs e login_attempts, com casos em scripts/sql/check-dsar-erasure.sql.
- **Escopo — NÃO fazer:** Não apagar audit_logs nem rodar eliminação em conta real para testar.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `scripts/sql/check-dsar-erasure.sql`, `supabase/functions/scim/index.ts`, `src/components/lux/settings/AccountDeletionPanel.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Teste em banco efêmero: e-mail do titular some das tabelas da lista
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em DLG-LGPD-S4
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E175 — Encerrar o login de quem teve a conta eliminada

- **Rastreio:** DLG-LGPD-S4
- **Onda / ordem:** onda 8 · depois de E174 · paralelizável com E177–E180
- **Objetivo de negócio:** quem pediu exclusão não continua com acesso.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D41
- **Contexto mínimo:** DLG-LGPD-S4 (`docs/LGPD*`): Ao vencer o prazo, o sistema troca nome e foto do perfil e os contatos nas tabelas da empresa, mas o usuário de login continua existindo, com o e-mail, e o vínculo com a empresa (…)
- **Escopo — fazer:**
  1. Criar passo que anonimiza e bloqueia o usuário no Auth via edge com service_role, chamado pelo fluxo de vencimento, e encerra o vínculo.
  2. Para dados espelhados, tratar na origem (Singu e Departamento Pessoal) e documentar.
  3. Ajustar docs/LGPD.md, ROPA e o texto da tela.
- **Escopo — NÃO fazer:** Não apagar audit_logs nem rodar eliminação em conta real para testar.
- **Arquivos/objetos esperados:** `supabase/functions/scim/index.ts`, `src/components/lux/settings/AccountDeletionPanel.tsx`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] teste em banco efêmero: após process_due_account_deletions, o e-mail do titular não aparece em organization_invites, message_logs nem auth.users -> 0 linhas
  - [ ] login com a conta eliminada -> recusado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: DLG-LGPD-S4 → resolvido (E175)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E176 — Criar o canal público para pedido de acesso ou exclusão

- **Rastreio:** DLG-DPIA-S6-1
- **Onda / ordem:** onda 8 · depois de E029, E068, E175 · paralelizável com E177, E178, E182, E183
- **Objetivo de negócio:** quem foi prospectado consegue pedir a exclusão sem ter conta.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D41
- **Contexto mínimo:** DLG-DPIA-S6-1 (`docs/LGPD*`): Quem não é usuário só pode escrever ao encarregado. O próprio DPIA declara a lacuna. Falta um formulário público que abra o pedido com prazo de atendimento, com confirmação por (…)
- **Escopo — fazer:**
  1. Criar edge pública com limite por IP e verificação antirrobô que grava o pedido como pendente de confirmação.
  2. Confirmar por link enviado ao e-mail informado antes de abrir o prazo.
  3. Formulário em src/pages/PrivacyPolicy.tsx e aviso ao admin e ao encarregado.
  4. Atualizar DPIA, LGPD.md e testes.
- **Escopo — NÃO fazer:** Nunca devolver ao visitante se o e-mail existe na base.
- **Arquivos/objetos esperados:** `src/pages/PrivacyPolicy.tsx`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] POST sem login com e-mail válido -> 202 e nenhum dado do titular na resposta
  - [ ] após confirmar, o pedido aparece no painel LGPD com prazo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: DLG-DPIA-S6-1 → resolvido (E176)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E177 — Registrar cada exportação de planilha com dado pessoal

- **Rastreio:** I05-G7
- **Onda / ordem:** onda 8 · depois de E050 · paralelizável com E175, E176, E178, E180
- **Objetivo de negócio:** a empresa sabe quem levou qual lista.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** I05-G7 (`05`): Mudanças em contatos já são auditadas, mas exportar empresas, contatos Lusha ou resultados em CSV pela tela não grava quem baixou, quando e quantas linhas.
- **Escopo — fazer:**
  1. Migration: função `registrar_exportacao(org, tela, linhas)` que grava em `audit_logs` com ação 'execute', só para membro da organização.
  2. Chamar a função nos pontos de exportação que têm dado pessoal, sem bloquear o download se o registro falhar.
  3. Atualizar docs/LGPD.md e cobrir com teste.
- **Escopo — NÃO fazer:** Não gravar o conteúdo exportado. A proteção contra fórmula no CSV é a A-089.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `src/lib/exportCSV.ts`, `src/components/lux/CompaniesView.tsx`, `src/components/lux/LushaIntelligenceView.tsx`, `src/components/lux/monitoring/InstagramResultsPanel.tsx`, `src/components/lux/monitoring/JobDetailsSheet.tsx`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select count(*) from audit_logs where action='execute' and metadata->>'tipo'='exportacao_csv' -> >= 1 depois de um download (coluna metadata já existe em audit_logs)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: I05-G7 → resolvido (E177)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E178 — Limpar dado pessoal dos registros técnicos

- **Rastreio:** F01-AFL11
- **Onda / ordem:** onda 8 · depois de E156 · paralelizável com E174–E177
- **Objetivo de negócio:** telefone e e-mail de cliente não ficam em log.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** F01-AFL11 (`01`): O plano de conformidade prometia retirar dado pessoal dos registros das funções. Existe mascaramento na leitura do banco e um caso isolado no cliente da Lusha, mas nenhum filtro (…)
- **Escopo — fazer:**
  1. Criar função de limpeza em supabase/functions/_shared (e-mail, telefone, CPF/CNPJ de pessoa, token).
  2. Aplicar no registrador comum e nas funções lusha-*, oracle-*, email-* e campaign-*.
  3. Teste com mensagens de erro reais anonimizadas.
- **Escopo — NÃO fazer:** Não reescrever todos os logs; não alterar a trilha de auditoria.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/lusha-client.ts`, `supabase/functions/_shared/tracing.ts`.
- **Checklist de conclusão:**
  - [ ] Teste: log com 'fulano@empresa.com' e '(41) 99999-0000' sai mascarado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: F01-AFL11 → resolvido (E178)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E179 — Descartar tentativas de login no prazo escolhido

- **Rastreio:** DLG-ROPA-S1-2
- **Onda / ordem:** onda 8 · depois de E141 · paralelizável com E175, E184, E185, E187
- **Objetivo de negócio:** o sistema cumpre o prazo que a política promete.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D35 — **respondida em 26/12/2026 pelo dono: guardar para sempre, sem expurgo.** O escopo abaixo (prune de 90 dias) está **anulado**; vale a tarefa #193 do Promo_Ecossistema.
- **Contexto mínimo:** DLG-ROPA-S1-2 (`docs/LGPD*`): A tabela login_attempts nasceu em 23/12 sem expurgo, de propósito, à espera do dono. A política pública diz que registro de acesso fica 90 dias.
- **Escopo — fazer:**
  1. Com o sim, migration com prune_login_attempts(90) e inclusão no job daily-log-retention.
  2. Anotar o prazo no ROPA.
- **Escopo — NÃO fazer:** Não apagar nada antes da resposta.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/migrations/20261223190000_registro_de_tentativas_de_login.sql`, `src/pages/PrivacyPolicy.tsx`, `docs/contexto/supabase/cron.md` (na branch `contexto`).
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] grep -c prune_login_attempts docs/contexto/supabase/cron.md -> 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [x] Inventário atualizado: DLG-ROPA-S1-2 → **resolvido sem expurgo** (decisão do dono, 26/12/2026; tarefa #193, PR com `read_login_attempts_pagina` e política corrigida). `grep -c prune_login_attempts docs/contexto/supabase/cron.md` fica em 0 de propósito: o dono decidiu guardar tudo.
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E180 — Atualizar registro de operações, impacto e fichas de operadores

- **Rastreio:** DLG-ROPA-S1, DLG-DPIA-S2, A-153, DLG-DPA-S4-3
- **Onda / ordem:** onda 8 · depois de E067, E174, E179 · paralelizável com E175, E177, E184, E185
- **Objetivo de negócio:** a documentação LGPD descreve o sistema de hoje.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DLG-ROPA-S1 (`docs/LGPD*`): Registro de operações LGPD não cobre dados que entraram em (…) · DLG-DPIA-S2 (`docs/LGPD*`): Relatório de impacto e LGPD.md descrevem como aberto o que (…) · A-153 (`12` §4.9): Política de privacidade e fichas LGPD não citam os (…) · DLG-DPA-S4-3 (`docs/LGPD*`): Conexão de e-mail pede leitura da caixa inteira e agora (…)
- **Escopo — fazer:**
  1. (DLG-ROPA-S1) Remedir colunas pessoais pelo snapshot.json e listar todas as tabelas.
  2. (DLG-ROPA-S1) Acrescentar as operações 12 (espelho), 13 (mensagens) e 14 (segurança de login) com finalidade, base, retenção e origem.
  3. (DLG-ROPA-S1) Atualizar §2 e §4 com os números de hoje.
  4. (DLG-DPIA-S2) Atualizar R2, R6 e R10 do DPIA com evidência de produção e data.
  5. (DLG-DPIA-S2) Trocar 'aguardando merge' em LGPD.md.
  6. (DLG-DPIA-S2) Atualizar o rodapé 'Última atualização'.
  7. (A-153) Medir em cada edge o campo exato enviado (message-send, salesforce-sync, pipedrive-sync, calendar-sync, push-send, gmaps-proxy) e marcar 'só quando o cliente conecta' onde for o caso.
  8. (A-153) Acrescentar uma linha por operador novo em docs/LGPD-DPA.md §1 e corrigir 'dez destinos' na linha 43.
  9. (A-153) Atualizar docs/LGPD-ROPA.md (coluna Operadores e §3) e docs/LGPD.md §1.
  10. (DLG-DPA-S4-3) Atualizar DPA e DPIA com a justificativa do que ficar.
- **Escopo — NÃO fazer:** Não copiar dado pessoal para o documento; Não declarar operador que o código não chama; não mexer na lógica das integrações; Não mudar escopo de conta já conectada sem avisar quem conectou.
- **Arquivos/objetos esperados:** `docs/LGPD-ROPA.md`, `docs/LGPD.md`, `docs/LGPD-DPIA.md`, `src/pages/PrivacyPolicy.tsx`, `docs/LGPD-DPA.md`.
- **Checklist de conclusão:**
  - [ ] for t in mirror_employees mirror_contacts message_logs login_attempts consent_records push_subscriptions organization_invites; do grep -q $t docs/LGPD-ROPA.md || echo FALTA $t; done -> vazio
  - [ ] URL de autorização sem opção de agenda -> não contém calendar nem Calendars
  - [ ] teste de resposta detectada com o escopo novo -> passa
  - [ ] grep -nE 'aguardando$|aguardando merge|até a migration' docs/LGPD.md docs/LGPD-DPIA.md -> vazio
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: DLG-ROPA-S1, DLG-DPA-S4-3, DLG-DPIA-S2 → resolvido (E180)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E181 — Atualizar a política de privacidade publicada

- **Rastreio:** A-153
- **Onda / ordem:** onda 8 · depois de E180 · paralelizável com E182, E184–E186
- **Objetivo de negócio:** o visitante lê a lista real de quem recebe os dados.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-153 (`12` §4.9): O problema original foi corrigido (11 operadores, dado de pessoa física, IA e transferência internacional publicados em 17/12).
- **Escopo — fazer:**
  1. Atualizar src/pages/PrivacyPolicy.tsx (Com quem compartilhamos, Transferência internacional) e ATUALIZADA_EM.
- **Escopo — NÃO fazer:** Não declarar operador que o código não chama; não mexer na lógica das integrações.
- **Arquivos/objetos esperados:** `src/pages/PrivacyPolicy.tsx`, `supabase/functions/message-send/index.ts`, `supabase/functions/pipedrive-sync/pipedrive.ts`, `supabase/functions/salesforce-sync/index.ts`, `supabase/functions/email-oauth-connect/index.ts`.
- **Checklist de conclusão:**
  - [ ] for p in Salesforce Pipedrive Twilio WhatsApp Cloudflare OpenStreetMap; do grep -qi "$p" src/pages/PrivacyPolicy.tsx && grep -qi "$p" docs/LGPD-DPA.md || echo FALTA $p; done -> nenhuma linha
  - [ ] grep -c 'dez destinos' docs/LGPD-DPA.md -> 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-153 → resolvido (E181)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).
