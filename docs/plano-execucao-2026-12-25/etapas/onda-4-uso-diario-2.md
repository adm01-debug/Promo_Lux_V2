# Onda 4: Uso diário e funções comerciais — E100 a E114

Objetivo da onda: o vendedor faz mais sem sair da tela, inclusive por teclado, e o que estava pronto passa a ser usado. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

### E100 — Mostrar a linha do tempo no cartão do contato

- **Rastreio:** G02-B3
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E096–E099
- **Objetivo de negócio:** o vendedor vê a conversa inteira com a pessoa antes de ligar.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** G02-B3 (`02`): Montar a linha do tempo do decisor (campanhas, atividades de negócio com ele, toques de LinkedIn, consentimento) na tela de contatos.
- **Escopo — fazer:**
  1. src/lib/contactTimeline.ts: função pura que reaproveita os tipos de companyTimeline.ts, com testes.
  2. src/hooks/useContactTimeline.ts: ler campaign_recipients/campaign_events, deals.stakeholder_id + deal_activities e consent_records do contato.
  3. Aba ou gaveta 'Histórico' no cartão do contato (src/components/lux/stakeholders/).
- **Escopo — NÃO fazer:** Não criar tabela nova: os dados já existem.
- **Arquivos/objetos esperados:** `src/lib/companyTimeline.ts`, `src/hooks/useCompanyDetails.ts`, `src/components/lux/company-detail/tabs/TimelineTab.tsx`, `src/lib/contactTimeline.ts` (novo, ⚠️ confirmar), `src/lib/__tests__/contactTimeline.test.ts` (novo, ⚠️ confirmar), `src/hooks/useContactTimeline.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] npx vitest run src/lib/__tests__/contactTimeline.test.ts → passa
  - [ ] rg -n useContactTimeline src/components → ao menos 1 uso em tela
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-B3 → resolvido (E100)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E101 — Filtrar empresas sem CNPJ e reenriquecer quando ele for preenchido

- **Rastreio:** G02-D8
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E096–E098, E102
- **Objetivo de negócio:** empresa incompleta volta para a fila em vez de ficar esquecida.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** G02-D8 (`02`): A rotina diária só reenfileira empresa com CNPJ de 14 dígitos. Falta caminho para achar o CNPJ (pelo site ou nome) ou, ao menos, uma lista de 'empresas sem CNPJ' para completar à (…)
- **Escopo — fazer:**
  1. CompaniesView/CompanyFilters: filtro 'Sem CNPJ' com contagem.
  2. Na ficha da empresa sem CNPJ, aviso com atalho para preencher; ao salvar, entrar na fila cnpj_enrich_queue pelo caminho já existente.
- **Escopo — NÃO fazer:** Não adivinhar CNPJ por nome sem confirmação de pessoa.
- **Arquivos/objetos esperados:** ⚠️ confirmar na execução.
- **Checklist de conclusão:**
  - [ ] Teste de CompanyFilters: filtro 'Sem CNPJ' devolve só empresas com cnpj nulo → passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-D8 → resolvido (E101)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E102 — Permitir arrastar os passos da automação

- **Rastreio:** G02-E1
- **Onda / ordem:** onda 4 · depois de E041 · paralelizável com E096–E098, E101
- **Objetivo de negócio:** mudar a ordem não exige apagar e refazer.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** G02-E1 (`02`): O editor reordena só por botões subir/descer; o plano pedia arrastar e soltar.
- **Escopo — fazer:**
  1. WorkflowEditor.tsx: usar o dnd-kit que DealsView.tsx já usa, mantendo os botões para teclado.
  2. Teste de componente: mover passo muda a ordem salva em steps.
- **Escopo — NÃO fazer:** Não trocar o editor por um canvas de nós.
- **Arquivos/objetos esperados:** `src/components/automation/WorkflowEditor.tsx`, `src/components/lux/DealsView.tsx`.
- **Checklist de conclusão:**
  - [ ] rg -n 'dnd-kit' src/components/automation/WorkflowEditor.tsx → ao menos 1 linha
  - [ ] npx vitest run src/components/automation → passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-E1 → resolvido (E102)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E103 — Reordenar etapas do funil e marcar ganho ou perdido na tela

- **Rastreio:** G02-F3
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E104, E105, E107, E108
- **Objetivo de negócio:** o gestor ajusta o funil sem pedir a um técnico.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** G02-F3 (`02`): O gerenciador de etapas edita nome, cor e probabilidade. Faltam: mudar a ordem, escolher o tipo (aberta, ganha, perdida) e deixar o hook calcular a posição, porque a tela manda (…)
- **Escopo — fazer:**
  1. StagesManagerDialog.tsx:66: parar de enviar position.
  2. Adicionar escolha de tipo e botões/arraste de ordem, gravando position por updateStage.
  3. Teste de componente: criar etapa do tipo ganho e trocar ordem.
- **Escopo — NÃO fazer:** Não mudar o tipo de etapas existentes automaticamente.
- **Arquivos/objetos esperados:** `src/components/lux/deals/StagesManagerDialog.tsx`, `src/hooks/useDeals.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n 'position: stages.length' src → 0 linhas
  - [ ] Teste: etapa nova criada com tipo 'won' chama createStage com type 'won' → passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-F3 → resolvido (E103)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E104 — Medir venda por origem e dar crédito também a ligação, reunião e mensagem

- **Rastreio:** G02-F4, G02-F5
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E103, E105–E107
- **Objetivo de negócio:** o dono sabe qual origem e qual contato geram venda.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** G02-F4 (`02`): A tabela conta empresa com negócio criado. Falta alternar para 'negócio ganho' e quebrar por origem da empresa. · G02-F5 (`02`): O toque vem só de campaign_recipients. Falta contar reunião, ligação, toque de LinkedIn e mensagem de WhatsApp/SMS, que já são gravados em deal_activities e message_logs.
- **Escopo — fazer:**
  1. (G02-F4) cohort.ts: aceitar evento 'ganho' (closed_at em etapa won) e filtro por origem, com testes.
  2. (G02-F4) CohortCard.tsx: seletor de evento e de origem.
  3. (G02-F5) attribution.ts: toque genérico com canal, com testes.
  4. (G02-F5) useAtribuicao.ts: ler deal_activities (call, meeting, linkedin) e message_logs.
  5. (G02-F5) AttributionTab.tsx: quadro por canal além de por campanha.
- **Escopo — NÃO fazer:** Não criar tabela nem rotina no banco; Não atribuir toque posterior ao fechamento.
- **Arquivos/objetos esperados:** `src/lib/cohort.ts`, `src/lib/__tests__/cohort.test.ts`, `src/components/lux/analytics/CohortCard.tsx`, `src/lib/attribution.ts`, `src/lib/__tests__/attribution.test.ts`.
- **Checklist de conclusão:**
  - [ ] npx vitest run src/lib/__tests__/cohort.test.ts → passa com casos de ganho e de origem
  - [ ] npx vitest run src/lib/__tests__/attribution.test.ts → passa com toque de reunião e de LinkedIn
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-F4, G02-F5 → resolvido (E104)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E105 — Importar planilha do Excel brasileiro e escolher as colunas na tela

- **Rastreio:** G02-Q4
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E103, E104, E106, E107
- **Objetivo de negócio:** a lista do cliente entra sem conversão manual e sem coluna trocada.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** G02-Q4 (`02`): 1) O leitor só separa por vírgula; o Excel em português salva com ponto e vírgula, e o arquivo é recusado.
- **Escopo — fazer:**
  1. Extrair o leitor de CSV para src/lib/csv-import.ts: detectar vírgula, ponto e vírgula e tab, tirar BOM e acento do cabeçalho, com testes.
  2. Passo 'Conferir colunas' no diálogo: mostrar cada coluna do arquivo, o campo sugerido e a opção de ignorar.
  3. Dedup: paginar a leitura de empresas ou conferir por lote de CNPJ.
- **Escopo — NÃO fazer:** Não adicionar biblioteca pesada de planilha.
- **Arquivos/objetos esperados:** `src/components/lux/companies/ImportCompaniesDialog.tsx`, `src/lib/csv-import.ts` (novo, ⚠️ confirmar), `src/lib/__tests__/csv-import.test.ts` (novo, ⚠️ confirmar).
- **Checklist de conclusão:**
  - [ ] npx vitest run src/lib/__tests__/csv-import.test.ts → passa com arquivo separado por ';' e cabeçalho 'Razão social'
  - [ ] Teste do diálogo: coluna desconhecida aparece como 'não importada' → passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-Q4 → resolvido (E105)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E106 — Aplicar aos negócios a regra de quem pode ver

- **Rastreio:** G02-A4
- **Onda / ordem:** onda 4 · depois de E014 · paralelizável com E104, E105, E107, E108
- **Objetivo de negócio:** um vendedor não vê o negócio reservado de outro.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D16
- **Contexto mínimo:** G02-A4 (`02`): `deals` não tem coluna `visibility` e a regra de leitura libera todo membro da organização. Empresas e campanhas já têm a escolha e o selo na lista.
- **Escopo — fazer:**
  1. Registrar a regra escolhida em docs/adr/ e na seção de negócios das regras do dono.
  2. Migration nova em supabase/migrations/: policy de SELECT de deals passa a consultar pode_ver_registro da empresa vinculada.
  3. Conferir se deal_activities, deal_tasks e deal_predictions herdam a mesma regra e ajustar na mesma migration.
  4. Teste em supabase/functions/rls-tests com dono, colega de time e colega sem time.
- **Escopo — NÃO fazer:** Não mudar o padrão 'org' nem esconder negócio que hoje todos veem sem decisão registrada.
- **Arquivos/objetos esperados:** `supabase/migrations/<timestamp>_<slug>.sql` (novo), `supabase/functions/rls-tests/index.ts`, `src/components/lux/DealsView.tsx`, `src/hooks/useDeals.ts`.
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Consulta a pg_policies de public.deals (SELECT) → a expressão contém pode_ver_registro
  - [ ] rls-tests: colega fora do time lê negócio de empresa privada → 0 linhas; dono lê → 1 linha
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Migration aplicada em produção (id do run)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-A4 → resolvido (E106)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** migration de volta escrita na PR antes da aprovação · **Se travar:** registrar aqui e parar (regra 11).

### E107 — Transformar clique em campanha em sinal de interesse

- **Rastreio:** A-117
- **Onda / ordem:** onda 4 · depois de E071 · paralelizável com E103–E106
- **Objetivo de negócio:** o vendedor sabe quem clicou e liga primeiro para essa pessoa.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D29
- **Contexto mínimo:** A-117 (`12` §4.6): O banco aceita hoje 8 tipos (ganhou notícias, demissões e troca de executivo), mas 'download' e 'abertura de e-mail' não existem.
- **Escopo — fazer:**
  1. Se aprovado: em supabase/functions/track-click/index.ts, gravar content_engagement no máximo uma vez por destinatário e campanha.
  2. Atualizar docs/FUNCIONALIDADES.md com os tipos reais.
- **Escopo — NÃO fazer:** Não rastrear visitante do site nesta etapa.
- **Arquivos/objetos esperados:** `supabase/functions/track-click/index.ts`, `src/components/lux/IntentSignalsView.tsx`.
- **Checklist de conclusão:**
  - [ ] Teste: dois cliques do mesmo destinatário geram 1 sinal
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run aprovado)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-117 → resolvido (E107)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar aqui e parar (regra 11).

### E108 — Publicar as novidades de dezembro para os usuários

- **Rastreio:** F01-AF8
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E103, E106, E109, E110
- **Objetivo de negócio:** o time descobre o que já pode usar.
- **Tipo:** config · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** F01-AF8 (`01`): O sino de novidades e a tela de publicação estão prontos, mas changelog_entries tem 0 linhas: o usuário abre e não encontra nada, apesar das dezenas de correções de dezembro.
- **Escopo — fazer:**
  1. Escrever 3 a 5 novidades de dezembro em linguagem de vendedor.
  2. Publicar pela tela /admin/plataforma depois do deploy das funções (issue #750).
- **Escopo — NÃO fazer:** Não citar falha de segurança nas novidades.
- **Arquivos/objetos esperados:** `src/components/lux/admin/NovidadesAdminCard.tsx`, `src/hooks/useNovidadesAdmin.ts`.
- **Checklist de conclusão:**
  - [ ] select count(*) from changelog_entries → 3 ou mais
  - [ ] Ajuste aplicado e valor lido depois, com data
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: F01-AF8 → resolvido (E108)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar aqui e parar (regra 11).

### E109 — Separar da tela da Lusha o histórico de buscas

- **Rastreio:** A-111
- **Onda / ordem:** onda 4 · depois de E087 · paralelizável com E108, E113
- **Objetivo de negócio:** mudança no histórico não arrisca a compra de crédito.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-111 (`12` §4.5): LushaIntelligenceView.tsx tem 2.310 linhas (eram 2.304), Monitoring.tsx 940 e OracleV2Panel.tsx 900. A divisão prevista nos ADR-021/025 só foi feita em partes laterais.
- **Escopo — fazer:**
  1. Extrair de LushaIntelligenceView o histórico de buscas (consulta, filtros, exportação) para hook e componente em src/components/lux/lusha/.
- **Escopo — NÃO fazer:** Mover código sem mudar comportamento, visual ou consumo de crédito.
- **Arquivos/objetos esperados:** `src/components/lux/LushaIntelligenceView.tsx`, `e2e/lusha-smoke.spec.ts`, `src/pages/Monitoring.tsx`, `src/components/lux/lusha/OracleV2Panel.tsx`, `src/components/lux/CompanyDetailModal.tsx`.
- **Checklist de conclusão:**
  - [ ] `npm run typecheck` e testes de `lusha/` verdes, sem mudança visual
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-111
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E110 — Separar da tela da Lusha a fila automática, a revelação e a busca

- **Rastreio:** A-111
- **Onda / ordem:** onda 4 · depois de E109 · paralelizável com E108, E113
- **Objetivo de negócio:** cada parte da tela pode mudar sozinha.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-111 (`12` §4.5): LushaIntelligenceView.tsx tem 2.310 linhas (eram 2.304), Monitoring.tsx 940 e OracleV2Panel.tsx 900. A divisão prevista nos ADR-021/025 só foi feita em partes laterais.
- **Escopo — fazer:**
  1. Extrair a fila de repetição automática e as notificações do navegador para hooks.
  2. Extrair a revelação e a busca de decisores.
- **Escopo — NÃO fazer:** Mover código sem mudar comportamento, visual ou consumo de crédito.
- **Arquivos/objetos esperados:** `src/components/lux/LushaIntelligenceView.tsx`, `e2e/lusha-smoke.spec.ts`, `src/pages/Monitoring.tsx`, `src/components/lux/lusha/OracleV2Panel.tsx`, `src/components/lux/CompanyDetailModal.tsx`.
- **Checklist de conclusão:**
  - [ ] `wc -l src/components/lux/LushaIntelligenceView.tsx` → menor que 800
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-111
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E111 — Dividir a tela do Oráculo em busca, lista e envio ao funil

- **Rastreio:** A-111
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E113
- **Objetivo de negócio:** ajuste no Oráculo fica mais rápido e barato.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-111 (`12` §4.5): LushaIntelligenceView.tsx tem 2.310 linhas (eram 2.304), Monitoring.tsx 940 e OracleV2Panel.tsx 900. A divisão prevista nos ADR-021/025 só foi feita em partes laterais.
- **Escopo — fazer:**
  1. Dividir OracleV2Panel em busca, lista e envio ao funil.
- **Escopo — NÃO fazer:** Mover código sem mudar comportamento, visual ou consumo de crédito.
- **Arquivos/objetos esperados:** `src/components/lux/LushaIntelligenceView.tsx`, `e2e/lusha-smoke.spec.ts`, `src/pages/Monitoring.tsx`, `src/components/lux/lusha/OracleV2Panel.tsx`, `src/components/lux/CompanyDetailModal.tsx`.
- **Checklist de conclusão:**
  - [ ] Testes do Oráculo verdes, sem mudança visual
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Matriz atualizada: parte desta etapa feita em A-111
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E112 — Dividir a tela de Monitoramento por aba

- **Rastreio:** A-111
- **Onda / ordem:** onda 4 · depois de E039, E093 · paralelizável com E113
- **Objetivo de negócio:** cada aba carrega e muda sem afetar as outras.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-111 (`12` §4.5): LushaIntelligenceView.tsx tem 2.310 linhas (eram 2.304), Monitoring.tsx 940 e OracleV2Panel.tsx 900. A divisão prevista nos ADR-021/025 só foi feita em partes laterais.
- **Escopo — fazer:**
  1. Dividir Monitoring.tsx: aba Execuções em componente próprio e mapa de abas em dados.
- **Escopo — NÃO fazer:** Mover código sem mudar comportamento, visual ou consumo de crédito.
- **Arquivos/objetos esperados:** `src/pages/Monitoring.tsx`, `src/components/lux/LushaIntelligenceView.tsx`, `e2e/lusha-smoke.spec.ts`.
- **Checklist de conclusão:**
  - [ ] wc -l src/components/lux/LushaIntelligenceView.tsx → menor que 800
  - [ ] Testes existentes de lusha/ e e2e/lusha-smoke.spec.ts verdes em cada PR
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-111 → resolvido (E112)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E113 — Escrever as regras de negócio do dono

- **Rastreio:** A-115
- **Onda / ordem:** onda 4 · depois de E002 · paralelizável com E109–E112
- **Objetivo de negócio:** sistema e agentes seguem a regra do dono, não um palpite.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D17
- **Contexto mínimo:** A-115 (`12` §4.6): A pasta segue só com o README. Prazos, limites, exceções comerciais e quem aprova o quê precisam sair da cabeça do dono.
- **Escopo — fazer:**
  1. Enviar o questionário de 6 perguntas ao dono.
  2. Escrever docs/contexto/regras/manual/<assunto>.md com as respostas, sem dado pessoal, porque o repositório é público.
  3. Conferir que a branch contexto passou a listar os arquivos.
- **Escopo — NÃO fazer:** Não inventar regra por dedução do código; não publicar preço ou condição de cliente.
- **Arquivos/objetos esperados:** `README.md`.
- **Checklist de conclusão:**
  - [ ] ls docs/contexto/regras/manual | grep -v README | wc -l → 1 ou mais
  - [ ] 11-GLOSSARIO-E-LACUNAS.md na branch contexto deixa de dizer 'nenhuma'
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: A-115 → resolvido (E113)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E114 — Verificar a onda 4 em produção: teclado, confirmação, importação de planilha, funil e linha do tempo

- **Rastreio:** todos os IDs da onda 4: A-092, A-094, G02-Q1, A-098, A-103, A-107, A-073, A-110, O23-lovable-index, O23-ActionFeedback, O23-TableSkeleton, O23-VIEW_ICONS, O23-getScoreTierLabel, O23-isLostStage, O23-TIER_LABEL, O23-DeliveryStatus, O23-staleCronNames, O23-useRecentCompanies, O23-useMembershipAuditLog, O23-dlqCategoryRetryable, O23-sanitizeInput, O23-sanitizeEmail, O23-FeatureFlag, O23-WebScrapePaginaDescoberta, O23-atalhos-de-papel, O23-WarmupState, O23-companyNome, O23-atalho-avancar, G02-B3, G02-D8, G02-E1, G02-F3, G02-F4, G02-F5, G02-Q4, G02-A4, A-117, F01-AF8, A-111, A-115
- **Onda / ordem:** onda 4 · depois de E090–E113 · paralelizável com nenhuma
- **Objetivo de negócio:** a onda só fecha quando o vendedor faz mais sem sair da tela, inclusive por teclado, e o que estava pronto passa a ser usado.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs e evidências estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Exercitar em produção, só leitura ou com registro de teste, os comportamentos do título.
  2. Anexar as evidências e listar o que ficou bloqueado e por qual decisão.
- **Escopo — NÃO fazer:** não corrigir o que reprovar: reabrir a etapa de origem.
- **Arquivos/objetos esperados:** só o registro neste plano.
- **Checklist de conclusão:**
  - [ ] Etapas E090–E113: cada uma ✅ concluída ou ⛔ bloqueada com a decisão que falta
  - [ ] Uma evidência de produção por comportamento do título (query, request, run ou captura com data)
  - [ ] Nenhum erro novo dessas telas e funções em `client_error_reports` nas últimas 24 h
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda / reabrir Exxx)
- **Evidência a anexar:** saída das leituras, com data · **Rollback:** não se aplica: só leitura · **Se travar:** registrar aqui e parar (regra 11).
