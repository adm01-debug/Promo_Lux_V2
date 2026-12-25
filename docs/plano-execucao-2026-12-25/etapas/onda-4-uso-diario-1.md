# Onda 4: Uso diário e funções comerciais — E090 a E099

Objetivo da onda: o vendedor faz mais sem sair da tela, inclusive por teclado, e o que estava pronto passa a ser usado. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E090 & E091 & E092 & E094 & E095 & E096 & E099 & E100 & E101 & E103 & E104 & E105 & E108 & E111
  E010 --> E093
  E096 --> E097
  E097 --> E098
  E041 --> E102
  E014 --> E106
  E071 --> E107
  E087 --> E109
  E109 --> E110
  E039 --> E112
  E093 --> E112
  E002 --> E113
  subgraph fim [todas as etapas da onda]
    E114
  end
```

### E090 — Permitir abrir os cartões pelo teclado e dar nome aos botões de ícone

- **Rastreio:** A-092
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E091, E092, E094, E095
- **Objetivo de negócio:** quem não usa mouse ou usa leitor de tela consegue trabalhar.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-092 (`12` §4.5): Editar/excluir das linhas já aparecem no foco e no toque. Faltam: 6 blocos clicáveis sem foco nem papel de botão (linha da empresa, cartão do contato, automações, atividades (…)
- **Escopo — fazer:**
  1. Dar role=button, tabIndex=0 e Enter/Espaço aos 6 blocos; no DealCard, abrir com Enter sem quebrar o arrastar.
  2. Colocar aria-label nos botões listados.
  3. Mostrar o botão de dispensar notificação no foco e no toque, como nas demais linhas.
  4. Teste-guarda que varre src/**/*.tsx e falha com botão só-ícone sem nome.
- **Escopo — NÃO fazer:** Os itens E127-E131 e o backlog do docs/auditoria-design/PLANO-150.md tocam os mesmos arquivos: executar uma vez só, sem duplicar PR.
- **Arquivos/objetos esperados:** `src/components/lux/companies/CompanyTableRow.tsx`, `src/components/lux/deals/DealCard.tsx`, `src/components/lux/stakeholders/StakeholderCard.tsx`, `src/components/lux/AutomationsList.tsx`, `src/components/lux/ActivityFeed.tsx`.
- **Checklist de conclusão:**
  - [ ] Teste-guarda de botão só-ícone sem aria-label → 0 casos
  - [ ] Playwright: Tab + Enter na primeira linha de Empresas abre o detalhe
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-092 → resolvido (E090)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E091 — Pedir confirmação nas exclusões e oferecer desfazer na tarefa do negócio

- **Rastreio:** A-094, G02-Q1
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E090, E093–E095
- **Objetivo de negócio:** um clique errado não apaga trabalho.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D28
- **Contexto mínimo:** A-094 (`12` §4.5): Chaves de API, webhook, campanha, sinal, resultado, IP, sessão e token de BI já perguntam antes. · G02-Q1 (`02`): Doze tabelas têm lixeira na tela; tarefa de negócio (deal_tasks) é apagada de vez, embora com confirmação.
- **Escopo — fazer:**
  1. (A-094) Aplicar useConfirmarAcao em Workflows, Google Maps, detalhe da execução e modelos de e-mail.
  2. (A-094) Aplicar em Relatórios agendados, Metas, Satisfação, Times e snapshots OAuth.
  3. (A-094) Aplicar em conversa da IA, histórico do Oráculo, expurgo e tokens de QA/BI; tratar o erro devolvido pelo banco nos dois 'limpar'.
  4. (A-094) Ampliar src/components/lux/__tests__/ConfirmacaoDestrutiva.test.tsx com cada ponto.
  5. (G02-Q1) useDeals.ts/DealTasksPanel.tsx: aviso 'Tarefa removida' com botão Desfazer que recria a tarefa.
- **Escopo — NÃO fazer:** E112, E114, E116, E119 e E122 do plano de design pedem parte disto: fechar os dois itens na mesma PR; Não criar coluna deleted_at em mais tabelas só para fechar a matriz.
- **Arquivos/objetos esperados:** `src/components/lux/__tests__/ConfirmacaoDestrutiva.test.tsx`, `src/components/lux/workflows/WorkflowCard.tsx`, `src/components/lux/WorkflowsView.tsx`, `src/components/lux/GmapsScraperView.tsx`, `src/components/lux/monitoring/JobDetailsSheet.tsx`.
- **Checklist de conclusão:**
  - [ ] Teste de DealTasksPanel: excluir e desfazer deixa a tarefa na lista → passa
  - [ ] Teste ConfirmacaoDestrutiva cobre os pontos listados: clicar e recusar → a mutação não é chamada
  - [ ] rg -n 'onClick=\{\(\) => (remove|deleteSurvey|excluirTime|purge)\.mutate' src/components/lux → 0 linhas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: G02-Q1, A-094 → resolvido (E091)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E092 — Trocar as cores fixas pelos tons do tema e barrar cor nova

- **Rastreio:** A-098
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E090, E093–E095
- **Objetivo de negócio:** o tema claro fica legível.
- **Tipo:** front · **Risco:** R1 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-098 (`12` §4.5): O token info existe e os estilos mortos (.card-hover, --lux-surface) saíram. Continuam 470 classes de cor crua em 63 arquivos e 19 cores hexadecimais em telas.
- **Escopo — fazer:**
  1. Executar E046, E049 e E062 do plano de design.
  2. Executar E146 para barrar cor crua nova no lint.
- **Escopo — NÃO fazer:** Não criar etapa própria neste plano: referenciar a E062 para não duplicar.
- **Arquivos/objetos esperados:** `src/components/lux/LushaIntelligenceView.tsx`, `src/components/lux/monitoring/VaultCookiesPanel.tsx`, `src/components/lux/workflows/WorkflowCard.tsx`.
- **Checklist de conclusão:**
  - [ ] Etapas E046, E049, E062 e E146 do plano de design marcadas como feitas lá, sem repetir trabalho
  - [ ] Comando de aceite da E062 em docs/auditoria-design/PLANO-150.md → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-098 → resolvido (E092)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E093 — Agrupar as ferramentas de engenharia numa aba Laboratório

- **Rastreio:** A-103
- **Onda / ordem:** onda 4 · depois de E010 · paralelizável com E091, E092, E094, E095
- **Objetivo de negócio:** o administrador comum não liga um teste de falha sem querer.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D28
- **Contexto mínimo:** A-103 (`12` §4.5): Monitoramento ainda exibe ao administrador Chaos, Monte Carlo, Auto-Tuner, Histórico QA e simulador/relatório de resiliência.
- **Escopo — fazer:**
  1. Após a decisão: criar o grupo 'Laboratório' em Monitoring.tsx condicionado ao admin da plataforma.
  2. Mover RLS Discovery do menu para esse grupo.
  3. Pedir confirmação antes de ligar o Chaos.
- **Escopo — NÃO fazer:** Não apagar as funções do servidor nem os relatórios nesta etapa.
- **Arquivos/objetos esperados:** `src/pages/Monitoring.tsx`, `src/components/lux/monitoring/ChaosEngineeringPanel.tsx`, `src/components/lux/settings/RLSDiscoveryView.tsx`, `src/components/lux/layout/nav-items.ts`.
- **Checklist de conclusão:**
  - [ ] Teste: admin de organização não vê as abas chaos, monte-carlo, retry-tuner e qa-history; admin da plataforma vê
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-103 → resolvido (E093)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E094 — Permitir escolher o ponto central do raio no mapa

- **Rastreio:** A-107
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E090–E093
- **Objetivo de negócio:** o vendedor monta a rota a partir de onde está.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-107 (`12` §4.5): O centro segue sendo a primeira empresa com coordenada. Falta escolher o ponto: clique no mapa, uma empresa ou um endereço.
- **Escopo — fazer:**
  1. Guardar o centro escolhido em CompaniesMapView.tsx, com a primeira empresa como padrão.
  2. Permitir marcar o ponto por clique no mapa e 'usar esta empresa' no balão.
  3. Desenhar o círculo do raio e corrigir o texto de MapFilters.tsx.
  4. Teste do recorte com centro escolhido.
- **Escopo — NÃO fazer:** Não incluir rota nem tempo de viagem; busca por endereço usa só a ação geocode já existente.
- **Arquivos/objetos esperados:** `src/components/lux/CompaniesMapView.tsx`, `src/components/lux/map/MapFilters.tsx`.
- **Checklist de conclusão:**
  - [ ] Teste: com centro em Curitiba e raio 50 km, uma empresa em São Paulo sai da lista
  - [ ] rg -n 'Circle' src/components/lux/map → 1 ocorrência ou mais
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-107 → resolvido (E094)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E095 — Retirar a permissão do navegador para um mapa que não é mais usado

- **Rastreio:** A-073
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E090–E093
- **Objetivo de negócio:** menos um endereço externo liberado no site.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-073 (`12` §4.4): A geocodificação já roda no servidor (`gmaps-proxy?action=geocode`) no mapa e no cadastro. Sobrou só a permissão: a política de conteúdo ainda libera `nominatim.openstreetmap.org` (…)
- **Escopo — fazer:**
  1. Remover `https://nominatim.openstreetmap.org` do connect-src em `vercel.json` e `index.html`.
  2. Inverter a asserção em `cabecalhos-de-seguranca.test.ts` (não pode conter) e acrescentar varredura de `nominatim.openstreetmap.org` em `src/` fora de comentário e teste.
  3. Abrir o mapa em produção e conferir que não há erro de política de conteúdo.
- **Escopo — NÃO fazer:** Não trocar o serviço de geocodificação nem mexer nos outros domínios da política.
- **Arquivos/objetos esperados:** `vercel.json`, `index.html`, `src/__tests__/cabecalhos-de-seguranca.test.ts`.
- **Checklist de conclusão:**
  - [ ] rg -c 'nominatim' vercel.json index.html -> 0
  - [ ] npx vitest run src/__tests__/cabecalhos-de-seguranca.test.ts -> passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: A-073 → resolvido (E095)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E096 — Remover o login antigo da Lovable e 7 sobras de tela sem uso

- **Rastreio:** A-110, O23-lovable-index, O23-ActionFeedback, O23-TableSkeleton, O23-VIEW_ICONS, O23-getScoreTierLabel, O23-isLostStage, O23-TIER_LABEL, O23-DeliveryStatus
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E099–E102
- **Objetivo de negócio:** o agente seguinte não conserta código que ninguém usa.
- **Tipo:** front · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-110 (`12` §4.5): Resto pequeno de código sem uso no front · O23-lovable-index (`auditoria-orfaos/2026-12-23`): Login antigo da Lovable ainda no repositório · O23-ActionFeedback (`auditoria-orfaos/2026-12-23`): Componente ActionFeedback sem uso · O23-TableSkeleton (`auditoria-orfaos/2026-12-23`): Apelido TableSkeleton sem uso · O23-VIEW_ICONS (`auditoria-orfaos/2026-12-23`): Segunda tabela de ícones da paleta sem uso · O23-getScoreTierLabel (`auditoria-orfaos/2026-12-23`): Função getScoreTierLabel usada só em teste · O23-isLostStage (`auditoria-orfaos/2026-12-23`): Função isLostStage sem uso · O23-TIER_LABEL (`auditoria-orfaos/2026-12-23`): Rótulos de temperatura do lead duplicados · O23-DeliveryStatus (`auditoria-orfaos/2026-12-23`): Tipo DeliveryStatus incompleto e sem uso
- **Escopo — fazer:**
  1. (A-110) Remover as exportações confirmadas (conferir se um teste usa antes de apagar).
  2. (A-110) Remover src/integrations/lovable/ e @lovable.dev/cloud-auth-js.
  3. (O23-lovable-index) Apagar a pasta src/integrations/lovable e a dependência em package.json e package-lock.json, 1 PR.
  4. (O23-ActionFeedback) Remover ActionFeedback e suas props de StepProgress.tsx.
  5. (O23-TableSkeleton) Remover a linha 7 de ViewSkeleton.tsx (e o import, se sobrar).
  6. (O23-VIEW_ICONS) Remover VIEW_ICONS e imports de ícone que sobrarem.
  7. (O23-getScoreTierLabel) Remover a função e ajustar o teste para SCORE_TIER_LABEL.
  8. (O23-isLostStage) Remover a função.
  9. (O23-TIER_LABEL) Remover TIER_LABEL de useLeadScores.ts.
  10. (O23-DeliveryStatus) Remover o tipo.
- **Escopo — NÃO fazer:** nada além dos itens do rastreio; não refatorar o que funciona.
- **Arquivos/objetos esperados:** `package.json`, `package-lock.json`, `tsconfig.app.json`, `src/components/lux/StepProgress.tsx`, `src/components/lux/ViewSkeleton.tsx`.
- **Checklist de conclusão:**
  - [ ] rg -n 'cloud-auth-js' src package.json package-lock.json → 0 linhas
  - [ ] npx tsc --noEmit -p tsconfig.app.json → código 0
  - [ ] rg -n -w 'ActionFeedback' src → 0 linhas
  - [ ] rg -n -w 'TableSkeleton' src → 0 linhas
  - [ ] rg -n -w 'VIEW_ICONS' src → 0 linhas
  - [ ] rg -n -w 'getScoreTierLabel' src → 0 linhas
  - [ ] rg -n -w 'TIER_LABEL' src → 0 linhas
  - [ ] rg -n -w 'isLostStage' src → 0 linhas
  - [ ] rg -n -w 'DeliveryStatus' src → 0 linhas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: todos os IDs do rastreio → resolvido (E096)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E097 — Remover 9 funções e tipos sem uso dos dados e papéis

- **Rastreio:** O23-staleCronNames, O23-useRecentCompanies, O23-useMembershipAuditLog, O23-dlqCategoryRetryable, O23-sanitizeInput, O23-sanitizeEmail, O23-FeatureFlag, O23-WebScrapePaginaDescoberta, O23-atalhos-de-papel
- **Onda / ordem:** onda 4 · depois de E096 · paralelizável com E099–E102
- **Objetivo de negócio:** menos código para manter e testar.
- **Tipo:** front · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O23-staleCronNames (`auditoria-orfaos/2026-12-23`): Painel conta rotinas atrasadas, mas não usa a função que dá (…) · O23-useRecentCompanies (`auditoria-orfaos/2026-12-23`): Consulta antiga de empresas recentes sem uso · O23-useMembershipAuditLog (`auditoria-orfaos/2026-12-23`): Versão antiga do histórico de membros sem uso · O23-dlqCategoryRetryable (`auditoria-orfaos/2026-12-23`): Segundo caminho para saber se falha pode ser reenviada · O23-sanitizeInput (`auditoria-orfaos/2026-12-23`): sanitizeInput usada só em teste · O23-sanitizeEmail (`auditoria-orfaos/2026-12-23`): sanitizeEmail usada só em teste · O23-FeatureFlag (`auditoria-orfaos/2026-12-23`): Tipo FeatureFlag exportado e sem uso · O23-WebScrapePaginaDescoberta (`auditoria-orfaos/2026-12-23`): Tipo WebScrapePaginaDescoberta sem uso · O23-atalhos-de-papel (`auditoria-orfaos/2026-12-23`): Atalhos isManager, isSDR e isViewer sem tela que use
- **Escopo — fazer:**
  1. (O23-staleCronNames) Remover a função e o caso em __tests__/cronFreshness.test.ts:56.
  2. (O23-useRecentCompanies) Remover o hook e as 3 referências em teste.
  3. (O23-useMembershipAuditLog) Remover só a função da linha 69, mantendo os tipos e a versão paginada.
  4. (O23-dlqCategoryRetryable) Remover a função.
  5. (O23-sanitizeInput, O23-sanitizeEmail) Remover função e testes.
  6. (O23-FeatureFlag) Remover o tipo e o import Json, se sobrar.
  7. (O23-WebScrapePaginaDescoberta) Remover o tipo.
  8. (O23-atalhos-de-papel) Remover os três campos e ajustar o teste e os mocks.
- **Escopo — NÃO fazer:** nada além dos itens do rastreio; não refatorar o que funciona.
- **Arquivos/objetos esperados:** `src/components/lux/monitoring/__tests__/cronFreshness.test.ts`, `src/components/lux/monitoring/cronFreshness.ts`, `src/components/lux/monitoring/SystemRecoveryPanel.tsx`, `src/hooks/useDashboardData.ts`, `src/hooks/__tests__/orgCacheKeys.test.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n -w 'staleCronNames' src → 0 linhas
  - [ ] rg -n -w 'useRecentCompanies' src → 0 linhas
  - [ ] rg -n 'export function useMembershipAuditLog\(' src → 0 linhas
  - [ ] rg -n -w 'dlqCategoryRetryable' src → 0 linhas
  - [ ] rg -n -w 'sanitizeInput' src → 0 linhas
  - [ ] rg -n -w 'sanitizeEmail' src → 0 linhas
  - [ ] rg -n 'export interface FeatureFlag' src → 0 linhas
  - [ ] rg -n -w 'WebScrapePaginaDescoberta' src → 0 linhas
  - [ ] rg -n 'isSDR|isViewer' src → 0 linhas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: todos os IDs do rastreio → resolvido (E097)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).

### E098 — Avisar no CI quando surgir exportação sem uso

- **Rastreio:** A-110
- **Onda / ordem:** onda 4 · depois de E097 · paralelizável com E099–E102
- **Objetivo de negócio:** sobra nova é vista no dia em que nasce.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A-110 (`12` §4.5): Órfãos e ramos de demonstração saíram. Sobram cerca de 15 exportações sem nenhum uso em produção e o cliente de login da Lovable (arquivo sem importador e dependência no (…)
- **Escopo — fazer:**
  1. Adicionar verificação de exportação sem uso (knip ou similar) ao CI, começando só como aviso.
- **Escopo — NÃO fazer:** Não remover @lovable.dev/mcp-js nem lovable-tagger aqui: o primeiro está em uso em src/lib/mcp.
- **Arquivos/objetos esperados:** `package.json`, `src/hooks/useDashboardData.ts`, `src/components/lux/StepProgress.tsx`, `src/components/lux/ViewSkeleton.tsx`, `src/components/lux/command-palette/commandPaletteData.ts`.
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Passo de verificação aparece no run da CI só como aviso
  - [ ] rg -n 'cloud-auth-js' package.json src → 0 linhas
  - [ ] tsc e testes verdes após a remoção
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com o passo novo executado (link)
  - [ ] Inventário atualizado: A-110 → resolvido (E098)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR do workflow · **Se travar:** registrar aqui e parar (regra 11).

### E099 — Ligar 3 recursos prontos: dia do aquecimento, empresa no contato e atalho Avançar

- **Rastreio:** O23-WarmupState, O23-companyNome, O23-atalho-avancar
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E096–E098, E100
- **Objetivo de negócio:** o operador vê o ritmo de envio, edita o contato certo e usa o atalho anunciado.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O23-WarmupState (`auditoria-orfaos/2026-12-23`): Tela de aquecimento de e-mail não mostra o dia nem quantos (…) · O23-companyNome (`auditoria-orfaos/2026-12-23`): Diálogo de editar contato não diz de qual empresa ele é · O23-atalho-avancar (`auditoria-orfaos/2026-12-23`): Botão Avançar anuncia o atalho Alt+→, que não existe
- **Escopo — fazer:**
  1. (O23-WarmupState) useWarmupProfile.ts: hook useWarmupState por organização.
  2. (O23-WarmupState) WarmupPanel: linha de progresso por campanha, usando dailyLimitFor.
  3. (O23-companyNome) StakeholderFinderView.tsx: trazer companies(name) na consulta e passar companyNome no diálogo de edição.
  4. (O23-atalho-avancar) useKeyboardShortcuts.ts: tratar Alt+ArrowRight chamando goForward quando canGoForward, e citar em KeyboardShortcutsDialog.tsx.
  5. (O23-atalho-avancar) Teste em useKeyboardShortcuts.test.ts.
- **Escopo — NÃO fazer:** Não escrever na tabela pela tela: quem grava é get_warmup_slot; Não apagar o que tem chamador; conferir com rg antes; Não interceptar a tecla quando o foco está em campo de texto.
- **Arquivos/objetos esperados:** `src/hooks/useWarmupProfile.ts`, `src/components/lux/StakeholderFinderView.tsx`, `src/hooks/useKeyboardShortcuts.ts`, `src/components/lux/KeyboardShortcutsDialog.tsx`, `src/hooks/__tests__/useKeyboardShortcuts.test.ts`.
- **Checklist de conclusão:**
  - [ ] rg -n 'campaign_warmup_state' src/hooks/useWarmupProfile.ts → ao menos 1 linha
  - [ ] Teste do WarmupPanel: estado dia 3 com 12 envios aparece na tela → passa
  - [ ] Teste: abrir edição de contato da Acme mostra 'de Acme' → passa
  - [ ] npx vitest run src/hooks/__tests__/useKeyboardShortcuts.test.ts → passa com o caso ArrowRight
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel)
  - [ ] Comportamento verificado em produção
  - [ ] Inventário atualizado: O23-WarmupState, O23-companyNome, O23-atalho-avancar → resolvido (E099)
- **Evidência a anexar:** PR, run e saída dos comandos · **Rollback:** reverter a PR · **Se travar:** registrar aqui e parar (regra 11).
