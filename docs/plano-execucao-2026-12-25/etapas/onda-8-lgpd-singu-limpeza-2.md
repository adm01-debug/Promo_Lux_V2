# Onda 8: LGPD, ecossistema e limpeza final — E182 a E190

Objetivo da onda: os dados pessoais seguem a lei, a empresa achada chega ao Singu e o que morreu sai do sistema. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E182 — Registrar contratos de dados e a retenção do backup

- **Rastreio:** DLG-DPA-S4-1, R08-48, A-160
- **Onda / ordem:** onda 8 · depois de E180 · paralelizável com E176, E181, E183, E186
- **Objetivo de negócio:** o dono tem prova do acordo com cada fornecedor.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D42
- **Contexto mínimo:** DLG-DPA-S4-1 (`docs/LGPD*`): Contratos com operadores e base legal da transferência (…) · R08-48 (`08`): Contratos de tratamento de dados com os operadores não (…) · A-160 (`12` §4.9): Prazo de 90 dias do backup após exclusão não comprovado
- **Escopo — fazer:**
  1. (DLG-DPA-S4-1) Listar por operador se há termo de dados aceito e em que data.
  2. (DLG-DPA-S4-1) Definir com o jurídico a base do art. 33 e registrar em DPA §2.8 e ROPA §3.
  3. (DLG-DPA-S4-1) Trocar NÃO VERIFICADO por sim/não com data no DPA.
  4. (R08-48) Dono ou jurídico confere o DPA de cada operador listado em docs/LGPD-DPA.md.
  5. (R08-48) Registrar em docs/LGPD-DPA.md só data, versão e responsável.
  6. (A-160) Obter do painel ou da API de gestão do Supabase a retenção de backup do projeto.
  7. (A-160) Atualizar docs/LGPD.md §6 e §8, docs/LGPD-DPA.md e o runbook de desastre com número e data da leitura.
- **Escopo — NÃO fazer:** Não versionar contrato nem aceitar termo em nome do dono; Não publicar contrato assinado no repositório; Não contratar plano nem mudar retenção. Acesso que falta: painel ou token de gestão do Supabase.
- **Arquivos/objetos esperados:** `docs/LGPD-DPA.md`, `docs/LGPD.md`, `docs/LGPD-DPIA.md`, `docs/LGPD-ROPA.md`, `docs/runbooks/disaster-recovery.md`.
- **Checklist de conclusão:**
  - [ ] grep -n 'Backup pós-exclusão' docs/LGPD.md -> linha com data de leitura e sem NÃO VERIFICADO
  - [ ] grep -c 'NÃO VERIFICADO' docs/LGPD-DPA.md -> só linhas com motivo e data
  - [ ] Tabela de docs/LGPD-DPA.md com data preenchida para todos os operadores
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: A-160, DLG-DPA-S4-1, R08-48 → resolvido (E182)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E183 — Publicar os termos de uso se o dono decidir abrir a terceiros

- **Rastreio:** A-155
- **Onda / ordem:** onda 8 · depois de E181 · paralelizável com E176, E182, E186, E187
- **Objetivo de negócio:** cliente externo aceita uma regra escrita.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D43
- **Contexto mínimo:** A-155 (`12` §4.9): O login já não pede concordância com termos inexistentes. Falta decidir se haverá termos de uso; se sim, escrever, criar a rota e citar no login.
- **Escopo — fazer:**
  1. Com o sim do dono, receber o texto aprovado pelo jurídico.
  2. Criar src/pages/TermsOfUse.tsx e a rota pública /termos em src/App.tsx.
  3. Voltar a citar os termos em LoginCard.tsx com link real e teste de rota.
- **Escopo — NÃO fazer:** Não publicar texto jurídico escrito por IA sem aprovação do dono.
- **Arquivos/objetos esperados:** `src/App.tsx`, `src/components/lux/auth/LoginCard.tsx`, `src/pages/TermsOfUse.tsx` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] grep -c 'path="/termos"' src/App.tsx -> 1 (se aprovado) ou 0 com a decisão registrada em docs/LGPD.md
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-155 → resolvido (E183)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E184 — Desenhar o contrato de envio de empresas ao Singu

- **Rastreio:** C-08
- **Onda / ordem:** onda 8 · depois de E070 · paralelizável com E174, E179–E181
- **Objetivo de negócio:** os dois sistemas concordam no que é a mesma empresa.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** C-08 (`13`): Não existe nenhuma escrita do Lux para o Singu: o espelho só lê. Falta o envio das empresas qualificadas como `NAO_ATIVADO`, marcadas como ICP, para cair no rodízio de carteira (…)
- **Escopo — fazer:**
  1. Desenhar o contrato com o Singu: campos, chave de deduplicação (CNPJ, depois domínio), situação NAO_ATIVADO, marca de ICP e retorno do id.
- **Escopo — NÃO fazer:** Não gravar direto nas tabelas do Singu com a chave secreta usada pelo espelho. Não enviar pessoa física nem contato sem base legal definida.
- **Arquivos/objetos esperados:** `supabase/functions/sync-espelho/index.ts`, `docs/estado/06-fontes-de-entidades.md`.
- **Checklist de conclusão:**
  - [ ] Contrato com campos, chave de repetição e corte mínimo aprovado e versionado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Matriz atualizada: parte desta etapa feita em C-08
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E185 — Criar no Singu a entrada autenticada de empresas do Lux

- **Rastreio:** C-08
- **Onda / ordem:** onda 8 · depois de E184 · paralelizável com E174, E179–E181
- **Objetivo de negócio:** o Singu recebe a empresa sem duplicar cadastro.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D05
- **Contexto mínimo:** C-08 (`13`): Não existe nenhuma escrita do Lux para o Singu: o espelho só lê. Falta o envio das empresas qualificadas como `NAO_ATIVADO`, marcadas como ICP, para cair no rodízio de carteira (…)
- **Escopo — fazer:**
  1. No repositório Singu_V2: criar ponto de entrada próprio e autenticado para receber a empresa (PR separada, do sistema de lá).
- **Escopo — NÃO fazer:** Não gravar direto nas tabelas do Singu com a chave secreta usada pelo espelho. Não enviar pessoa física nem contato sem base legal definida.
- **Arquivos/objetos esperados:** `supabase/functions/sync-espelho/index.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Mesmo lote enviado 2 vezes ao ambiente de teste → 0 empresa duplicada
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em C-08
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E186 — Preparar no Lux o envio em lote e a tela de conferência

- **Rastreio:** C-08
- **Onda / ordem:** onda 8 · depois de E075, E185 · paralelizável com E181–E183, E188
- **Objetivo de negócio:** a coordenação confere e envia com um clique.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** G · **Aprovação humana:** sim
- **Decisão pendente:** D05
- **Contexto mínimo:** C-08 (`13`): Não existe nenhuma escrita do Lux para o Singu: o espelho só lê. Falta o envio das empresas qualificadas como `NAO_ATIVADO`, marcadas como ICP, para cair no rodízio de carteira (…)
- **Escopo — fazer:**
  1. No Lux: migration com `companies.singu_id`, `singu_enviado_em` e tabela de tentativas, com RLS por organização.
  2. No Lux: função `singu-push-empresas`, com lote pequeno, sem repetir envio, e tela de confirmação para coordenação.
- **Escopo — NÃO fazer:** Não gravar direto nas tabelas do Singu com a chave secreta usada pelo espelho. Não enviar pessoa física nem contato sem base legal definida.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/functions/sync-espelho/index.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Reenvio do mesmo lote não cria nova tentativa de sucesso
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em C-08
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E187 — Provar o envio ao Singu com 5 empresas escolhidas pelo dono

- **Rastreio:** C-08
- **Onda / ordem:** onda 8 · depois de E186 · paralelizável com E174, E179, E183, E188
- **Objetivo de negócio:** a empresa achada no Lux vira atendimento no Singu.
- **Tipo:** verificação · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D05
- **Contexto mínimo:** C-08 (`13`): Não existe nenhuma escrita do Lux para o Singu: o espelho só lê. Falta o envio das empresas qualificadas como `NAO_ATIVADO`, marcadas como ICP, para cair no rodízio de carteira (…)
- **Escopo — fazer:**
  1. Provar com 5 empresas escolhidas pelo dono e conferir no Singu.
- **Escopo — NÃO fazer:** Não gravar direto nas tabelas do Singu com a chave secreta usada pelo espelho. Não enviar pessoa física nem contato sem base legal definida.
- **Arquivos/objetos esperados:** `supabase/functions/sync-espelho/index.ts`, `docs/estado/06-fontes-de-entidades.md`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] select count(*) from companies where singu_id is not null -> 5 no piloto
  - [ ] Repetir o mesmo lote -> 0 empresa nova no Singu
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir / fechar item)
  - [ ] Inventário atualizado: C-08 → resolvido (E187)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** parar o teste e voltar ao estado anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E188 — Tirar rótulos do Bitrix das telas e campos das funções

- **Rastreio:** A-085
- **Onda / ordem:** onda 8 · depois de E087, E111 · paralelizável com E186, E187
- **Objetivo de negócio:** ninguém procura uma integração que acabou.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-085 (`12` §4.4): Feito: funções, módulos `_shared/bitrix-*`, hooks, trecho do limpador de filas e segredos saíram (docs/audits/PLANO_REMOCAO_BITRIX24.md §3-4), e o funil próprio está ativo.
- **Escopo — fazer:**
  1. PR 2 (tela): remover rótulos e leitura de `bitrix_contact_id` em OracleV2Panel.tsx e StatusBadge.tsx, com os testes.
  2. PR 3 (funções): retirar os campos bitrix_* de lusha-search, lusha-decision-makers, lusha-reveal, oracle-search-decisors e lusha-credit-log; renomear `formatPhoneBitrix`.
- **Escopo — NÃO fazer:** Não editar migrations antigas nem docs de auditoria datados. Não apagar coluna antes de a PR 3 estar publicada: as funções ainda gravam nelas.
- **Arquivos/objetos esperados:** `src/components/lux/lusha/OracleV2Panel.tsx`, `src/components/lux/lusha/StatusBadge.tsx`, `supabase/functions/retired.txt`, `supabase/functions/lusha-search/index.ts`, `supabase/functions/lusha-decision-makers/index.ts`.
- **Checklist de conclusão:**
  - [ ] `rg -il bitrix src supabase/functions -g '!**/types.ts'` → só `retired.txt`
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-085
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E189 — Apagar as colunas vazias do Bitrix

- **Rastreio:** A-085
- **Onda / ordem:** onda 8 · depois de E147, E188 · paralelizável com nenhuma
- **Objetivo de negócio:** o banco deixa de guardar campo de sistema desligado.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D44
- **Contexto mínimo:** A-085 (`12` §4.4): Feito: funções, módulos `_shared/bitrix-*`, hooks, trecho do limpador de filas e segredos saíram (docs/audits/PLANO_REMOCAO_BITRIX24.md §3-4), e o funil próprio está ativo.
- **Escopo — fazer:**
  1. Verificar em produção que as 10 colunas estão vazias e esperar o deploy da PR 3.
  2. PR 4 (migration, só com OK): recriar `v_lusha_cache_stats` e `v_lux_enrichment_health` sem Bitrix (ou apagá-las, A-046), trocar `idx_lusha_contacts_push_queue`, remover índices, status do CHECK e colunas; regenerar types.ts.
- **Escopo — NÃO fazer:** Não editar migrations antigas nem docs de auditoria datados. Não apagar coluna antes de a PR 3 estar publicada: as funções ainda gravam nelas.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/functions/retired.txt`, `supabase/functions/lusha-search/index.ts`, `supabase/functions/lusha-decision-makers/index.ts`, `supabase/functions/lusha-reveal/index.ts`, `supabase/functions/oracle-search-decisors/index.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Cópia das 10 colunas guardada antes, com contagem
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-085
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E190 — Verificar a onda 8 em produção: pedido de exclusão, exportação registrada e envio ao Singu

- **Rastreio:** todos os IDs da onda 8: DLG-LGPD-S4, DLG-DPIA-S6-1, I05-G7, F01-AFL11, DLG-ROPA-S1-2, DLG-ROPA-S1, DLG-DPIA-S2, A-153, DLG-DPA-S4-3, DLG-DPA-S4-1, R08-48, A-160, A-155, C-08, A-085
- **Onda / ordem:** onda 8 · depois de E174–E189 · paralelizável com nenhuma
- **Objetivo de negócio:** a onda só fecha quando os dados pessoais seguem a lei, a empresa achada chega ao Singu e o que morreu sai do sistema.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs e evidências estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Exercitar em produção, só leitura ou com registro de teste, os comportamentos do título.
  2. Anexar as evidências e listar o que ficou bloqueado e por qual decisão.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Etapas E174–E189: cada uma ✅ concluída ou ⛔ bloqueada com a decisão que falta
  - [ ] Uma evidência de produção por comportamento do título (query, request, run ou captura com data)
  - [ ] Nenhum erro novo dessas telas e funções em `client_error_reports` nas últimas 24 h
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda / reabrir Exxx)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).
