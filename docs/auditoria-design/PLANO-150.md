# PLANO DE 150 ETAPAS — Refinamento de design do Promo Lux V2

Base: commit `57dc64e9` (produção). Valores e tokens em [PADRAO-ALVO.md](./PADRAO-ALVO.md); números e telas em [AUDITORIA.md](./AUDITORIA.md).

**Achados válidos: 264.** As 150 de maior impacto são as etapas; 114 ficam no backlog.

**Como executar.** Uma etapa por branch e por PR, na ordem. Cada etapa pode ser mergeada sozinha, respeitado o campo "Depende de". Os números de linha valem para `57dc64e9`: se o arquivo mudou, localize pelo trecho descrito. Nenhuma etapa muda estrutura, fluxo, menu ou identidade.

## Índice por onda

| Onda | Etapas | De | Até |
|---|---|---|---|
| 1 Quebras de design | 39 | E001 | E039 |
| 2 Fundação | 11 | E040 | E050 |
| 3 Fontes e proporções globais | 13 | E051 | E063 |
| 4 Componentes base | 19 | E064 | E082 |
| 5 Telas das tarefas frequentes | 18 | E083 | E100 |
| 6 Demais telas | 4 | E101 | E104 |
| 7 Estados e retorno | 22 | E105 | E126 |
| 8 Navegação e acessibilidade | 5 | E127 | E131 |
| 9 Responsivo, textos e formatos | 13 | E132 | E144 |
| 10 Blindagem | 6 | E145 | E150 |
| **Total** | **150** | | |

## As 15 primeiras, se só der para fazer 15

Escolhidas por impacto na tarefa diária, dividido pelo esforço. Nenhuma depende de etapa fora da lista.

1. **E006** Conter a tabela de Empresas para Score, Status e ações voltarem à tela: o vendedor vê a nota, o status e as ações de cada empresa sem arrastar a página para o lado.
2. **E007** Quebrar em linhas os botões do cabeçalho de Empresas no celular: no celular a tela para de dançar para os lados e "Nova Empresa" aparece inteiro.
3. **E008** Devolver os filtros de Empresas entre 768 e 1023 px: em tablet ou janela dividida, os filtros voltam a abrir e funcionar.
4. **E009** Fazer as 8 abas do detalhe da empresa caberem no modal: as 8 abas da ficha ficam dentro da janela e ao alcance, também no celular.
5. **E018** Limitar a altura dos modais Nova empresa e Editar empresa: o botão de salvar e o X ficam sempre à vista, mesmo em notebook pequeno.
6. **E010** Trocar os símbolos corrompidos "?" em Sinais de intenção e na linha do tempo: a força do sinal volta a ser legível, e fica claro quem ligar primeiro.
7. **E011** Quebrar em linhas os botões do topo do Pipeline no celular: no celular, "Novo Negócio" fica à vista e a página não escorrega mais.
8. **E012** Arrumar a linha de totais do Pipeline que se parte em colunas: o valor total do funil aparece inteiro, em uma leitura só.
9. **E013** Quebrar em linhas o topo de Campanhas no celular: no celular, "Nova Campanha" aparece inteiro e a tela fica parada.
10. **E111** Confirmar o disparo e girar só a campanha clicada: nenhum e-mail sai por engano, e fica claro qual campanha está sendo enviada.
11. **E015** Separar a lixeira do botão de fechar no painel de notificações: fechar o painel e apagar as notificações viram dois botões separados, sem risco de trocar um pelo outro.
12. **E016** Mostrar a primeira linha da tabela de empresas do Dashboard: a empresa mais recente deixa de ficar escondida sob o título das colunas.
13. **E014** Impedir que "Primeiros passos" cubra o campo do Agente IA: quem está começando consegue escrever para o agente assim que abre a tela.
14. **E001** Fazer a barra de abas rolar dentro dela mesma no celular: no celular a tela para de escorregar para o lado e todas as abas ficam ao alcance do dedo.
15. **E004** Dar espaço para o fim da página aparecer acima da barra inferior: no celular, o último card e os botões do fim da lista ficam visíveis e tocáveis.

## Onda 1: Quebras de design

### E001 — Fazer a barra de abas rolar dentro dela mesma no celular

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: `TabsList` é `inline-flex` sem limite de largura: a página inteira passa a rolar para o lado em 375 px. Medido: Lixeira 927 px, API & Webhooks 575 px, Analytics 524 px, Oráculo 343 px e Automações 93 px.
* Usuário percebe: No celular a tela para de escorregar para o lado e todas as abas ficam ao alcance do dedo.
* Evidência: `src/components/ui/tabs.tsx:15`, `src/components/lux/IntegrationsView.tsx:39`, `src/components/lux/RecycleBinView.tsx:147`, `src/components/lux/AnalyticsView.tsx:133` (5 telas com rolagem lateral medida em 375 px)
* Mudança: Em `TabsList`: de `inline-flex h-10 items-center justify-center` para `flex w-full max-w-full h-10 items-center justify-start overflow-x-auto sm:inline-flex sm:w-auto`; em `TabsTrigger`, acrescentar `shrink-0`.
* Arquivos: `src/components/ui/tabs.tsx`
* Aceite: Em 375 px, `document.documentElement.scrollWidth === innerWidth` em `/?view=integrations`, `recycle-bin`, `analytics`, `lusha` e `automations`; a última aba recebe foco e aparece ao rolar a barra.
* Impacto: A · Esforço: P · Risco: M
* Depende de: —
* Status: [ ]

### E002 — Devolver a forma quadrada à caixa de seleção

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: A caixa tem 16 px e usa `rounded-sm`, que neste tema vale 8 px: vira um círculo e parece botão de opção única. Medido no navegador: raio 8 px em 16 px.
* Usuário percebe: A pessoa reconhece de imediato que pode marcar vários itens da lista.
* Evidência: `src/components/ui/checkbox.tsx:14` (1 componente, presente em toda tabela com seleção)
* Mudança: `rounded-sm` → `rounded` (4 px) e `border-primary` → `border-input`, mantendo o preenchimento primário quando marcada.
* Arquivos: `src/components/ui/checkbox.tsx`
* Aceite: `getComputedStyle` da caixa em `/?view=companies` devolve `border-radius: 4px`.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E003 — Usar um anel de foco só, sem mudar a forma do elemento

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: A regra global fora de camada aplica `border-radius: 12px` a qualquer elemento focado e soma um contorno ao anel que já existe. Medido: item sem raio passa a 12 px ao receber foco, com contorno e anel juntos.
* Usuário percebe: Ao navegar com Tab, o destaque fica limpo e os botões não mudam de formato.
* Evidência: `src/index.css:474`, `src/index.css:775`, `src/index.css:778` (2 regras globais para o mesmo estado)
* Mudança: Remover o bloco `*:focus-visible` fora de `@layer` e manter o de `@layer base` com `ring-2 ring-ring ring-offset-2`.
* Arquivos: `src/index.css`
* Aceite: `grep -c "\*:focus-visible" src/index.css` devolve 1; focar um filtro de Empresas com Tab não altera o `border-radius`.
* Impacto: M · Esforço: P · Risco: M
* Depende de: —
* Status: [ ]

### E004 — Dar espaço para o fim da página aparecer acima da barra inferior

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: A regra global `main { padding-bottom: 4rem }` vence o `pb-24` da tela: sobram 64 px para uma barra de 65 px. O último item encosta na barra.
* Usuário percebe: No celular, o último card e os botões do fim da lista ficam visíveis e tocáveis.
* Evidência: `src/index.css:768`, `src/index.css:770`, `src/pages/Index.tsx:201` (1 regra global contra 1 classe)
* Mudança: Remover a regra `@media (max-width: 1023px) { main {…} }`. Vale o `pb-24` (96 px) já escrito, somado a `env(safe-area-inset-bottom)`.
* Arquivos: `src/index.css`, `src/pages/Index.tsx`
* Aceite: Em 375 px, `getComputedStyle(main).paddingBottom` devolve pelo menos 96 px.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E005 — Aplicar a fonte do sistema aos avisos

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: O aviso do `sonner` usa a fonte padrão do aparelho em vez de Space Grotesk. Medido: `ui-sans-serif, system-ui`.
* Usuário percebe: Os avisos passam a parecer parte do sistema.
* Evidência: `src/components/ui/sonner.tsx:16` (58 arquivos importam `sonner`)
* Mudança: Acrescentar `font-sans` à classe `toast` de `toastOptions.classNames`.
* Arquivos: `src/components/ui/sonner.tsx`
* Aceite: `getComputedStyle([data-sonner-toast]).fontFamily` começa com `"Space Grotesk"`.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E006 — Conter a tabela de Empresas para Score, Status e ações voltarem à tela

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em Empresas a 1366 px a página fica 297 px mais larga que a tela (599 px com textos longos) e as colunas Score, Status e ações saem pela direita.
* Usuário percebe: O vendedor vê a nota, o status e as ações de cada empresa sem arrastar a página para o lado.
* Evidência: `src/components/lux/CompaniesView.tsx:616`, `src/components/lux/CompaniesView.tsx:649`
* Mudança: De `flex-1 space-y-3` para `min-w-0 flex-1 space-y-3` na coluna da tabela, para que o `overflow-x-auto` que já existe passe a atuar dentro do card.
* Arquivos: `src/components/lux/CompaniesView.tsx`
* Aceite: rolagem lateral = 0 em 1366 e 1920, com dados e com texto longo. Junto com a etapa que reduz a altura da linha, Score e Status ficam visíveis em 1366 com dados sem rolagem lateral.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E007 — Quebrar em linhas os botões do cabeçalho de Empresas no celular

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em Empresas a 375 px a página fica com 475 px de largura (rolagem lateral 100) porque o grupo de botões não quebra linha, e "Nova Empresa" sai cortado.
* Usuário percebe: No celular a tela para de dançar para os lados e "Nova Empresa" aparece inteiro.
* Evidência: `src/components/lux/CompaniesView.tsx:567`
* Mudança: De `flex items-center gap-2` para `flex flex-wrap items-center gap-2 w-full sm:w-auto`, com "Nova Empresa" em primeiro lugar abaixo de 640 px.
* Arquivos: `src/components/lux/CompaniesView.tsx`
* Aceite: rolagem lateral = 0 a 375 px com dados, com texto longo e vazia; todos os botões inteiros dentro da margem de 16 px.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E008 — Devolver os filtros de Empresas entre 768 e 1023 px

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em Empresas, de 768 a 1023 px, o conteúdo dos filtros não aparece nem abre: a versão fixa exige 1024 px e a versão recolhível só funciona abaixo de 768 px.
* Usuário percebe: Em tablet ou janela dividida, os filtros voltam a abrir e funcionar.
* Evidência: `src/components/lux/CompanyFilters.tsx:275`, `src/components/lux/CompanyFilters.tsx:295`, `src/components/lux/CompanyFilters.tsx:299`. NÃO VERIFICADO VISUALMENTE
* Mudança: Trocar a condição `isMobile` por estado de recolhido válido até 1023 px: painel recolhível com `lg:hidden`, seta com `lg:hidden` e clique sempre ativo; manter `hidden lg:block` para a versão fixa.
* Arquivos: `src/components/lux/CompanyFilters.tsx`
* Aceite: Em 800 e 1000 px, clicar em Filtros abre e fecha as facetas; em 1024 px ficam sempre abertas.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E009 — Fazer as 8 abas do detalhe da empresa caberem no modal

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No detalhe da empresa a 1366 px as 8 abas terminam em cerca de x=1180 e o modal acaba em 1067, deixando "Consentimento" uns 113 px para fora, sobre a página.
* Usuário percebe: As 8 abas da ficha ficam dentro da janela e ao alcance, também no celular.
* Evidência: `src/components/lux/CompanyDetailModal.tsx:319`, `src/components/lux/CompanyDetailModal.tsx:224`
* Mudança: Modal de `max-w-3xl` para 896 px (`max-w-4xl`); lista de abas com `overflow-x-auto` e cada aba com `shrink-0 whitespace-nowrap`.
* Arquivos: `src/components/lux/CompanyDetailModal.tsx`
* Aceite: Nenhuma aba ultrapassa a borda do modal em 375, 1366 e 1920; todas são alcançáveis por rolagem interna ou teclado.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E010 — Trocar os símbolos corrompidos "?" em Sinais de intenção e na linha do tempo

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em Sinais de intenção a lista mostra texto corrompido em toda empresa: "?? Alta", "M?dia", "3 sinals ? 2 fortes ? mais recente" e "com sinal ? clique".
* Usuário percebe: A força do sinal volta a ser legível, e fica claro quem ligar primeiro.
* Evidência: `src/components/lux/IntentSignalsView.tsx:495`, `src/components/lux/IntentSignalsView.tsx:552`, `src/components/lux/IntentSignalsView.tsx:561`, `src/components/lux/IntentSignalsView.tsx:562`, `src/components/lux/IntentSignalsView.tsx:563`, `src/lib/companyTimeline.ts:98` (5 trechos corrompidos em 4 linhas, mais 1 plural errado, em 1 arquivo)
* Mudança: "?? Alta" → "Alta"; "M?dia" → "Média"; " ? " → " · "; "com sinal ? clique" → "com sinal. Clique"; "sinals" → "sinais". No item (linha 593), retirar também o emoji de fogo.
* Arquivos: `src/components/lux/IntentSignalsView.tsx`, `src/lib/companyTimeline.ts`
* Aceite: Nenhum "?" nem "sinals" nos textos da lista em 375, 1366 e 1920.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E011 — Quebrar em linhas os botões do topo do Pipeline no celular

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em 375 px a barra de ações do Pipeline não quebra linha e alarga a página em 217 px (rolagem lateral=217, conteúdo com 592 px), mesmo sem nenhum negócio.
* Usuário percebe: No celular, "Novo Negócio" fica à vista e a página não escorrega mais.
* Evidência: `src/components/lux/DealsView.tsx:147`, `src/components/lux/DealsView.tsx:148`, `src/components/lux/DealsView.tsx:168` (1 barra com 4 botões (DealsView.tsx:147-172); medido em cheio.375 e vazio.375)
* Mudança: `flex gap-2` → `flex flex-wrap gap-2 w-full sm:w-auto`; "Novo Negócio" primeiro no celular (`order-first sm:order-none`), e os 4 botões na mesma altura: "Recalcular previsões" de size sm (36 px) para o padrão 40 px.
* Arquivos: `src/components/lux/DealsView.tsx`
* Aceite: Em 375 px rolagem lateral=0 com dados, com texto longo e vazia; os 4 botões ficam inteiros dentro de 16 a 359 px e têm 40 px de altura.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E012 — Arrumar a linha de totais do Pipeline que se parte em colunas

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: O resumo "negócios, Total, Ponderado" é um flex com texto solto, então cada trecho vira uma coluna e quebra por conta própria: em 375 px chega a 9 linhas e, em 1366 px, vira 3 colunas de até 3 linhas quando há várias moedas, empurrando o quadro para baixo.
* Usuário percebe: O valor total do funil aparece inteiro, em uma leitura só.
* Evidência: `src/components/lux/DealsView.tsx:132`, `src/components/lux/DealsView.tsx:133`, `src/components/lux/DealsView.tsx:136`, `src/components/lux/DealsView.tsx:141` (1 bloco; o defeito aparece com 2 ou mais moedas (formatCurrencyTotals em src/lib/money.ts:56 junta por " · ") e sempre em 375 px)
* Mudança: `flex items-center gap-2` → lista `flex flex-wrap gap-x-4 gap-y-1` com 3 blocos inteiros (`whitespace-nowrap`): "30 negócios", "Total R$ x", "Ponderado R$ y"; rótulo em text-xs e valor em text-sm font-medium com tabular-nums (sem font-mono); ícone com `shrink-0`.
* Arquivos: `src/components/lux/DealsView.tsx`
* Aceite: Em 1366 px com 1 moeda o resumo ocupa 1 linha; nenhum rótulo se separa do próprio valor em 375, 1366 e 1920 px; o quadro começa até y=300 em 1366 px.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E013 — Quebrar em linhas o topo de Campanhas no celular

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em 375 px o conjunto Campanhas, Templates e "Nova Campanha" não quebra e estoura 38 px, mesmo com a lista vazia (rolagem lateral=38).
* Usuário percebe: No celular, "Nova Campanha" aparece inteiro e a tela fica parada.
* Evidência: `src/components/lux/CampaignsView.tsx:338`, `src/components/lux/CampaignsView.tsx:339`, `src/components/lux/CampaignsView.tsx:360` (1 topo; medido em vazio.375)
* Mudança: `flex items-center gap-2` → `flex flex-wrap items-center gap-2 w-full sm:w-auto`; alternador e botão com a mesma altura (40 px); os dois botões do alternador com `aria-pressed`.
* Arquivos: `src/components/lux/CampaignsView.tsx`
* Aceite: rolagem lateral=0 em vazio.375; "Nova Campanha" inteiro na tela; alternador anuncia qual visão está ativa.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E014 — Impedir que "Primeiros passos" cubra o campo do Agente IA

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: O cartão flutuante "Primeiros passos" (304 px de largura) cobre o botão "Enviar" em 1366 px e, em 375 px, também quase todo o campo de texto e metade da saudação.
* Usuário percebe: Quem está começando consegue escrever para o agente assim que abre a tela.
* Evidência: `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx:21`, `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx:39`, `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx:55`, `src/components/lux/AIAgentView.tsx:263` (1 cartão fixo; visto cobrindo controles em vazio.375 e vazio.1366)
* Mudança: Aberto por padrão em toda tela → recolhido em pílula por padrão abaixo de 1024 px, e na tela do Agente IA em qualquer largura; lembrar a escolha de recolher; pílula posicionada acima da linha do campo de mensagem.
* Arquivos: `src/components/lux/onboarding/ChecklistPrimeirosPassos.tsx`
* Aceite: Em vazio.375 e vazio.1366 o campo e o botão "Enviar" estão inteiros e clicáveis; a pílula não encosta em nenhum controle.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E015 — Separar a lixeira do botão de fechar no painel de notificações

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No painel de notificações, em 1366 e em 375, o X de fechar fica por cima do botão de apagar todas: os centros estão a cerca de 6px um do outro (X em 1342,24 e lixeira em 1336,30).
* Usuário percebe: Fechar o painel e apagar as notificações viram dois botões separados, sem risco de trocar um pelo outro.
* Evidência: `src/components/lux/NotificationsPanel.tsx:200`, `src/components/lux/NotificationsPanel.tsx:202`, `src/components/lux/NotificationsPanel.tsx:219`
* Mudança: Reservar a área do X no cabeçalho: SheetHeader de `p-4 pb-3` para `p-4 pb-3 pr-14`, mantendo "Marcar lidas" e a lixeira à esquerda do X com pelo menos 8px de folga.
* Arquivos: `src/components/lux/NotificationsPanel.tsx`
* Aceite: Em 375, 1366 e 1920 as áreas clicáveis da lixeira e do X não se cruzam e há 8px ou mais entre elas.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E016 — Mostrar a primeira linha da tabela de empresas do Dashboard

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Na tabela Empresas Identificadas, o cabeçalho de 41px fica por cima da primeira linha, que começa em top 0; com 1 empresa cadastrada a única linha fica parcialmente escondida.
* Usuário percebe: A empresa mais recente deixa de ficar escondida sob o título das colunas.
* Evidência: `src/components/lux/CompanyTable.tsx:115`, `src/components/lux/CompanyTable.tsx:118`, `src/components/lux/CompanyTable.tsx:138`, `src/components/lux/CompanyTable.tsx:140`
* Mudança: Tirar o cabeçalho de dentro da área de altura `totalHeight` e colocá-lo acima do contêiner das linhas (ou somar a altura do cabeçalho ao `top` de cada linha e ao `totalHeight`).
* Arquivos: `src/components/lux/CompanyTable.tsx`
* Aceite: Com 1 e com 30 empresas, a primeira linha aparece inteira logo abaixo do cabeçalho e a última pode ser rolada até ficar inteira.
* Impacto: A · Esforço: P · Risco: M
* Depende de: —
* Status: [ ]

### E017 — Mostrar o nome do provedor no editor de preços do Dashboard

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No cartão Custo de enriquecimento em 1366, o nome do provedor fica com largura 0 no editor de preços e sobram só campos com número, sem dizer de qual provedor é cada um; em 1920 o nome tem só 92px e corta o complemento ("LeadContact…").
* Usuário percebe: Fica claro de qual serviço é cada preço, e dá para salvar também no celular.
* Evidência: `src/components/lux/EnrichmentCostPanel.tsx:166`, `src/components/lux/EnrichmentCostPanel.tsx:184`, `src/components/lux/EnrichmentCostPanel.tsx:219`, `src/components/lux/EnrichmentCostPanel.tsx:220`, `src/components/lux/EnrichmentCostPanel.tsx:230`
* Mudança: Trocar as duas grades `sm:grid-cols-2` por uma coluna única (`grid gap-2`), dar ao nome `min-w-[96px] flex-1` com `title`, e aos botões `shrink-0`.
* Arquivos: `src/components/lux/EnrichmentCostPanel.tsx`
* Aceite: Em 375, 1366 e 1920, com menu aberto e recolhido, todo campo tem o nome do provedor legível ao lado e o botão de salvar inteiro dentro do cartão.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E018 — Limitar a altura dos modais Nova empresa e Editar empresa

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em 1366x768 os modais Nova empresa e Editar empresa são mais altos que a tela: o título encosta em y=0 e o botão de salvar fica cortado em y=768.
* Usuário percebe: O botão de salvar e o X ficam sempre à vista, mesmo em notebook pequeno.
* Evidência: `src/components/lux/AddCompanyDialog.tsx:182`, `src/components/lux/EditCompanyDialog.tsx:342` (2 modais (grep DialogContent className="sm:max-w-lg"))
* Mudança: De `sm:max-w-lg` para `sm:max-w-[640px] max-h-[85dvh] flex flex-col`; campos em área com `flex-1 min-h-0 overflow-y-auto`; rodapé fixo com Cancelar (contorno) e Salvar (primário) alinhados à direita com `gap-2`.
* Arquivos: `src/components/lux/AddCompanyDialog.tsx`, `src/components/lux/EditCompanyDialog.tsx`
* Aceite: Em 1366x768 e 375x812 título, X e botões ficam visíveis sem rolar a página; só o miolo rola.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E019 — Separar nome e ações no cartão da campanha

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No cartão de Campanhas os até 8 botões não quebram linha: em 1366 px o nome fica com cerca de 55 px e se parte em 3 linhas (7 no nome longo), e em 375 px a página estoura 696 px.
* Usuário percebe: O nome da campanha fica legível e todas as ações ficam ao alcance no celular.
* Evidência: `src/components/lux/CampaignsView.tsx:495`, `src/components/lux/CampaignsView.tsx:496`, `src/components/lux/CampaignsView.tsx:498`, `src/components/lux/CampaignsView.tsx:513`, `src/components/lux/SeloVisibilidade.tsx:30` (1 cartão repetido 30 vezes; rolagem lateral 696 (375 px), 735 (375 px) e 8 (1366 px))
* Mudança: `flex items-center justify-between` → coluna com 2 linhas: nome (text-base font-semibold, `min-w-0 truncate` com title) mais selos `shrink-0 whitespace-nowrap`; embaixo as ações em `flex flex-wrap gap-2`.
* Arquivos: `src/components/lux/CampaignsView.tsx`, `src/components/lux/SeloVisibilidade.tsx`
* Aceite: rolagem lateral=0 em 375 e 1366 px com dados e com texto longo; nome em 1 linha em 1366 px; selos "Só eu" e "Meu time" em 1 linha; todas as ações alcançáveis em 375 px.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E020 — Conter o filtro de datas do histórico do Oráculo dentro do cartão em 1366

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No Oráculo em 1366 px o segundo campo de data termina em 1389 px, 24 px além da tela, e cria rolagem horizontal na página inteira.
* Usuário percebe: O filtro de datas aparece inteiro e a tela para de balançar.
* Evidência: `src/components/lux/LushaIntelligenceView.tsx:1700`, `src/components/lux/LushaIntelligenceView.tsx:1720`, `src/components/lux/LushaIntelligenceView.tsx:1732`
* Mudança: A grade md:grid-cols-4 passa a grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_180px_auto]; o par de datas recebe min-w-0 e cada campo min-w-0 w-36; espaço de 8 px entre os campos.
* Arquivos: `src/components/lux/LushaIntelligenceView.tsx`
* Aceite: Em 1366 px, scrollWidth do documento igual a clientWidth e os dois campos de data inteiros dentro do cartão.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E021 — Impedir que os cartões de sincronização estourem a largura no celular

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em Fornecedores e Transportadoras a página fica 59 px mais larga que a tela em 375 px e 1001 px mais larga quando a mensagem de erro é longa.
* Usuário percebe: A mensagem de falha cabe no cartão e o resto da tela continua no lugar.
* Evidência: `src/components/lux/EspelhoView.tsx:191`, `src/components/lux/EspelhoView.tsx:199`, `src/components/lux/EspelhoView.tsx:206`
* Mudança: Grade de grid gap-3 sm:grid-cols-2 para grid grid-cols-1 gap-4 sm:grid-cols-2; bloco de texto de min-w-0 para min-w-0 flex-1.
* Arquivos: `src/components/lux/EspelhoView.tsx`
* Aceite: Em 375 px, com texto longo, scrollWidth igual a 375.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E022 — Fazer o valor caber nos cartões de indicador do Dashboard

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No Dashboard em 1366, "R$ 384.501" em 30px monoespaçado termina em x=689 num cartão que acaba em 695 (invade o respiro de 20px), valores maiores saem cortados e o minigráfico de 80px passa da borda em Integrações.
* Usuário percebe: O valor de cada indicador aparece inteiro, com respiro, sem risco de leitura errada.
* Evidência: `src/components/lux/StatsGrid.tsx:211`, `src/components/lux/StatsGrid.tsx:213`, `src/components/lux/StatsGrid.tsx:215`, `src/components/lux/StatsGrid.tsx:239`, `src/components/lux/StatsGrid.tsx:293`
* Mudança: Valor de `font-mono text-4xl/text-3xl font-bold` para `text-[28px] font-semibold tabular-nums` (28/32, 600, tabular-nums) nos 5 cartões; bloco de texto com `min-w-0 flex-1`; minigráfico em linha própria abaixo do texto, com `w-full`; moeda acima de 1 milhão abreviada (`R$ 987,7 mi`) com o valor completo no `title`; cada moeda em sua linha.
* Arquivos: `src/components/lux/StatsGrid.tsx`
* Aceite: Com dados e com texto longo, em 375, 1366 e 1920 nenhum valor ou minigráfico ultrapassa o respiro interno do cartão e nada aparece cortado.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E023 — Corrigir o plural "avaliaçãoões" na aba Google

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Na aba Google do detalhe da empresa, com mais de uma avaliação o título mostra "10 AVALIAÇÃOÕES".
* Usuário percebe: A ficha do cliente mostra "avaliações", escrito certo.
* Evidência: `src/components/lux/CompanyReviewsList.tsx:218` (1 ocorrência)
* Mudança: De `avaliação{n > 1 ? "ões" : ""}` para `{n === 1 ? "avaliação" : "avaliações"}`, em caixa normal com `text-xs font-medium`.
* Arquivos: `src/components/lux/CompanyReviewsList.tsx`
* Aceite: 1 mostra "1 avaliação"; 10 mostra "10 avaliações".
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E024 — Corrigir o "NaN" impresso no gráfico Funil de Conversão do Analytics

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No Analytics a 1366 px, os rótulos à direita do funil mostram "NaN" no lugar do valor; no tema claro o mesmo texto é quase branco sobre fundo branco.
* Usuário percebe: O gestor vê quantos prospects há em cada etapa do funil.
* Evidência: `src/components/lux/analytics/ConversionTab.tsx:101`, `src/components/lux/analytics/ConversionTab.tsx:102`
* Mudança: LabelList da linha 101: sem dataKey e fill fixo hsl(48, 20%, 96%) → dataKey="value", fill="hsl(var(--foreground))", 12 px (text-xs), com margem direita de 48 px no FunnelChart para o número caber.
* Arquivos: `src/components/lux/analytics/ConversionTab.tsx`
* Aceite: Com dados de campanha, cada etapa mostra o número em pt-BR (1.284); nenhum "NaN" na página; rótulo legível nos temas escuro e claro a 1366 px.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E025 — Inverter a escala de cor do quadro Coortes de entrada

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No Analytics, a célula de 0 a 19% recebe a cor mais forte (bg-primary/70), a de 80 a 99% uma das mais fracas (bg-primary/10) e a de 100% a mais apagada de todas (bg-secondary/40); 0% e 17% ficam idênticos.
* Usuário percebe: A cor mais forte passa a marcar o mês que mais converteu.
* Evidência: `src/components/lux/analytics/CohortCard.tsx:6`, `src/components/lux/analytics/CohortCard.tsx:59`
* Mudança: Ordem de CORES do mais forte para o mais fraco → do mais fraco para o mais forte; pct 0 usa bg-secondary/40 (neutro) e as faixas 1-19, 20-39, 40-59, 60-79 e 80-100 usam bg-primary/10, /20, /35, /50 e /70.
* Arquivos: `src/components/lux/analytics/CohortCard.tsx`
* Aceite: Célula de 0% neutra, célula de 100% com a cor mais intensa e 0% visualmente diferente de 17%; teste unitário da função que escolhe a cor.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E026 — Fazer a barra de 12 abas da Lixeira caber na largura da página

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: As 12 abas da Lixeira alargam a página em 927 px a 375, 347 px a 1366 e ainda 70 px a 1920, porque a barra não rola dentro do contêiner de 768 px.
* Usuário percebe: Todas as 12 abas da Lixeira ficam na tela, sem arrastar a página.
* Evidência: `src/components/lux/RecycleBinView.tsx:136`, `src/components/lux/RecycleBinView.tsx:147`, `src/components/lux/RecycleBinView.tsx:149`
* Mudança: TabsList sem classe → "h-auto w-full flex-wrap justify-start gap-1" a partir de 768 px, e "flex-nowrap overflow-x-auto" com gatilhos shrink-0 abaixo disso.
* Arquivos: `src/components/lux/RecycleBinView.tsx`
* Aceite: Rolagem horizontal da página igual a 0 em 375, 1366 e 1920; as 12 abas visíveis sem rolar a 1366.
* Impacto: A · Esforço: P · Risco: B
* Depende de: E001
* Status: [ ]

### E027 — Conter o menu de abas de Configurações no celular

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: A 375 px as 5 abas de Configurações saem do cartão e alargam a página em 234 px; ao abrir Segurança, o conteúdo da tela fica cortado à esquerda.
* Usuário percebe: No celular, trocar de aba em Configurações não empurra mais a tela.
* Evidência: `src/components/lux/SettingsView.tsx:201`, `src/components/lux/SettingsView.tsx:206`
* Mudança: Contêiner "p-2 flex lg:flex-col gap-1" → acrescentar overflow-x-auto max-w-full; botões "w-full" → "shrink-0 whitespace-nowrap lg:w-full".
* Arquivos: `src/components/lux/SettingsView.tsx`
* Aceite: A 375 px nenhuma aba de Configurações gera rolagem horizontal da página, e "API & Chaves" fica em uma linha.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E028 — Mostrar o nome do membro no celular na tela Workspaces

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: A 375 px o seletor de papel de 110 px e os 4 botões de ícone cobrem o nome: em 4 de 5 membros só se lê a data de entrada, e a linha passa de 69 para cerca de 98 px.
* Usuário percebe: No celular, o administrador vê de quem é a linha antes de mudar o papel ou remover.
* Evidência: `src/components/lux/organizations/MemberRow.tsx:69`, `src/components/lux/organizations/MemberRow.tsx:73`, `src/components/lux/organizations/MemberRow.tsx:90`, `src/components/lux/organizations/MemberRow.tsx:112`
* Mudança: Linha "flex items-center justify-between gap-3" → "flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"; bloco de ações com w-full justify-end sm:w-auto, abaixo do nome.
* Arquivos: `src/components/lux/organizations/MemberRow.tsx`
* Aceite: A 375 px o nome dos 5 membros aparece inteiro ou com reticências após pelo menos 160 px, sem sobreposição com o seletor.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E029 — Exibir os botões de convite no celular na tela Workspaces

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: A 375 px a faixa Convites por link mostra só o papel e o e-mail (120 + 190 px); Enviar por e-mail, Gerar link e CSV ficam cortados pelo overflow-hidden do cartão, sem rolagem.
* Usuário percebe: Dá para convidar pessoas pelo celular.
* Evidência: `src/components/lux/organizations/InviteSection.tsx:88`, `src/components/lux/organizations/InviteSection.tsx:94`, `src/components/lux/organizations/InviteSection.tsx:104`, `src/components/lux/organizations/InviteSection.tsx:111`
* Mudança: Linhas 94 e 104 "flex items-center" → acrescentar flex-wrap e w-full sm:w-auto; campo w-[190px] → w-full sm:w-[190px]; abas de filtro (154) com overflow-x-auto max-w-full.
* Arquivos: `src/components/lux/organizations/InviteSection.tsx`
* Aceite: A 375 px os três botões aparecem inteiros dentro do cartão e o filtro alcança Expirados.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E030 — Quebrar a barra de ações do histórico do Oráculo em telas de 375

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em 375 px a página do Oráculo fica 343 px mais larga que a tela (360 px com textos longos), em grande parte porque o cabeçalho do histórico tem até 5 controles numa linha que não quebra.
* Usuário percebe: No celular, exportar e limpar ficam ao alcance, sem arrastar a tela.
* Evidência: `src/components/lux/LushaIntelligenceView.tsx:1637`, `src/components/lux/LushaIntelligenceView.tsx:1645`, `src/components/lux/LushaIntelligenceView.tsx:1822`
* Mudança: Cabeçalho e grupo de ações recebem flex-wrap gap-2; abaixo de 640 px, exportar, preferências e limpar vão para um menu de três pontos de 44 px. Nas linhas do histórico, o bloco de ações passa para baixo do domínio em flex-wrap.
* Arquivos: `src/components/lux/LushaIntelligenceView.tsx`
* Aceite: Em 375 px, scrollWidth igual a 375 com dados e com texto longo, com todas as ações alcançáveis sem rolagem lateral.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E031 — Alinhar o cabeçalho às colunas na tabela de empresas do Dashboard

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em 1920 o título "Setor" começa em x=525 e o dado do setor em x=643, uma diferença de 118px, porque o cabeçalho usa largura automática e as linhas usam flex com larguras fixas.
* Usuário percebe: Cada título fica em cima do dado que descreve.
* Evidência: `src/components/lux/CompanyTable.tsx:119`, `src/components/lux/CompanyTable.tsx:120`, `src/components/lux/CompanyTable.tsx:138`, `src/components/lux/CompanyTable.tsx:144`
* Mudança: Usar a mesma grade no cabeçalho e nas linhas, por exemplo `grid grid-cols-[minmax(0,1fr)_160px_160px_96px_128px]`, com o mesmo `p-3`.
* Arquivos: `src/components/lux/CompanyTable.tsx`
* Aceite: Em 1366 e 1920 a borda esquerda de cada título coincide com a do dado da coluna, com tolerância de 2px.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E032 — Alinhar à esquerda os itens longos do menu lateral

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em 375, 1366 e 1920, "Fornecedores e Transportadoras" e "Sinais de Intenção" (quando tem contador) quebram em 2 linhas centralizadas e ocupam 58px, contra 38px dos demais itens.
* Usuário percebe: Os itens do menu ficam todos alinhados, fáceis de percorrer.
* Evidência: `src/components/lux/layout/Sidebar.tsx:328`, `src/components/lux/layout/Sidebar.tsx:349`, `src/components/lux/layout/nav-items.ts:99`, `src/components/lux/layout/nav-items.ts:102`
* Mudança: Rótulo de `relative z-10` para `relative z-10 min-w-0 flex-1 truncate text-left`, com `title={item.label}`; atalho e contador com `shrink-0`.
* Arquivos: `src/components/lux/layout/Sidebar.tsx`
* Aceite: Todos os itens do menu têm a mesma altura, com rótulo alinhado à esquerda em uma linha, com e sem contador.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E033 — Corrigir os números cortados e a falta de legenda no gráfico do Dashboard

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No gráfico Performance Semanal em 1366 e 1920, o eixo mostra ".25" e ").75" cortados na esquerda, usa frações de empresa e não há legenda para as 2 linhas.
* Usuário percebe: Dá para ler a escala do gráfico e saber qual linha é qual sem passar o mouse.
* Evidência: `src/components/lux/dashboard/PerformanceChart.tsx:77`, `src/components/lux/dashboard/PerformanceChart.tsx:97`, `src/components/lux/dashboard/PerformanceChart.tsx:102`, `src/components/lux/dashboard/PerformanceChart.tsx:105`, `src/components/lux/dashboard/PerformanceChart.tsx:121`
* Mudança: Margem `left: -10` para `left: 0`; `YAxis` com `allowDecimals={false}` e `width={40}`; legenda fixa no topo do cartão com "Raspadas" e "Qualificadas" em `text-xs` e a cor de cada linha.
* Arquivos: `src/components/lux/dashboard/PerformanceChart.tsx`
* Aceite: O eixo mostra só números inteiros e completos em 375, 1366 e 1920, e as duas séries têm nome visível sem passar o mouse.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E034 — Tornar legível o percentual do anel nas Automações do Dashboard

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No cartão Automações, a taxa aparece dentro de um anel de 28px em letra de 8px e sem o sinal de %, difícil de ler e sem dizer o que o número significa.
* Usuário percebe: O percentual da automação fica legível e com o sinal de %.
* Evidência: `src/components/lux/AutomationsList.tsx:138`, `src/components/lux/AutomationsList.tsx:163`, `src/components/lux/AutomationsList.tsx:164`, `src/components/lux/AutomationsList.tsx:165`
* Mudança: Tirar o número de dentro do anel e mostrar `Math.round(progress)%` ao lado dos demais dados da linha em `text-xs tabular-nums`, com o anel apenas decorativo (`aria-hidden`).
* Arquivos: `src/components/lux/AutomationsList.tsx`
* Aceite: O percentual aparece inteiro, arredondado, com 12px ou mais, em todas as linhas com texto longo.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E035 — Dar contraste ao selo Melhoria e ao ícone de enriquecimento

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No tema escuro, o selo "Melhoria" em Novidades e o ícone de enriquecimento em Notificações usam `text-accent-foreground` sobre fundo escuro e ficam quase invisíveis (2 pontos).
* Usuário percebe: O selo e o ícone passam a ser vistos e entendidos.
* Evidência: `src/components/lux/ChangelogDialog.tsx:20`, `src/components/lux/NotificationsPanel.tsx:36` (2 ocorrências nos dois arquivos: grep -n "text-accent-foreground" src/components/lux/ChangelogDialog.tsx src/components/lux/NotificationsPanel.tsx)
* Mudança: Trocar `text-accent-foreground` por `text-foreground` no selo (com `bg-muted border-border`) e no ícone.
* Arquivos: `src/components/lux/ChangelogDialog.tsx`, `src/components/lux/NotificationsPanel.tsx`
* Aceite: Selo e ícone têm contraste de pelo menos 4,5:1 e 3:1, respectivamente, nos temas claro e escuro.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E036 — Reorganizar a linha de conta de e-mail em API & Webhooks

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: A 1366 px o e-mail da conta cabe em 57 a 134 dos 192 px necessários; a 375 px ele some, o erro quebra em uma palavra por linha e os botões saem do cartão.
* Usuário percebe: O endereço da conta de e-mail aparece inteiro, com as ações ao lado.
* Evidência: `src/components/lux/integrations/EmailAccountsPanel.tsx:377`, `src/components/lux/integrations/EmailAccountsPanel.tsx:382`, `src/components/lux/integrations/EmailAccountsPanel.tsx:383`, `src/components/lux/integrations/EmailAccountsPanel.tsx:477`
* Mudança: Linha única → duas linhas: e-mail (text-sm font-medium 14/20, com title) e selos com flex-wrap e whitespace-nowrap; ações em linha própria abaixo de 1536 px (flex-wrap, gap 8). "→ Org" → "Compartilhar"; "→ Pessoal" → "Tornar pessoal".
* Arquivos: `src/components/lux/integrations/EmailAccountsPanel.tsx`
* Aceite: A 1366 px um e-mail de 25 caracteres aparece inteiro; a 375 px e-mail e ações ficam dentro do cartão, sem selo em duas linhas.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E037 — Devolver a rolagem às 6 listas do Monitoramento cortadas sem barra

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: Em 1366 px a lista Últimas execuções tem 2030 px de conteúdo em uma caixa de 420 px que não rola (1610 px inacessíveis); em Auditoria de Execução são 4500 px em 512 px, em Particionamento 2448 em 320 e em Disjuntores 818 em 538.
* Usuário percebe: Dá para chegar ao fim das listas, que hoje acabam cortadas.
* Evidência: `src/components/lux/monitoring/AutomationStatusPanel.tsx:273`, `src/components/lux/monitoring/AutomationStatusPanel.tsx:317`, `src/components/lux/monitoring/AutomationLogsPanel.tsx:162`, `src/components/lux/monitoring/PartitionAdvisoryPanel.tsx:168`, `src/components/lux/monitoring/CircuitBreakerPanel.tsx:222`, `src/components/lux/monitoring/ResilienceSimulatorPanel.tsx:146` (6 usos em 5 arquivos: grep -rn 'ScrollArea className="max-h' src/components/lux/monitoring. Quatro foram medidos cortados; ScrapeStatus :273 e o Simulador :146 usam o mesmo código, sem conteúdo suficiente na captura)
* Mudança: De: <ScrollArea className="max-h-..."> (a altura máxima fica só na moldura, que corta; a área interna cresce até o conteúdo). Para: <div className="max-h-... overflow-y-auto"> com a mesma altura; em Disjuntores, tirar o limite de 70vh e deixar os cartões correrem na página.
* Arquivos: `src/components/lux/monitoring/AutomationStatusPanel.tsx`, `src/components/lux/monitoring/AutomationLogsPanel.tsx`, `src/components/lux/monitoring/PartitionAdvisoryPanel.tsx`, `src/components/lux/monitoring/CircuitBreakerPanel.tsx`, `src/components/lux/monitoring/ResilienceSimulatorPanel.tsx`
* Aceite: Em cada lista a altura do conteúdo é maior que a altura visível, a roda do mouse move a lista e o último item pode ser visto em 1366 e 375 px.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E038 — Dar margem e largura máxima à página de Monitoramento

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: O conteúdo começa em x=0 e os cartões vão de borda a borda nas três larguras (375, 1366 e 1920 px), sem nenhum pixel de margem.
* Usuário percebe: O monitoramento ganha margem e fica do tamanho das outras telas.
* Evidência: `src/pages/Monitoring.tsx:366`, `src/App.tsx:255` (30 abas herdam o defeito da mesma raiz)
* Mudança: De: "space-y-6 animate-in ...". Para: acrescentar "mx-auto w-full max-w-[1600px] px-4 py-4 lg:px-6 lg:py-6" (1600 px centralizados, 16 px abaixo de 1024 e 24 px a partir de 1024).
* Arquivos: `src/pages/Monitoring.tsx`
* Aceite: O título começa em x=16 em 375 px e x=24 em 1366 px; em 1920 px o conteúdo mede no máximo 1600 px e fica centralizado.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E039 — Conter a página de Status Automações em 375 px com texto longo

* Onda: 1 Quebras de design
* Tipo: Correção
* Problema: No tela com texto longo em 375 px a página fica com 1238 px de largura, 863 px além da tela, porque a grade de cartões não limita a coluna.
* Usuário percebe: Texto longo quebra a linha e a página não estica no celular.
* Evidência: `src/components/lux/monitoring/AutomationStatusPanel.tsx:222`, `src/components/lux/monitoring/AutomationStatusPanel.tsx:283`
* Mudança: De: "grid gap-4 lg:grid-cols-2". Para: "grid grid-cols-1 gap-4 lg:grid-cols-2" com min-w-0 nos dois cartões e truncate com title no nome da etapa.
* Arquivos: `src/components/lux/monitoring/AutomationStatusPanel.tsx`
* Aceite: Com texto longo em 375 px a largura do documento é igual a 375 px.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]


## Onda 2: Fundação

### E040 — Criar os 8 papéis de texto como utilitários

* Onda: 2 Fundação
* Tipo: Padronização
* Problema: O sistema usa 13 tamanhos de texto em 2.946 pontos e só 34 definições de altura de linha. Nenhum papel tem nome.
* Usuário percebe: Base invisível: permite que as telas seguintes fiquem com letras coerentes.
* Evidência: `tailwind.config.ts:17`, `src/index.css:508` (2.946 usos; 68% dentro da escala). NÃO VERIFICADO VISUALMENTE
* Mudança: Criar com `@utility` os papéis `texto-apoio`, `texto-rotulo`, `texto-corpo`, `texto-enfase`, `titulo-card`, `titulo-secao`, `titulo-pagina` e `numero-destaque`, com os valores de PADRAO-ALVO A1.
* Arquivos: `src/index.css`
* Aceite: `grep -c "@utility \(texto\|titulo\|numero\)-" src/index.css` devolve 8 e `npm run build` termina sem erro.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E041 — Reduzir os raios a quatro valores

* Onda: 2 Fundação
* Tipo: Padronização
* Problema: Há 8 formas de escrever raio, e `rounded-lg` e `rounded-xl` medem os mesmos 12 px. `rounded-sm` vale 8 px, mais que o `rounded` puro (4 px).
* Usuário percebe: Cards, modais e botões passam a ter o mesmo acabamento de canto.
* Evidência: `tailwind.config.ts:81`, `src/index.css:8` (957 usos; 79% dentro da escala)
* Mudança: Em `borderRadius`: `sm` = 4 px, `md` = 10 px, `lg` = 12 px, `xl`, `2xl` e `3xl` = `var(--radius)`.
* Arquivos: `tailwind.config.ts`
* Aceite: No navegador, `rounded-2xl` e `rounded-3xl` devolvem 12 px e `rounded-sm` devolve 4 px.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E002
* Status: [ ]

### E042 — Definir três sombras e um brilho com nome

* Onda: 2 Fundação
* Tipo: Padronização
* Problema: São 30 formas de sombra em 93 usos; 30 usos têm valor escrito à mão.
* Usuário percebe: Modais, menus e cards passam a ter profundidade coerente.
* Evidência: `src/index.css:509`, `tailwind.config.ts:16` (93 usos; 55% dentro da escala). NÃO VERIFICADO VISUALMENTE
* Mudança: Declarar `boxShadow` com `sm`, `md` e `lg` em `tailwind.config.ts`; `xl` e `2xl` apontam para `lg`. Manter `glow-primary` como único brilho.
* Arquivos: `tailwind.config.ts`, `src/index.css`
* Aceite: `shadow-2xl` e `shadow-lg` geram o mesmo valor computado.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E043 — Nomear a escala de camadas

* Onda: 2 Fundação
* Tipo: Padronização
* Problema: Há 11 valores de `z-index`, com saltos até 300: avisos, tour, busca e modais disputam a frente sem ordem definida.
* Usuário percebe: Um aviso ou menu nunca mais fica escondido atrás de outro elemento.
* Evidência: `src/components/ui/toast.tsx:17`, `src/components/lux/OnboardingTour.tsx:108`, `src/components/lux/ConnectionStatus.tsx:46` (55 usos; 10 arbitrários em 8 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: Declarar `zIndex` com `fixo` 10, `barra` 30, `menu` 40, `modal` 50, `aviso` 60 e `acesso` 70, e trocar os 10 usos arbitrários.
* Arquivos: `tailwind.config.ts`, padrão `z-\[[0-9]+\]` em src/
* Aceite: `grep -rnE "z-\[[0-9]+\]" src --include=*.tsx | wc -l` devolve 0.
* Impacto: M · Esforço: P · Risco: M
* Depende de: —
* Status: [ ]

### E044 — Criar os tokens de movimento

* Onda: 2 Fundação
* Tipo: Padronização
* Problema: São 28 durações diferentes no framer-motion e 7 em classes, com 7 curvas.
* Usuário percebe: As transições passam a ter o mesmo ritmo, sem lentidão em umas e pulo em outras.
* Evidência: `src/pages/Index.tsx:269`, `src/components/lux/PageTransition.tsx:12`, `src/components/lux/EmptyState.tsx:29` (60 durações soltas em 35 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: Criar `src/lib/movimento.ts` com `rapida` 0,15 s, `padrao` 0,2 s, `ampla` 0,25 s e a curva `[0.16, 1, 0.3, 1]`; espelhar em `transitionDuration` do Tailwind.
* Arquivos: `src/lib/movimento.ts`, `tailwind.config.ts`
* Aceite: O arquivo existe, exporta as 3 durações e a curva, e `npx tsc --noEmit -p tsconfig.app.json` passa.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E045 — Respeitar a opção de reduzir movimento nas animações em JavaScript

* Onda: 2 Fundação
* Tipo: Correção
* Problema: O CSS respeita `prefers-reduced-motion`, mas o framer-motion não: 0 usos de `MotionConfig` ou `useReducedMotion`.
* Usuário percebe: Quem pede menos movimento no aparelho deixa de ver telas deslizando e desfocando.
* Evidência: `src/App.tsx:386`, `src/index.css:864` (0 usos de `MotionConfig`). NÃO VERIFICADO VISUALMENTE
* Mudança: Envolver a aplicação com `<MotionConfig reducedMotion="user">` em `src/App.tsx`.
* Arquivos: `src/App.tsx`
* Aceite: `grep -rn "MotionConfig" src/App.tsx` devolve ao menos 1; com a opção ligada, trocar de tela não desloca o conteúdo.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E046 — Criar cores de texto legíveis para sucesso, alerta, erro e primária

* Onda: 2 Fundação
* Tipo: Correção
* Problema: No tema claro, texto de alerta sobre o próprio fundo tingido tem contraste de 2,61 a 3,23, e o primário dourado sobre card tem 3,48. O mínimo é 4,5.
* Usuário percebe: No tema claro, avisos e links dourados passam a ser lidos sem esforço.
* Evidência: `src/index.css:49`, `tailwind.config.ts:59`, `tailwind.config.ts:27` (177 de 468 combinações calculadas ficam abaixo do mínimo)
* Mudança: Criar `--primary-text`, `--destructive-text`, `--success-text` e `--warning-text` nos 12 temas com a luminosidade de PADRAO-ALVO B2 e expor `text-primary-text` e as demais no Tailwind.
* Arquivos: `src/index.css`, `tailwind.config.ts`
* Aceite: Script de contraste: os 4 tokens dão pelo menos 4,5:1 sobre `card`, `background` e fundo tingido a 15% nos 12 temas.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E047 — Escurecer a borda dos campos até ela ser vista

* Onda: 2 Fundação
* Tipo: Correção
* Problema: A borda de campo tem contraste de 1,38 a 1,73 com o fundo nos 12 temas. O mínimo para controle é 3.
* Usuário percebe: Dá para ver onde começa e termina cada campo de preenchimento.
* Evidência: `src/index.css:30`, `src/components/ui/input.tsx:11`, `src/components/ui/select.tsx:20` (12 temas, todos abaixo de 3:1)
* Mudança: Ajustar só a luminosidade de `--input` em cada tema, conforme PADRAO-ALVO B2. `--border` de card e divisória não muda.
* Arquivos: `src/index.css`
* Aceite: Script de contraste: `--input` sobre `background` e `card` dá pelo menos 3:1 nos 12 temas.
* Impacto: A · Esforço: P · Risco: M
* Depende de: —
* Status: [ ]

### E048 — Trocar o texto branco por escuro nos botões cheios que reprovam

* Onda: 2 Fundação
* Tipo: Correção
* Problema: Botão vermelho no tema escuro tem contraste de 3,96 (2,49 na pele vermelha) e o botão dourado no tema claro, 3,48.
* Usuário percebe: Excluir, Remover e Salvar passam a ser lidos de primeira.
* Evidência: `src/index.css:28`, `src/index.css:20` (10 combinações de tema e botão)
* Mudança: Aplicar `222 30% 3%` em `--destructive-foreground`, `--primary-foreground` e `--success-foreground` só nos temas listados em PADRAO-ALVO B2.
* Arquivos: `src/index.css`
* Aceite: Script de contraste: os três pares dão pelo menos 4,5:1 nos 12 temas.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E049 — Criar seis cores de categoria para gráficos e etiquetas

* Onda: 2 Fundação
* Tipo: Padronização
* Problema: Gráficos e etiquetas usam 22 cores em hexadecimal e 59 em `hsl()` escritas no código, que não acompanham a pele escolhida.
* Usuário percebe: Gráficos combinam com o tema e continuam legíveis no claro e no escuro.
* Evidência: `src/hooks/useThemeColors.ts:53`, `src/components/lux/analytics/ConversionTab.tsx:101`, `src/components/lux/analytics/DataEnrichmentTab.tsx:33` (81 cores escritas à mão em 17 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: Criar `--categoria-1` a `--categoria-6` nos 12 temas, expor no Tailwind e devolver em `useThemeColors`.
* Arquivos: `src/index.css`, `tailwind.config.ts`, `src/hooks/useThemeColors.ts`
* Aceite: `useThemeColors` lê as 6 variáveis com `getComputedStyle` e não tem cor literal.
* Impacto: M · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E050 — Fixar uma largura máxima única para o conteúdo

* Onda: 2 Fundação
* Tipo: Padronização
* Problema: São 31 larguras máximas diferentes em 142 usos, e o miolo não tem teto: cada tela decide a sua.
* Usuário percebe: Em monitor grande, todas as telas começam e terminam no mesmo alinhamento.
* Evidência: `src/pages/Index.tsx:201`, `tailwind.config.ts:13` (142 usos de `max-w-*` em 107 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: Criar `maxWidth.conteudo = 1600px` e envolver o miolo de `main` com `mx-auto w-full max-w-conteudo`.
* Arquivos: `tailwind.config.ts`, `src/pages/Index.tsx`
* Aceite: Em 1920 px, a borda esquerda e a direita do conteúdo são iguais em `dashboard`, `companies`, `deals` e `settings`.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]


## Onda 3: Fontes e proporções globais

### E051 — Trocar negrito 700 e 900 por 600

* Onda: 3 Fontes e proporções globais
* Tipo: Padronização
* Problema: `font-bold` e `font-black` aparecem em 139 pontos de 73 arquivos, ao lado de 214 usos de 600 para o mesmo papel.
* Usuário percebe: Títulos e números passam a ter o mesmo peso em todas as telas.
* Evidência: `src/components/lux/monitoring/JobDetailsSheet.tsx:326`, `src/components/lux/campaigns/CampaignTrackingDrawer.tsx:293`, `src/components/lux/analytics/ConversionTab.tsx:44` (139 usos em 73 arquivos)
* Mudança: `font-bold` e `font-black` → `font-semibold`.
* Arquivos: padrão `font-(bold|black)` em src/
* Aceite: `grep -rnE "font-(bold|black)" src --include=*.tsx --include=*.ts | grep -v __tests__ | wc -l` devolve 0.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E052 — Carregar só os pesos de fonte usados

* Onda: 3 Fontes e proporções globais
* Tipo: Ajuste
* Problema: São 8 pesos carregados; o 300 tem 0 usos e o 700 aparece em 139 pontos que cabem no 600.
* Usuário percebe: A primeira abertura baixa menos arquivos e o texto aparece antes.
* Evidência: `src/index.css:1` (8 pesos carregados, 4 necessários). NÃO VERIFICADO VISUALMENTE
* Mudança: Trocar por `Space+Grotesk:wght@400;500;600` e `JetBrains+Mono:wght@400`.
* Arquivos: `src/index.css`
* Aceite: A folha pedida ao Google Fonts lista 4 pesos; `document.fonts` não carrega 300 nem 700.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E051
* Status: [ ]

### E053 — Carregar a fonte pelo HTML em vez de importar dentro do CSS

* Onda: 3 Fontes e proporções globais
* Tipo: Ajuste
* Problema: A fonte entra por `@import` no CSS: o navegador só a descobre depois de baixar o CSS inteiro, e não há `preconnect`.
* Usuário percebe: Menos troca visível de letra ao abrir o sistema.
* Evidência: `src/index.css:1`, `index.html:5` (1 `@import`, 0 `preconnect`). NÃO VERIFICADO VISUALMENTE
* Mudança: Mover para `<link rel="preconnect">` e `<link rel="stylesheet">` em `index.html`; completar a reserva com `ui-sans-serif, system-ui`.
* Arquivos: `index.html`, `src/index.css`, `tailwind.config.ts`
* Aceite: `grep -c "@import url" src/index.css` devolve 0 e `grep -c preconnect index.html` devolve pelo menos 1.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E052
* Status: [ ]

### E054 — Subir para 12 px todo texto menor que isso

* Onda: 3 Fontes e proporções globais
* Tipo: Ajuste
* Problema: 906 textos têm de 8 a 11 px: 31% de todo o texto do sistema, em 177 arquivos.
* Usuário percebe: Datas, selos e legendas passam a ser lidos sem aproximar o rosto da tela.
* Evidência: `src/components/lux/campaigns/CampaignTrackingDrawer.tsx:271`, `src/components/lux/monitoring/JobDetailsSheet.tsx:275`, `src/components/automation/WorkflowEditor.tsx:128`, `src/components/lux/layout/Sidebar.tsx:118` (906 usos: 10 px 559, 11 px 269, 9 px 74, 8 px 4)
* Mudança: `text-[8px]`, `text-[9px]`, `text-[10px]` e `text-[11px]` → `texto-apoio`. Onde a linha quebrar, reduzir espaço interno; nunca a letra.
* Arquivos: padrão `text-\[(8|9|10|11)px\]` em src/
* Aceite: `grep -rnE "text-\[(8|9|10|11)px\]" src --include=*.tsx --include=*.ts | grep -v __tests__ | wc -l` devolve 0, sem rolagem lateral nova em 1366 px.
* Impacto: A · Esforço: G · Risco: M
* Depende de: E040
* Status: [ ]

### E055 — Tirar a fonte de código dos números e nomes

* Onda: 3 Fontes e proporções globais
* Tipo: Ajuste
* Problema: `font-mono` aparece em 394 pontos de 132 arquivos, quase sempre em número, contagem e valor. `tabular-nums` aparece em 36.
* Usuário percebe: Valores e contagens ficam mais fáceis de ler e continuam alinhados.
* Evidência: `src/components/lux/StatsGrid.tsx:214`, `src/components/lux/analytics/ConversionTab.tsx:44`, `src/components/lux/CompanyTable.tsx:82` (394 usos em 132 arquivos)
* Mudança: Em número, moeda, porcentagem e contagem: `font-mono` → `tabular-nums`. Manter `font-mono` só em chave, identificador, código e log.
* Arquivos: padrão `font-mono` em src/
* Aceite: Em `StatsGrid`, `DealCard`, `CompanyTable` e `analytics/*`, `grep font-mono` devolve 0; o que restar está em chave, id, código ou log.
* Impacto: M · Esforço: G · Risco: B
* Depende de: —
* Status: [ ]

### E056 — Tirar a caixa alta espaçada de cabeçalhos e rótulos

* Onda: 3 Fontes e proporções globais
* Tipo: Ajuste
* Problema: `uppercase` aparece 146 vezes em 59 arquivos, com 8 espaçamentos de letra diferentes. Alonga o texto e quebra rótulos em duas linhas ("TAXA DE CONVERSÃO" em 1366 px).
* Usuário percebe: Cabeçalhos de tabela e nomes de indicador cabem em uma linha e são lidos mais rápido.
* Evidência: `src/components/lux/CompaniesView.tsx:656`, `src/components/lux/monitoring/JobDetailsSheet.tsx:315`, `src/components/lux/StakeholderFinderView.tsx:394` (146 `uppercase` e 123 `tracking-wide*`)
* Mudança: `uppercase tracking-*` → `texto-rotulo` em caixa normal. Exceção: título de grupo do menu lateral.
* Arquivos: padrão `uppercase` em src/
* Aceite: `grep -rnw uppercase src --include=*.tsx | grep -v __tests__` só aponta `layout/Sidebar.tsx`.
* Impacto: M · Esforço: M · Risco: B
* Depende de: E040
* Status: [ ]

### E057 — Dar tamanho legível aos ícones ao lado de texto

* Onda: 3 Fontes e proporções globais
* Tipo: Ajuste
* Problema: 43% dos ícones estão no padrão. 547 têm de 8 a 12 px, menores que a letra ao lado.
* Usuário percebe: Ícones de status, telefone e local passam a ser reconhecidos sem esforço.
* Evidência: `src/components/lux/CampaignsView.tsx:40`, `src/components/lux/integrations/EmailAccountsPanel.tsx:147`, `src/components/lux/CompanyDetailModal.tsx:246` (547 ícones de 8 a 12 px em 144 arquivos)
* Mudança: Ao lado de texto de 14 px: `h-4 w-4`. Dentro de selo com texto de 12 px: `h-3.5 w-3.5`.
* Arquivos: padrão `h-(2|2\.5|3) w-(2|2\.5|3)` em ícones
* Aceite: Nenhum componente de `lucide-react` com `h-2`, `h-2.5` ou `h-3` em src/.
* Impacto: M · Esforço: G · Risco: B
* Depende de: —
* Status: [ ]

### E058 — Trocar os cantos muito arredondados pelo raio de card

* Onda: 3 Fontes e proporções globais
* Tipo: Padronização
* Problema: `rounded-2xl` e `rounded-3xl` (16 e 24 px) aparecem 43 vezes e `rounded-xl` 53, ao lado de 376 cards com `rounded-lg`.
* Usuário percebe: Gavetas, avisos e cards ficam com o mesmo canto.
* Evidência: `src/components/lux/monitoring/JobDetailsSheet.tsx:325`, `src/components/lux/ErrorBoundary.tsx:55`, `src/components/lux/EmptyState.tsx:60` (96 usos em cerca de 40 arquivos)
* Mudança: `rounded-xl`, `rounded-2xl` e `rounded-3xl` → `rounded-lg`.
* Arquivos: padrão `rounded-(xl|2xl|3xl)` em src/
* Aceite: `grep -rnE "rounded-(xl|2xl|3xl)" src --include=*.tsx | grep -v __tests__ | wc -l` devolve 0.
* Impacto: B · Esforço: P · Risco: B
* Depende de: E041
* Status: [ ]

### E059 — Trocar as sombras escritas à mão pelas três nomeadas

* Onda: 3 Fontes e proporções globais
* Tipo: Padronização
* Problema: 30 sombras com valor próprio em 18 arquivos e 13 usos de `shadow-xl` e `shadow-2xl`.
* Usuário percebe: Some o brilho dourado disputando atenção em campos, selos e estados vazios.
* Evidência: `src/components/lux/auth/LoginCard.tsx:137`, `src/components/lux/EmptyState.tsx:73`, `src/components/lux/AutomationsList.tsx:19` (43 usos)
* Mudança: `shadow-[…]` → `shadow-sm`, `shadow-md` ou `shadow-lg` conforme A7; brilho só em item ativo do menu e botão primário (`glow-primary`).
* Arquivos: padrão `shadow-(\[|xl|2xl)` em src/
* Aceite: `grep -rnE "shadow-(\[|xl|2xl)" src --include=*.tsx --include=*.ts | grep -v __tests__ | wc -l` devolve 0.
* Impacto: M · Esforço: M · Risco: B
* Depende de: E042
* Status: [ ]

### E060 — Animar só cor e posição, nunca tudo

* Onda: 3 Fontes e proporções globais
* Tipo: Ajuste
* Problema: `transition-all` aparece 59 vezes em 39 arquivos, inclusive em aba, barra de progresso, card e botão base: largura e altura também animam.
* Usuário percebe: Abas e botões respondem na hora, sem tremer ao mudar de tamanho.
* Evidência: `src/components/ui/button-variants.ts:4`, `src/components/ui/tabs.tsx:30`, `src/components/ui/card.tsx:6`, `src/components/lux/layout/Header.tsx:89` (59 usos em 39 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: `transition-all` → `transition-colors`; em barra de progresso e elemento que se move, `transition-transform`.
* Arquivos: padrão `transition-all` em src/
* Aceite: `grep -rn "transition-all" src --include=*.tsx --include=*.ts | grep -v __tests__ | wc -l` devolve 0.
* Impacto: B · Esforço: P · Risco: B
* Depende de: E044
* Status: [ ]

### E061 — Usar as três durações no framer-motion

* Onda: 3 Fontes e proporções globais
* Tipo: Padronização
* Problema: 60 durações escritas à mão em 35 arquivos, de 0,15 s a mais de 2 s. A troca de tela leva 0,36 s, com desfoque e escala.
* Usuário percebe: Trocar de tela fica mais rápido, sem o borrão no meio.
* Evidência: `src/pages/Index.tsx:269`, `src/components/lux/PageTransition.tsx:12`, `src/components/lux/QuickActions.tsx:66` (60 usos em 35 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: Usar `movimento.rapida`, `movimento.padrao` e `movimento.ampla`; na troca de tela, só opacidade e deslocamento de 8 px, sem `filter: blur` nem `scale`.
* Arquivos: padrão `duration: 0?\.` em src/
* Aceite: `grep -rnE "duration: 0?\.[0-9]" src --include=*.tsx | grep -v __tests__ | wc -l` devolve 0; `slideVariants` não tem `blur`.
* Impacto: M · Esforço: M · Risco: B
* Depende de: E044
* Status: [ ]

### E062 — Trocar a paleta crua por cor com significado

* Onda: 3 Fontes e proporções globais
* Tipo: Padronização
* Problema: 492 cores cruas do Tailwind em 64 arquivos, em 103 variações. 92% dos usos já são semânticos; o resto não acompanha as 6 peles nem o tema claro.
* Usuário percebe: Verde, amarelo e vermelho passam a querer dizer a mesma coisa em toda tela, no claro e no escuro.
* Evidência: `src/components/lux/LushaIntelligenceView.tsx:1202`, `src/components/lux/monitoring/VaultCookiesPanel.tsx:98`, `src/components/lux/workflows/WorkflowCard.tsx:49` (492 usos em 64 arquivos)
* Mudança: Aplicar a tabela de PADRAO-ALVO B3: `emerald` e `green` → `success`, `amber` → `warning`, `red` → `destructive`, `blue` → `info`; em texto, a versão `-text`.
* Arquivos: padrão de paleta crua em src/
* Aceite: `grep -rnE "(bg|text|border|ring|from|to|via)-(red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc)-[0-9]" src --include=*.tsx --include=*.ts | grep -v __tests__ | wc -l` devolve 0.
* Impacto: A · Esforço: G · Risco: M
* Depende de: E046, E049
* Status: [ ]

### E063 — Tirar a transparência do texto suave

* Onda: 3 Fontes e proporções globais
* Tipo: Correção
* Problema: `text-muted-foreground` com 30% a 90% de opacidade aparece 60 vezes em 42 arquivos. A 60%, o contraste fica entre 2,48 e 3,41; a 30%, em 1,52.
* Usuário percebe: Horários, dicas e contadores deixam de sumir no fundo.
* Evidência: `src/components/lux/NotificationsPanel.tsx:268`, `src/components/lux/CompanyReviewsList.tsx:46`, `src/components/lux/AppBreadcrumbs.tsx:147` (60 usos em 42 arquivos)
* Mudança: `text-muted-foreground/NN` → `text-muted-foreground`; ícone só decorativo recebe `aria-hidden`. Na clara / verde, `--muted-foreground` passa de L 38 para 37,5.
* Arquivos: padrão `text-muted-foreground/` em src/, `src/index.css`
* Aceite: `grep -rnE "text-muted-foreground/[0-9]" src --include=*.tsx | grep -v __tests__ | wc -l` devolve 0.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]


## Onda 4: Componentes base

### E064 — Acrescentar os tamanhos compactos ao botão base

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: O botão base tem 40, 36 e 44 px. Como falta o de 32 px, as telas forçam a altura à mão: 28 px (`h-7`) aparece 136 vezes no sistema.
* Usuário percebe: Botões da mesma barra ficam da mesma altura e fáceis de acertar.
* Evidência: `src/components/ui/button-variants.ts:17`, `src/components/lux/companies/CompanyTableRow.tsx:147`, `src/components/lux/integrations/OAuthSandboxPanel.tsx:290` (30 botões com altura forçada na própria linha; 58% das alturas dentro da escala)
* Mudança: Criar `xs: "h-8 px-3 texto-rotulo"`, `"icon-xs": "h-8 w-8"` e `"icon-sm": "h-9 w-9"`; trocar `h-6`, `h-7`, `h-8` e `text-xs` em `<Button>` pela variante.
* Arquivos: `src/components/ui/button-variants.ts`, padrão `<Button … className="…h-(6|7|8)`
* Aceite: `grep -rnP "<Button[^>]*className=\"[^\"]*\bh-(6|7|8)\b" src --include=*.tsx | wc -l` devolve 0.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E065 — Dar ao selo um tamanho único que não quebra linha

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: 134 dos 361 selos reduzem a letra para 9 a 11 px e nenhum impede a quebra: "Só eu" e "Meu time" ocupam duas linhas dentro da pílula em 1366 px.
* Usuário percebe: Etiquetas ficam em uma linha, legíveis e do mesmo tamanho.
* Evidência: `src/components/ui/badge-variants.ts:4`, `src/components/lux/SeloVisibilidade.tsx:30`, `src/components/lux/integrations/EmailAccountsPanel.tsx:294` (134 de 361 selos com letra própria)
* Mudança: Base: `h-6 px-2 gap-1 texto-rotulo whitespace-nowrap shrink-0`; acrescentar as variantes `success`, `warning` e `info`; remover `text-[..px]` de `<Badge>`.
* Arquivos: `src/components/ui/badge-variants.ts`, padrão `<Badge … text-\[`
* Aceite: `grep -rnP "<Badge[^>]*text-\[" src --include=*.tsx | wc -l` devolve 0; em `/?view=companies` a 1366 px, os selos medem 24 px de altura.
* Impacto: A · Esforço: M · Risco: B
* Depende de: E040
* Status: [ ]

### E066 — Reduzir o título padrão do card de 24 para 16 px

* Onda: 4 Componentes base
* Tipo: Ajuste
* Problema: `CardTitle` nasce com 24 px, igual ao título da página: 84 dos 111 usos corrigem o tamanho à mão e 27 ficam com 24 px.
* Usuário percebe: O título da tela volta a ser o maior texto, e os cards ficam compactos.
* Evidência: `src/components/ui/card.tsx:19`, `src/pages/CnpjSettingsPage.tsx:67`, `src/components/lux/monitoring/MonitoringView.tsx:140` (84 de 111 usos com tamanho próprio)
* Mudança: `CardTitle`: `text-2xl font-semibold leading-none tracking-tight` → `titulo-card`; remover os tamanhos repetidos nos 84 usos.
* Arquivos: `src/components/ui/card.tsx`, padrão `<CardTitle className="…text-`
* Aceite: `grep -rnP "<CardTitle[^>]*text-(xs|sm|base|lg|xl|2xl)" src --include=*.tsx | wc -l` devolve 0.
* Impacto: A · Esforço: M · Risco: B
* Depende de: E040
* Status: [ ]

### E067 — Trazer os espaços soltos para a escala

* Onda: 4 Componentes base
* Tipo: Ajuste
* Problema: 741 espaços estão fora da escala: 529 de 6 px, 82 de 10 px e 130 de 20, 28, 36 e 40 px. A escala cobre 82% dos usos.
* Usuário percebe: Blocos e botões vizinhos ficam alinhados e com o mesmo respiro.
* Evidência: `src/components/lux/CompaniesView.tsx:574`, `src/components/lux/EmptyState.tsx:52`, `src/components/lux/CompaniesView.tsx:558` (741 usos). NÃO VERIFICADO VISUALMENTE
* Mudança: `1.5` → `2` entre elementos e `1` dentro de selo; `2.5` → `2` ou `3`; `5` → `4` em card e `6` entre seções; `7` → `6`; `9` → `8`; `10` → `12`.
* Arquivos: padrão `(p|m|gap|space)-?(1\.5|2\.5|5|7|9|10)` em src/
* Aceite: A contagem desses valores em src/ (sem testes) cai de 741 para no máximo 40, todos em altura interna de selo.
* Impacto: M · Esforço: G · Risco: M
* Depende de: E064, E065, E066
* Status: [ ]

### E068 — Padronizar o respiro interno do card em 16 px

* Onda: 4 Componentes base
* Tipo: Ajuste
* Problema: `CardHeader` e `CardContent` nascem com 24 px; 46 de 114 cabeçalhos e 22 de 131 conteúdos trocam o valor à mão.
* Usuário percebe: Cabe mais informação em cada tela sem parecer apertado.
* Evidência: `src/components/ui/card.tsx:12`, `src/components/ui/card.tsx:32` (68 de 245 usos com respiro próprio). NÃO VERIFICADO VISUALMENTE
* Mudança: Base: `p-6` → `p-4`, com a propriedade `respiro="amplo"` (24 px) para formulário; remover os `p-*` repetidos.
* Arquivos: `src/components/ui/card.tsx`, padrão `<Card(Header|Content) className="…p-`
* Aceite: `grep -rnP "<Card(Header|Content) className=\"[^\"]*\bp[xytb]?-[0-9]" src --include=*.tsx | wc -l` cai de 68 para no máximo 10.
* Impacto: M · Esforço: M · Risco: M
* Depende de: E066
* Status: [ ]

### E069 — Unir a classe glass e o componente Card em um só acabamento

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: Há dois cards no sistema: `glass` (245 usos) e `Card` (147). No tema claro, `glass` soma borda e contorno de sombra; `Card` tem outra sombra.
* Usuário percebe: Todos os blocos da tela passam a ter a mesma borda e a mesma sombra.
* Evidência: `src/index.css:518`, `src/index.css:545`, `src/components/ui/card.tsx:6` (245 usos de `glass` e 147 de `Card`). NÃO VERIFICADO VISUALMENTE
* Mudança: Igualar `.glass` a `rounded-lg border border-border bg-card shadow-sm` nos dois temas e apagar `.light .glass` e `.glass:hover`.
* Arquivos: `src/index.css`
* Aceite: No tema claro, `border` e `box-shadow` computados de um `.glass` e de um `Card` são idênticos.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E042
* Status: [ ]

### E070 — Evitar que o iPhone dê zoom ao tocar em lista e texto longo

* Onda: 4 Componentes base
* Tipo: Correção
* Problema: `Input` usa 16 px no celular, mas `Select` e `Textarea` usam 14 px, e abaixo de 16 px o iPhone amplia a tela ao tocar.
* Usuário percebe: No celular, a tela não pula ao escolher uma opção ou escrever um texto.
* Evidência: `src/components/ui/select.tsx:20`, `src/components/ui/textarea.tsx:11`, `src/components/ui/input.tsx:11` (90 `Select` e todos os `Textarea`). NÃO VERIFICADO VISUALMENTE
* Mudança: Em `SelectTrigger` e `Textarea`: `text-sm` → `text-base md:text-sm`; aplicar o mesmo nos 23 `<input>`, `<select>` e `<textarea>` feitos à mão.
* Arquivos: `src/components/ui/select.tsx`, `src/components/ui/textarea.tsx`, padrão `<(input|select|textarea)` em src/components/lux e src/pages
* Aceite: Em 375 px, `getComputedStyle` de todo campo devolve `font-size` de pelo menos 16 px.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E071 — Definir o rótulo de campo em 12 px no componente

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: 157 dos 267 rótulos trocam o tamanho à mão, para 12, 11 ou 10 px.
* Usuário percebe: Formulários ficam com rótulos iguais, do mesmo jeito em toda tela.
* Evidência: `src/components/ui/label.tsx:7`, `src/components/lux/campaigns/CampaignFormFields.tsx:110`, `src/components/lux/company-detail/FirmographicsPanel.tsx:301` (157 de 267 usos em 44 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: `labelVariants`: `text-sm font-medium leading-none` → `texto-rotulo`; remover os tamanhos repetidos.
* Arquivos: `src/components/ui/label.tsx`, padrão `<Label … text-(xs|\[)`
* Aceite: `grep -rnP "<Label[^>]*className=\"[^\"]*text-(xs|\[)" src --include=*.tsx | wc -l` devolve 0.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E072 — Limitar a altura do modal e dar três larguras fixas

* Onda: 4 Componentes base
* Tipo: Correção
* Problema: `DialogContent` não tem altura máxima nem rolagem: só 5 dos 47 modais definem a sua. E 29 definem largura própria.
* Usuário percebe: Em notebook e celular, os botões do modal ficam sempre à vista.
* Evidência: `src/components/ui/dialog.tsx:39`, `src/components/ui/alert-dialog.tsx:37`, `src/components/lux/deals/StagesManagerDialog.tsx:19` (42 de 47 modais sem altura máxima; 29 larguras próprias). NÃO VERIFICADO VISUALMENTE
* Mudança: Criar `tamanho` com `sm` 448 px, `md` 640 px e `lg` 896 px; base com `max-h-[85dvh] overflow-y-auto w-[calc(100%-2rem)]` e rodapé fixo.
* Arquivos: `src/components/ui/dialog.tsx`, `src/components/ui/alert-dialog.tsx`, padrão `<DialogContent … max-w-`
* Aceite: Em 1366×768 e 375×812, nenhum modal passa da altura da tela; `grep -rnP "<DialogContent[^>]*max-w-" src --include=*.tsx | wc -l` devolve 0.
* Impacto: A · Esforço: M · Risco: M
* Depende de: —
* Status: [ ]

### E073 — Abrir a gaveta em tela cheia no celular

* Onda: 4 Componentes base
* Tipo: Ajuste
* Problema: `SheetContent` ocupa 75% da largura: 281 px em um celular de 375 px. 12 gavetas definem largura própria.
* Usuário percebe: No celular, os detalhes de negócio e de campanha usam a tela toda.
* Evidência: `src/components/ui/sheet.tsx:41`, `src/components/lux/deals/DealDetailDrawer.tsx:97`, `src/components/lux/workflows/RunHistoryDrawer.tsx:109` (12 de 12 gavetas com largura própria). NÃO VERIFICADO VISUALMENTE
* Mudança: `w-3/4 sm:max-w-sm` → `w-full` no celular, com `tamanho` `md` 480 px e `lg` 640 px a partir de `sm`.
* Arquivos: `src/components/ui/sheet.tsx`, padrão `<SheetContent … max-w-`
* Aceite: Em 375 px, a gaveta do negócio mede 375 px; `grep -rnP "<SheetContent[^>]*max-w-" src --include=*.tsx | wc -l` devolve 0.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E074 — Compactar a tabela base e fixar o cabeçalho

* Onda: 4 Componentes base
* Tipo: Ajuste
* Problema: Cabeçalho de 48 px e células com 16 px de respiro fazem cada linha passar de 52 px, e o cabeçalho some ao rolar.
* Usuário percebe: Aparecem mais registros por tela e a coluna continua identificada ao rolar.
* Evidência: `src/components/ui/table.tsx:49`, `src/components/ui/table.tsx:60`, `src/components/ui/table.tsx:7` (18 usos em 15 arquivos)
* Mudança: `TableHead`: `h-12 px-4` → `h-10 px-3 texto-rotulo sticky top-0 z-fixo bg-card`; `TableCell`: `p-4` → `px-3 py-2`; coluna numérica com a propriedade `numerica` (`text-right tabular-nums`).
* Arquivos: `src/components/ui/table.tsx`
* Aceite: Linha com uma linha de texto mede 40 px; o cabeçalho segue visível ao rolar uma tabela de 30 linhas.
* Impacto: A · Esforço: P · Risco: M
* Depende de: E043, E040
* Status: [ ]

### E075 — Migrar as tabelas feitas à mão para a tabela base

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: 17 arquivos de tela montam `<table>` à mão, cada um com altura, borda e cabeçalho próprios, contra 15 que usam a tabela base.
* Usuário percebe: Todas as listas passam a se comportar igual.
* Evidência: `src/components/lux/CompaniesView.tsx:650`, `src/components/lux/CompanyTable.tsx:116`, `src/components/lux/permissions/PermissionsMatrix.tsx:102`, `src/pages/AdminCompanies.tsx:152` (20 `<table>` em 17 arquivos de tela)
* Mudança: `<table>`, `<thead>`, `<tr>`, `<th>` e `<td>` → `Table`, `TableHeader`, `TableRow`, `TableHead` e `TableCell`.
* Arquivos: padrão `<table` em src/components/lux e src/pages
* Aceite: `grep -rn "<table" src/components/lux src/pages --include=*.tsx | grep -v __tests__ | wc -l` devolve 0.
* Impacto: M · Esforço: G · Risco: M
* Depende de: E074
* Status: [ ]

### E076 — Encolher o estado vazio e parar as animações dele

* Onda: 4 Componentes base
* Tipo: Ajuste
* Problema: O bloco de lista vazia tem 160 px só de respiro, ícone de 80 px e 4 animações que nunca param. Ele é o maior elemento da tela.
* Usuário percebe: Quando não há dados, a pessoa vê o que fazer sem rolar nem se distrair.
* Evidência: `src/components/lux/EmptyState.tsx:52`, `src/components/lux/EmptyState.tsx:73`, `src/components/lux/EmptyState.tsx:59` (35 usos em 27 arquivos)
* Mudança: `py-20` → `py-8`, ícone de 40 px em caixa de 80 → ícone de 24 px em caixa de 48, sem partículas nem anéis; título em `titulo-card`.
* Arquivos: `src/components/lux/EmptyState.tsx`
* Aceite: Altura de até 240 px com ação; `grep -c "repeat: Infinity" src/components/lux/EmptyState.tsx` devolve 0.
* Impacto: A · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E077 — Fazer o erro de carregamento ocupar o lugar do dado e dizer o que fazer

* Onda: 4 Componentes base
* Tipo: Ajuste
* Problema: `DataError` mostra o título "Erro ao carregar" e a mensagem técnica do servidor, em 12 px. Quando a tela toda falha, 2% da área é usada e até o título da página some.
* Usuário percebe: Se algo falhar, a pessoa entende o que houve e tenta de novo ali mesmo.
* Evidência: `src/components/lux/DataError.tsx:23`, `src/components/lux/DataError.tsx:25`, `src/components/lux/CompaniesView.tsx:555` (45 usos em 38 arquivos)
* Mudança: Título "Não deu para carregar {o quê}", texto em `texto-corpo` com o próximo passo e o detalhe técnico atrás de "Ver detalhe"; a tela mantém cabeçalho e filtros.
* Arquivos: `src/components/lux/DataError.tsx`
* Aceite: Com o servidor em erro, `/?view=companies` mostra o título "Empresas", a mensagem e o botão "Tentar de novo".
* Impacto: A · Esforço: M · Risco: B
* Depende de: E040
* Status: [ ]

### E078 — Usar um esqueleto de carregamento só, com uma animação

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: Existem dois esqueletos (`skeleton-gold` e `skeleton-shimmer`), e o dourado roda 3 animações ao mesmo tempo em cada bloco.
* Usuário percebe: O carregamento fica discreto e igual em todas as telas.
* Evidência: `src/index.css:795`, `src/index.css:643`, `src/components/lux/skeletons/SkeletonPrimitives.tsx:4`, `src/components/lux/StatsGrid.tsx:264` (176 usos de `Skeleton` e 14 de `skeleton-shimmer`)
* Mudança: Manter `Skeleton` com fundo `bg-muted` e um brilho de 1,5 s; apagar `skeleton-shimmer`, `gold-glow-pulse` e `gold-scan`.
* Arquivos: `src/index.css`, `src/components/ui/skeleton.tsx`, `src/components/lux/skeletons/SkeletonPrimitives.tsx`, `src/components/lux/StatsGrid.tsx`
* Aceite: `grep -rn "skeleton-shimmer\|gold-scan\|gold-glow-pulse" src | wc -l` devolve 0.
* Impacto: B · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E079 — Mostrar o erro embaixo do campo em todos os formulários

* Onda: 4 Componentes base
* Tipo: Correção
* Problema: `FieldError` tem 11 px e só é usado em 2 telas; nas demais, o erro de preenchimento aparece só no aviso que some. Também falta `role="alert"`.
* Usuário percebe: Quem preenche errado vê na hora qual campo corrigir.
* Evidência: `src/components/lux/FieldError.tsx:9`, `src/components/lux/AddCompanyDialog.tsx:193`, `src/components/lux/campaigns/CampaignFormFields.tsx:110` (24 usos em 2 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: `texto-apoio text-destructive-text mt-1` com ícone de 14 px, `role="alert"` e `aria-describedby` no campo; aplicar nos formulários de negócio, campanha, IPC, contato e fonte.
* Arquivos: `src/components/lux/FieldError.tsx`, formulários em deals/, campaigns/, stakeholders/, ICPConfigView.tsx
* Aceite: Enviar cada formulário vazio mostra a mensagem abaixo do campo, e o foco vai para o primeiro erro.
* Impacto: A · Esforço: M · Risco: B
* Depende de: E046, E040
* Status: [ ]

### E080 — Usar um sistema de avisos só

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: Dois sistemas de aviso convivem: `use-toast` em 70 arquivos e `sonner` em 58. Os dois ficam montados, no mesmo canto, com aparência e tempo diferentes.
* Usuário percebe: Os avisos aparecem sempre no mesmo lugar, com a mesma cara, sem cobrir uns aos outros.
* Evidência: `src/App.tsx:386`, `src/App.tsx:387`, `src/hooks/use-toast.ts:3` (70 e 58 arquivos)
* Mudança: Fazer `toast` de `@/hooks/use-toast` repassar para o `sonner` com a mesma assinatura e retirar `<Toaster />` de `src/App.tsx`.
* Arquivos: `src/hooks/use-toast.ts`, `src/App.tsx`, `src/components/ui/toaster.tsx`
* Aceite: `grep -c "<Toaster />" src/App.tsx` devolve 0; salvar em Configurações e excluir em Empresas mostram o mesmo aviso.
* Impacto: A · Esforço: M · Risco: M
* Depende de: E005, E043
* Status: [ ]

### E081 — Trocar botões feitos à mão pelo botão base

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: 103 `<button>` em 61 arquivos têm altura, foco e estado próprios; 46 deles não declaram `type`.
* Usuário percebe: Tudo que é clicável reage igual ao passar o mouse, ao tocar e ao usar o teclado.
* Evidência: `src/components/lux/StakeholderFinderView.tsx:380`, `src/components/lux/settings/ScimPanel.tsx:95`, `src/components/lux/CompanyFilters.tsx:21` (103 usos em 61 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: `<button>` → `<Button variant="ghost" size="xs">` ou `icon-xs`; onde a forma é própria (linha, aba), manter com `type="button"` e o anel de foco padrão.
* Arquivos: padrão `<button` em src/components/lux e src/pages
* Aceite: `grep -rnP "<button(?![^>]*type=)" src --include=*.tsx | grep -v __tests__ | wc -l` devolve 0, e o total cai de 103 para no máximo 40.
* Impacto: M · Esforço: G · Risco: B
* Depende de: E064
* Status: [ ]

### E082 — Criar um cabeçalho de página único

* Onda: 4 Componentes base
* Tipo: Padronização
* Problema: O título da tela é montado à mão em 43 arquivos, com 20, 24 e 30 px, ora `h1`, ora `h2`, com e sem ícone.
* Usuário percebe: Toda tela começa do mesmo jeito: título, resumo e ação principal no mesmo lugar.
* Evidência: `src/components/lux/CompaniesView.tsx:561`, `src/components/lux/monitoring/MonitoringView.tsx:125`, `src/components/lux/AnalyticsView.tsx:95` (47 títulos de página em 43 arquivos)
* Mudança: Criar `CabecalhoDaPagina` com título (`h1`, `titulo-pagina`), resumo (`texto-corpo` suave) e área de ações com `flex-wrap`; aplicar nas 24 telas e nas 4 rotas de administração.
* Arquivos: `src/components/lux/CabecalhoDaPagina.tsx`, títulos em src/components/lux/*View.tsx e src/pages
* Aceite: Cada tela tem exatamente um `h1`, com 24 px.
* Impacto: A · Esforço: M · Risco: B
* Depende de: E040, E050
* Status: [ ]


## Onda 5: Telas das tarefas frequentes

### E083 — Mostrar o e-mail inteiro no card de stakeholder quando há espaço

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: Em Stakeholders a 1920 px o e-mail é cortado em 120 px fixos, embora o card tenha 448 px e sobrem cerca de 200 px na linha.
* Usuário percebe: O e-mail do contato aparece inteiro, pronto para conferir ou copiar.
* Evidência: `src/components/lux/stakeholders/StakeholderCard.tsx:141`
* Mudança: Botão do e-mail com `min-w-0 flex-1` e texto de `truncate max-w-[120px]` para `truncate`; `title` com o e-mail completo e `aria-label` "Copiar e-mail"; LinkedIn com `shrink-0`.
* Arquivos: `src/components/lux/stakeholders/StakeholderCard.tsx`
* Aceite: contato1@empresa0.com.br aparece inteiro em 1920; quando cortar, a dica mostra tudo; o card não alarga com texto longo.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E084 — Abrir o detalhe do negócio sem selecionar o nome

* Onda: 5 Telas das tarefas frequentes
* Tipo: Correção
* Problema: Ao abrir o detalhe, o foco cai no campo do título com 100% do texto selecionado, e o campo salva sozinho ao sair.
* Usuário percebe: Abrir o negócio não coloca mais o nome em risco, e no celular o teclado não sobe sozinho.
* Evidência: `src/components/lux/deals/DealDetailDrawer.tsx:97`, `src/components/lux/deals/DealDetailDrawer.tsx:100`, `src/components/lux/deals/DealDetailDrawer.tsx:102` (1 painel (DealDetailDrawer.tsx))
* Mudança: SheetContent sem controle de foco → `onOpenAutoFocus` que leva o foco ao próprio painel; SheetTitle com o nome do negócio em texto acessível (`sr-only`) e o campo de título com `aria-label="Nome do negócio"`.
* Arquivos: `src/components/lux/deals/DealDetailDrawer.tsx`
* Aceite: Ao abrir o detalhe nenhum texto fica selecionado e digitar uma letra não altera o nome; o leitor de tela anuncia o nome do negócio como título do painel.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E085 — Abrir a conversa do Agente IA na última mensagem

* Onda: 5 Telas das tarefas frequentes
* Tipo: Correção
* Problema: A conversa abre no topo: com 30 mensagens em 1366x768 aparecem as 5 primeiras de 2655 px de histórico, porque a rolagem é aplicada no elemento errado.
* Usuário percebe: A conversa abre na última resposta, sem rolar.
* Evidência: `src/components/lux/AIAgentView.tsx:128`, `src/components/lux/AIAgentView.tsx:129`, `src/components/lux/AIAgentView.tsx:241`, `src/components/ui/scroll-area.tsx:10`, `src/components/ui/scroll-area.tsx:11` (1 tela; visto em cheio 375, 1366 e 1920)
* Mudança: `scrollRef` na raiz do ScrollArea (que não rola) → marcador no fim da lista com `scrollIntoView({ block: "end" })` ao carregar, ao enviar e ao receber; não puxar para baixo se a pessoa tiver rolado para cima.
* Arquivos: `src/components/lux/AIAgentView.tsx`
* Aceite: Com 30 e 200 mensagens a última está visível ao abrir, em 375, 1366 e 1920 px; ao enviar, a mensagem e "Analisando..." ficam visíveis.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E086 — Reduzir a linha da tabela de Empresas de 85 para 48 px

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: Em Empresas a 1366 px cada linha mede 85 px e só 5 das 20 linhas aparecem na primeira tela; em 1920 mede 66 px e aparecem 11.
* Usuário percebe: Cabem 8 ou mais empresas por tela, em vez de 5, com leitura em uma passada.
* Evidência: `src/components/lux/companies/CompanyTableRow.tsx:78`, `src/components/lux/companies/CompanyTableRow.tsx:84`, `src/components/lux/companies/CompanyTableRow.tsx:117`, `src/components/lux/SeloVisibilidade.tsx:30`
* Mudança: Células de `p-3` para `px-3 py-1`; bloco do nome com `min-w-0 max-w-[280px]`; nome em `texto-enfase truncate` com `title`; e-mail em `texto-apoio truncate` com `title`; localização `truncate max-w-[160px]` com `title`; selo de visibilidade com `whitespace-nowrap shrink-0`.
* Arquivos: `src/components/lux/companies/CompanyTableRow.tsx`, `src/components/lux/SeloVisibilidade.tsx`
* Aceite: altLinha até 48 px e pelo menos 8 linhas visíveis em 1366x768 com dados; nenhum selo em 2 linhas; textos cortados mostram o valor completo na dica.
* Impacto: A · Esforço: M · Risco: B
* Depende de: E040
* Status: [ ]

### E087 — Compactar cada sinal para caber mais que 3 por tela

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: Em Sinais de intenção a 1366 px cada sinal ocupa cerca de 117 px em 4 linhas, só uns 3 cabem na primeira tela e a página chega a 4.774 px; em 1920 sobram mais de 1.100 px vazios à direita da linha.
* Usuário percebe: Cabem mais sinais por tela e o novo é achado mais rápido.
* Evidência: `src/components/lux/IntentSignalsView.tsx:583`, `src/components/lux/IntentSignalsView.tsx:601`
* Mudança: Linha de `p-4` para `px-4 py-2`; título em `texto-enfase truncate` e selos na mesma linha; detalhe em `texto-apoio` de 1 linha com dica; data alinhada à direita em `texto-apoio text-muted-foreground` sem opacidade.
* Arquivos: `src/components/lux/IntentSignalsView.tsx`
* Aceite: Altura do sinal até 64 px e pelo menos 5 sinais visíveis em 1366x768 com dados.
* Impacto: A · Esforço: M · Risco: B
* Depende de: E040
* Status: [ ]

### E088 — Prender a altura do quadro do Pipeline à janela com rolagem por coluna

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: O quadro cresce com a página: 1272 px com 30 negócios e 7105 px com 200 em 1366x768, e o nome da etapa, o "Adicionar negócio" e a barra de rolagem lateral somem da vista.
* Usuário percebe: O nome da etapa fica sempre à vista e chegar às etapas da direita não exige descer a página.
* Evidência: `src/components/lux/DealsView.tsx:127`, `src/components/lux/DealsView.tsx:202`, `src/components/lux/deals/DealColumn.tsx:24`, `src/components/lux/deals/DealColumn.tsx:43` (1 quadro, 5 colunas; altura da página: 1272 (1366 px) e 7105 (1366 px))
* Mudança: Contêiner `h-full` sem limite → altura `calc(100dvh - topo - respiro da página)` com `min-h-0` no quadro e nas colunas, para o `overflow-y-auto` que já existe na coluna passar a valer; cabeçalho e "Adicionar negócio" ficam fixos na coluna. No celular manter altura mínima de 420 px.
* Arquivos: `src/components/lux/DealsView.tsx`, `src/components/lux/deals/DealColumn.tsx`
* Aceite: Com 200 negócios em 1366x768 a página não passa de 768 px; cabeçalho das etapas, "Adicionar negócio" e barra lateral visíveis o tempo todo; arrastar cartão entre colunas continua funcionando.
* Impacto: A · Esforço: M · Risco: M
* Depende de: —
* Status: [ ]

### E089 — Refazer a janela de criar e editar campanha com rodapé fixo

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: "Nova Campanha" ocupa 750 dos 768 px de altura em 1366 px, mas mostra só cerca de um terço dos 1474 px do formulário numa janela de 512 px, com "Visibilidade" antes do nome e sem "Cancelar".
* Usuário percebe: Dá para escrever a sequência com espaço, começando pelo nome, com o botão de salvar sempre à vista.
* Evidência: `src/components/lux/CampaignsView.tsx:363`, `src/components/lux/CampaignsView.tsx:369`, `src/components/lux/CampaignsView.tsx:394`, `src/components/lux/CampaignsView.tsx:405`, `src/components/lux/CampaignsView.tsx:437`, `src/components/lux/campaigns/CampaignFormFields.tsx:108` (2 janelas (criar e editar) com o mesmo formulário)
* Mudança: Largura 512 → 896 px; altura máxima 85dvh com corpo rolável e rodapé fixo "Cancelar" e "Criar campanha"; ordem Nome, Data de início, Destinatários, Visibilidade, Sequência; `max-h-[65vh]` interno removido e `px-1` no corpo para não cortar o anel de foco; campos todos com 40 px.
* Arquivos: `src/components/lux/CampaignsView.tsx`, `src/components/lux/campaigns/CampaignFormFields.tsx`
* Aceite: Em 1366x768 a janela tem até 653 px, com o rodapé sempre visível; o primeiro campo é o nome; há 1 única barra de rolagem; o anel de foco aparece inteiro.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E090 — Alinhar o nome dos workflows e mostrar a última execução

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: O nome vem depois dos ícones das etapas, então cada etapa a mais o empurra 48 px: pelo código, em 1366 px ele começa em x=393, 441 ou 489 com 2, 3 ou 4 etapas; sem etapas (x=317) sobra um recuo vazio de 16 px ou, quando o texto quebra, uma linha em branco acima do nome.
* Usuário percebe: Os nomes ficam alinhados e a última execução aparece sem abrir cada item.
* Evidência: `src/components/lux/workflows/WorkflowCard.tsx:114`, `src/components/lux/workflows/WorkflowCard.tsx:115`, `src/components/lux/workflows/WorkflowCard.tsx:125`, `src/components/lux/workflows/WorkflowCard.tsx:130`, `src/components/lux/workflows/WorkflowCard.tsx:166`, `src/components/lux/workflows/WorkflowCard.tsx:169` (1 componente; 30 cartões de 78 px na lista cheia (página de 3155 px))
* Mudança: Ícones antes do nome → nome e descrição primeiro (`min-w-0 flex-1`, `truncate` com title); à direita, em 1024 px ou mais, ícones das etapas, "Última execução dd/mm/aaaa HH:mm" e leads processados, em larguras fixas, e o selo por fim; grupo de ícones só existe se houver etapas.
* Arquivos: `src/components/lux/workflows/WorkflowCard.tsx`
* Aceite: Em 1366 px todos os nomes têm o mesmo x (301); a última execução aparece com o cartão fechado; em 375 px não há linha vazia acima do nome.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E091 — Enxugar a janela de novo workflow

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: A janela mostra as mesmas 4 etapas 3 vezes (trilha, fichas e chaves), corta a última ficha 80 px além da borda em 1366 px e esconde o botão de criar abaixo da dobra (termina em 866 px numa tela de 768).
* Usuário percebe: A janela mostra cada coisa uma vez e o botão de criar fica à vista.
* Evidência: `src/components/lux/WorkflowsView.tsx:248`, `src/components/lux/WorkflowsView.tsx:250`, `src/components/lux/WorkflowsView.tsx:264`, `src/components/lux/WorkflowsView.tsx:265`, `src/components/lux/WorkflowsView.tsx:277`, `src/components/lux/WorkflowsView.tsx:283` (1 janela; 4 chaves sem nome (semNome=4) e 3 campos sem rótulo associado)
* Mudança: Trilha + fichas + chaves → só a lista de chaves, com o ícone de cada etapa; largura 512 → 640 px; altura máxima 85dvh, corpo rolável e rodapé fixo "Cancelar" e "Criar e ativar"; chaves ligadas ao texto por id; "Keywords (Google Maps)" → "Palavras-chave (Google Maps)"; "km" com espaço.
* Arquivos: `src/components/lux/WorkflowsView.tsx`
* Aceite: Em 1366x768 e 375 px o botão de criar está visível sem rolar; nada passa da borda da janela; cada etapa aparece 1 vez; semNome=0 na janela.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E092 — Compactar o funil acima da tabela de Empresas

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: Em Empresas o funil de ciclo de vida ocupa cerca de 100 px e o primeiro dado só começa em y=350 a 1366 px, contra a meta de 300.
* Usuário percebe: A lista sobe e ganha espaço na tela.
* Evidência: `src/components/lux/CompaniesView.tsx:617`, `src/components/lux/companies/LifecycleFunnel.tsx:47`
* Mudança: Deixar o funil em uma única faixa de no máximo 48 px: `px-3 py-2`, rótulo e etapas na mesma linha com `gap-2`, números em `texto-apoio tabular-nums`.
* Arquivos: `src/components/lux/companies/LifecycleFunnel.tsx`, `src/components/lux/CompaniesView.tsx`
* Aceite: Primeira linha da tabela em y menor ou igual a 300 em 1366x768.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E093 — Separar o botão de fechar da caixa do Score no detalhe da empresa

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: No detalhe da empresa a 1366 px a caixa do Score vai até x=1042 e o X de fechar começa em x=1042, sem nenhum espaço.
* Usuário percebe: O X fica separado da nota e fácil de acertar.
* Evidência: `src/components/lux/CompanyDetailModal.tsx:227`, `src/components/lux/CompanyDetailModal.tsx:229`
* Mudança: Reservar espaço à direita no cabeçalho: de `p-6 pb-4` para `p-6 pb-4 pr-12`.
* Arquivos: `src/components/lux/CompanyDetailModal.tsx`
* Aceite: Pelo menos 8 px entre a caixa do Score e o X em 375 e 1366.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E094 — Fixar a altura do detalhe da empresa ao trocar de aba

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: No detalhe da empresa a 1366 px o modal muda de cerca de 690 px (Sinais, Google) para 455 px (Contatos), e as abas mudam de lugar a cada clique.
* Usuário percebe: A janela mantém o tamanho ao trocar de aba, e o olho não se perde.
* Evidência: `src/components/lux/CompanyDetailModal.tsx:224`
* Mudança: De `max-h-[90vh]` para `h-[85dvh] max-h-[85dvh]`, mantendo cabeçalho e abas fixos e só o miolo rolando.
* Arquivos: `src/components/lux/CompanyDetailModal.tsx`
* Aceite: Altura do modal e posição das abas idênticas nas 8 abas em 1366x768.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E095 — Alinhar os campos lado a lado no cadastro de empresa

* Onda: 5 Telas das tarefas frequentes
* Tipo: Correção
* Problema: Em Nova empresa e Editar empresa os campos da mesma fileira ficam desalinhados cerca de 10 px, porque só parte dos rótulos usa layout em bloco.
* Usuário percebe: Os campos lado a lado ficam na mesma linha.
* Evidência: `src/components/lux/AddCompanyDialog.tsx:191`, `src/components/lux/AddCompanyDialog.tsx:196`, `src/components/lux/AddCompanyDialog.tsx:221`, `src/components/lux/AddCompanyDialog.tsx:226`, `src/components/lux/EditCompanyDialog.tsx:381`
* Mudança: Todo rótulo com `flex h-5 items-center gap-1.5 texto-rotulo` e grupo de campo com `space-y-2` (8 px entre rótulo e campo).
* Arquivos: `src/components/lux/AddCompanyDialog.tsx`, `src/components/lux/EditCompanyDialog.tsx`
* Aceite: Diferença de topo entre campos da mesma fileira igual a 0 px nos dois modais.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E096 — Alinhar à esquerda as opções longas dos filtros

* Onda: 5 Telas das tarefas frequentes
* Tipo: Correção
* Problema: Em Stakeholders a 1366 px, com texto longo, opções de filtro com texto longo quebram centralizadas e o ícone encolhe; as facetas de Empresas usam o mesmo padrão de botão sem alinhamento.
* Usuário percebe: As opções dos filtros ficam alinhadas e fáceis de percorrer.
* Evidência: `src/components/lux/StakeholderFinderView.tsx:419`, `src/components/lux/StakeholderFinderView.tsx:432`, `src/components/lux/CompanyFilters.tsx:54`, `src/components/lux/CompanyFilters.tsx:64` (3 blocos de faceta em 2 arquivos)
* Mudança: Botão com `text-left gap-2`; texto `min-w-0 truncate` com `title`; caixinha e ícone `shrink-0`; contagem em `texto-apoio tabular-nums text-muted-foreground`, sem a opacidade de 50%.
* Arquivos: `src/components/lux/StakeholderFinderView.tsx`, `src/components/lux/CompanyFilters.tsx`
* Aceite: No tela com texto longo toda opção ocupa 1 linha, começa na mesma margem esquerda e mostra o texto completo na dica.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E097 — Levar a ordenação de Empresas para o cabeçalho da tabela

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: Em Empresas a ordenação são 3 botões de texto de 10 px e 23 px de altura, soltos acima da tabela à direita; em 1366 px saem da tela, e os cabeçalhos não ordenam nem indicam a ordem.
* Usuário percebe: Clicar em Score no topo da coluna ordena a lista, como em uma planilha.
* Evidência: `src/components/lux/CompaniesView.tsx:638`, `src/components/lux/CompaniesView.tsx:640`, `src/components/lux/CompaniesView.tsx:657`
* Mudança: Transformar os títulos Empresa, Setor e Score em botões que chamam `toggleSort`, com seta de 14 px e `aria-sort` na coluna; retirar os 3 botões soltos.
* Arquivos: `src/components/lux/CompaniesView.tsx`
* Aceite: Clicar em Empresa, Setor ou Score alterna a ordem; a coluna ativa tem `aria-sort` e seta; não há botões de ordenação fora da tabela.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E098 — Distribuir as etapas do Pipeline pela largura disponível

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: As colunas têm largura fixa de 288 px: em 1920 px sobram cerca de 128 px vazios à direita, e os cartões ficam 9 px para dentro do cabeçalho da coluna (x=289 contra x=280).
* Usuário percebe: No monitor grande o quadro ocupa a tela toda e o cartão alinha com o título da etapa.
* Evidência: `src/components/lux/deals/DealColumn.tsx:24`, `src/components/lux/deals/DealColumn.tsx:25`, `src/components/lux/deals/DealColumn.tsx:43` (5 colunas `w-72 shrink-0` (grep -n "w-72" src/components/lux/deals/DealColumn.tsx))
* Mudança: `w-72 shrink-0` → `min-w-72 flex-1` (mínimo 288 px, cresce até preencher); área dos cartões de `p-2` → `py-2 px-0`, com o realce de soltar feito por `ring-1 ring-inset` em vez de borda transparente; espaço entre colunas de 12 → 16 px.
* Arquivos: `src/components/lux/deals/DealColumn.tsx`, `src/components/lux/DealsView.tsx`
* Aceite: Em 1920 px com 5 etapas a última coluna termina na margem direita do conteúdo; a borda esquerda do cartão tem o mesmo x do cabeçalho da etapa.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E099 — Reorganizar o registro de atividade no detalhe do negócio

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: O registro de atividade põe seletor, texto e 3 botões empilhados na mesma linha: a coluna de botões tem 108 px contra 80 px do texto, e dois deles são só ícone, sem nome acessível.
* Usuário percebe: Sobra espaço para escrever, e cada botão diz o que faz.
* Evidência: `src/components/lux/deals/DealDetailDrawer.tsx:212`, `src/components/lux/deals/DealDetailDrawer.tsx:214`, `src/components/lux/deals/DealDetailDrawer.tsx:226`, `src/components/lux/deals/DealDetailDrawer.tsx:235`, `src/components/lux/deals/DealDetailDrawer.tsx:240`, `src/components/lux/deals/DealDetailDrawer.tsx:247` (1 bloco, 3 botões, 2 só com `title`)
* Mudança: Uma linha de 3 colunas → tipo em cima, texto em largura total (mínimo 80 px) e linha de botões embaixo: "Anexar áudio" e "Analisar com IA" com ícone e texto (contorno, sm) à esquerda, "Adicionar" (principal) à direita, desabilitado sem texto.
* Arquivos: `src/components/lux/deals/DealDetailDrawer.tsx`
* Aceite: O campo de texto ocupa a largura do bloco em 375 e 1366 px; os 3 botões têm texto visível; "Adicionar" fica desabilitado com o campo vazio.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E100 — Alinhar e formatar os números do cartão de campanha

* Onda: 5 Telas das tarefas frequentes
* Tipo: Ajuste
* Problema: Os 4 números da campanha ficam centralizados e espalhados por 1575 px em 1920 px, e saem sem separador de milhar ("2212336900 emails", "1234567/1234567").
* Usuário percebe: Enviados, abertos e respondidos ficam próximos e fáceis de comparar.
* Evidência: `src/components/lux/CampaignsView.tsx:601`, `src/components/lux/CampaignsView.tsx:608`, `src/components/lux/CampaignsView.tsx:610`, `src/components/lux/CampaignsView.tsx:619`, `src/components/lux/CampaignsView.tsx:335`, `src/components/lux/CampaignsView.tsx:458` (4 pontos de número sem formato (linhas 335, 458, 610, 619) em 1 arquivo)
* Mudança: `grid grid-cols-4 text-center` → `flex flex-wrap gap-x-8 gap-y-2` alinhado à esquerda, rótulo em texto-apoio e valor em texto-enfase tabular-nums; números com `toLocaleString("pt-BR")`; "emails" → "e-mails".
* Arquivos: `src/components/lux/CampaignsView.tsx`
* Aceite: Em 1920 px os 4 números cabem nos primeiros 640 px do cartão; 1234567 aparece como 1.234.567 em todos os pontos; a borda esquerda dos números é a mesma do nome.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]


## Onda 6: Demais telas

### E101 — Aumentar as notas da pesquisa de satisfação no celular

* Onda: 6 Demais telas
* Tipo: Correção
* Problema: Na pesquisa em 375, as 11 notas ficam em uma linha só, com 21px de largura cada e 6px entre elas, e o "10" encosta nas bordas.
* Usuário percebe: O cliente acerta a nota no primeiro toque.
* Evidência: `src/pages/SurveyResponse.tsx:112`, `src/pages/SurveyResponse.tsx:113`, `src/pages/SurveyResponse.tsx:121`
* Mudança: Grade fixa de 11 colunas para `grid-cols-6 sm:grid-cols-11 gap-2` (com 5 colunas quando a escala for de 1 a 5); botão de `h-10` para `h-11`.
* Arquivos: `src/pages/SurveyResponse.tsx`
* Aceite: Em 375 cada nota tem pelo menos 40x44px, sem texto encostando na borda; em 1366 as 11 notas continuam em uma linha.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E102 — Reorganizar a linha da Lista de Supressão no celular

* Onda: 6 Demais telas
* Tipo: Ajuste
* Problema: Em 375 px o e-mail mostra 124 de 220 px mesmo com dado comum, e com texto longo a linha chega a cerca de 250 px porque a observação não tem limite de linhas.
* Usuário percebe: No celular dá para ler qual e-mail está bloqueado, com mais registros por tela.
* Evidência: `src/components/lux/EmailSuppressionsView.tsx:126`, `src/components/lux/EmailSuppressionsView.tsx:129`, `src/components/lux/EmailSuppressionsView.tsx:130`
* Mudança: Até 640 px, e-mail na largura toda em texto-enfase com break-all e selo na segunda linha junto da data; observação com line-clamp-1; e-mail com title em todas as larguras.
* Arquivos: `src/components/lux/EmailSuppressionsView.tsx`
* Aceite: Em 375 px, e-mail de 30 caracteres legível por inteiro e linha com no máximo 88 px com texto longo.
* Impacto: A · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E103 — Compactar a lista de Resultados de raspagem e trocar os termos técnicos

* Onda: 6 Demais telas
* Tipo: Ajuste
* Problema: Em Resultados de raspagem a 1366 px cada registro ocupa 76 px e só 5 aparecem, com o mesmo ícone repetido em todas as linhas; ao abrir um registro o título é "Raw data", e os filtros falam em "jobs".
* Usuário percebe: O que está pendente aparece antes, em palavras do dia a dia.
* Evidência: `src/components/lux/ScrapeResultsView.tsx:445`, `src/components/lux/ScrapeResultsView.tsx:456`, `src/components/lux/ScrapeResultsView.tsx:357`, `src/components/lux/ScrapeResultsView.tsx:386`, `src/components/lux/ScrapeResultsView.tsx:501`
* Mudança: Linha de `p-4` para `px-4 py-1.5` e retirar o quadrado de ícone de 36 px; selo do trabalho `truncate max-w-[240px]` com `title`; olho → seta que gira ao abrir; "Todos os jobs" → "Todas as raspagens"; "Raw data" → "Dados originais"; "Exportacoes recentes" → "Exportações recentes".
* Arquivos: `src/components/lux/ScrapeResultsView.tsx`
* Aceite: Linha até 48 px e pelo menos 7 registros visíveis em 1366x768; a 375 px com texto longo o selo ocupa 1 linha; nenhum "job" ou "Raw data" na tela.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E104 — Trazer os critérios do IPC para o começo da tela

* Onda: 6 Demais telas
* Tipo: Ajuste
* Problema: Os critérios, que são a tarefa da tela, só começam em y=430 em 1366 px e y=602 em 375 px, depois do resumo de peso médio e do bloco de recálculo.
* Usuário percebe: Quem entra para ajustar um peso encontra os pesos logo no começo.
* Evidência: `src/components/lux/ICPConfigView.tsx:278`, `src/components/lux/ICPConfigView.tsx:291`, `src/components/lux/ICPConfigView.tsx:310`, `src/components/lux/ICPConfigView.tsx:389` (2 cartões antes dos 5 critérios)
* Mudança: Ordem resumo, recálculo, critérios → critérios, recálculo; "Peso médio" sai do cartão próprio e vira linha de apoio sob o título; barra de segmentos removida; "IPC Score" → "nota IPC"; subtítulo sem "Ideal Customer Profile": "Defina o perfil de cliente ideal usado para pontuar empresas".
* Arquivos: `src/components/lux/ICPConfigView.tsx`
* Aceite: O primeiro critério começa até y=200 em 1366 px e y=300 em 375 px; o recálculo vem depois do último critério.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]


## Onda 7: Estados e retorno

### E105 — Mostrar o esqueleto da própria tela ao carregar

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Empresas, Stakeholders, Workflows e Violações mostram ao carregar o esqueleto do Dashboard (4 cards e um gráfico), que não tem relação com a tela.
* Usuário percebe: Enquanto carrega, a pessoa já vê a forma da lista que vem, sem a tela pular.
* Evidência: `src/components/lux/ViewSkeleton.tsx:5`, `src/components/lux/CompaniesView.tsx:554`, `src/components/lux/StakeholderFinderView.tsx:453`, `src/components/lux/WorkflowsView.tsx:334`, `src/components/lux/OrgViolationsView.tsx:299` (4 telas)
* Mudança: Apagar `ViewSkeleton.tsx` e usar `<ViewSkeleton view="companies" />` (e as demais) de `view-skeleton-map`, que já tem a versão certa.
* Arquivos: `src/components/lux/ViewSkeleton.tsx`, `src/components/lux/CompaniesView.tsx`, `src/components/lux/StakeholderFinderView.tsx`, `src/components/lux/WorkflowsView.tsx`, `src/components/lux/OrgViolationsView.tsx`
* Aceite: `grep -rn "lux/ViewSkeleton\"" src | wc -l` devolve 0; carregando Empresas aparece uma tabela, não um gráfico.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E106 — Não mostrar zero enquanto carrega ou quando dá erro

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Em Stakeholders, Mapa de Empresas e Resultados de raspagem os totais mostram 0 durante o carregamento e no erro; em Sinais de intenção os 3 cards mostram 0 no erro.
* Usuário percebe: Zero passa a querer dizer zero; carregando e falha têm aviso próprio.
* Evidência: `src/components/lux/StakeholderFinderView.tsx:347`, `src/components/lux/StakeholderFinderView.tsx:445`, `src/components/lux/IntentSignalsView.tsx:484`, `src/components/lux/CompaniesMapView.tsx:181`, `src/components/lux/ScrapeResultsView.tsx:332` (4 telas)
* Mudança: Enquanto carrega, trocar o número por Skeleton `h-7 w-12`; no erro, mostrar traço em `text-muted-foreground`; esconder as frases de contagem nos dois casos.
* Arquivos: `src/components/lux/StakeholderFinderView.tsx`, `src/components/lux/IntentSignalsView.tsx`, `src/components/lux/CompaniesMapView.tsx`, `src/components/lux/ScrapeResultsView.tsx`
* Aceite: Nos modos carregando e erro nenhuma das 4 telas exibe 0 como total; no vazio real o 0 continua.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E107 — Avisar quando o mapa falha ou não tem empresas

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Em Mapa de Empresas a 1366 px o erro é igual à tela vazia: um retângulo cinza com "0 de 0 empresas no mapa", sem mensagem, sem tentar de novo e sem próximo passo.
* Usuário percebe: A pessoa sabe se o mapa falhou ou se ainda não há empresas.
* Evidência: `src/components/lux/CompaniesMapView.tsx:55`, `src/components/lux/CompaniesMapView.tsx:215`, `src/components/lux/CompaniesMapView.tsx:220`
* Mudança: Ler `error` e `refetch` da consulta e exibir `DataError` no lugar do mapa; com zero empresas, exibir `EmptyState` "Nenhuma empresa no mapa" com ação para Empresas; com filtro sem resultado, ação "Limpar filtros".
* Arquivos: `src/components/lux/CompaniesMapView.tsx`
* Aceite: Erro, vazio e filtro sem resultado mostram três mensagens diferentes, cada uma com sua ação.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E108 — Oferecer a ação certa quando não há empresas

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Em Empresas vazia, sem nenhum filtro ligado, a tela diz "Tente ajustar os filtros" e oferece "Limpar filtros"; Stakeholders e Resultados de raspagem vazias não oferecem ação nenhuma.
* Usuário percebe: Quem está começando recebe o caminho para trazer as primeiras empresas.
* Evidência: `src/components/lux/CompaniesView.tsx:696`, `src/components/lux/StakeholderFinderView.tsx:455`, `src/components/lux/ScrapeResultsView.tsx:573` (3 telas)
* Mudança: Empresas sem cadastro: "Nenhuma empresa ainda" com botão "Importar CSV"; com filtro: manter "Limpar filtros". Stakeholders: usar `EmptyState` com "Novo stakeholder". Raspagem: botão "Nova raspagem" que leva ao Google Maps, ou "Limpar filtros" se houver filtro.
* Arquivos: `src/components/lux/CompaniesView.tsx`, `src/components/lux/StakeholderFinderView.tsx`, `src/components/lux/ScrapeResultsView.tsx`
* Aceite: Sem dados e sem filtro nenhuma das 3 telas fala em filtro, e todas têm um botão que leva ao próximo passo.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E109 — Mostrar as colunas em esqueleto enquanto o Pipeline carrega

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: No carregamento o Pipeline mostra só a frase "Carregando pipeline...", com 15% da área ocupada e 545 px em branco em 1366x768, enquanto o topo já afirma "0 negócios · Total".
* Usuário percebe: A pessoa vê que o funil está carregando, e não um funil vazio.
* Evidência: `src/components/lux/DealsView.tsx:134`, `src/components/lux/DealsView.tsx:136`, `src/components/lux/DealsView.tsx:180`, `src/components/lux/DealsView.tsx:193` (2 mensagens de texto no lugar do quadro (linhas 180 e 193); a contagem zerada também aparece no modo erro)
* Mudança: Texto solto → 5 colunas em Skeleton (cabeçalho 40 px e 3 cartões de 127 px); o resumo do topo vira Skeleton de uma linha durante a carga e some no erro.
* Arquivos: `src/components/lux/DealsView.tsx`, `src/components/lux/deals/DealColumn.tsx`
* Aceite: Nos modos carregando e erro a tela não exibe "0 negócios"; o esqueleto tem 5 colunas na mesma posição do quadro final, sem salto maior que 8 px quando os dados chegam.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E110 — Avisar que falta a etapa ao criar um negócio

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Em 1366 px o campo "Estágio" do "Novo Negócio" abre em branco, sem texto de ajuda nem marca de obrigatório, e o botão fica ativo conferindo só 1 dos 2 campos exigidos.
* Usuário percebe: A pessoa sabe na hora o que falta para criar o negócio.
* Evidência: `src/components/lux/deals/AddDealDialog.tsx:21`, `src/components/lux/deals/AddDealDialog.tsx:31`, `src/components/lux/deals/AddDealDialog.tsx:70`, `src/components/lux/deals/AddDealDialog.tsx:72`, `src/components/lux/deals/AddDealDialog.tsx:85` (1 formulário)
* Mudança: `SelectValue` vazio → placeholder "Escolha a etapa"; rótulo "Etapa *"; ao tentar criar sem etapa, mensagem "Escolha a etapa" em destructive-text sob o campo e foco nele, em vez do retorno silencioso.
* Arquivos: `src/components/lux/deals/AddDealDialog.tsx`
* Aceite: Com nome e sem etapa, clicar em "Criar negócio" mostra a mensagem junto ao campo; nenhum clique no botão fica sem resposta visível.
* Impacto: A · Esforço: P · Risco: B
* Depende de: E046
* Status: [ ]

### E111 — Confirmar o disparo e girar só a campanha clicada

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: "Enviar agora" dispara e-mails reais com 1 clique, sem confirmação, e enquanto envia desabilita e gira o botão de todas as campanhas ativas da lista.
* Usuário percebe: Nenhum e-mail sai por engano, e fica claro qual campanha está sendo enviada.
* Evidência: `src/components/lux/CampaignsView.tsx:566`, `src/components/lux/CampaignsView.tsx:569`, `src/components/lux/CampaignsView.tsx:571`, `src/components/lux/CampaignsView.tsx:572`, `src/components/lux/CampaignsView.tsx:574` (1 botão amarelo por campanha ativa, além de "Nova Campanha" no topo)
* Mudança: Clique direto → `confirmarAcao` com título "Enviar esta campanha agora?", nome da campanha e quantidade de destinatários; `isPending` geral → comparar `dispatchMutation.variables` com o id do cartão; variante `default` → `outline`, deixando "Nova Campanha" como única ação principal.
* Arquivos: `src/components/lux/CampaignsView.tsx`
* Aceite: Nenhum disparo sem confirmar; durante o envio só o botão da campanha escolhida gira; a tela tem 1 botão amarelo.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E112 — Pedir confirmação ao remover modelo de e-mail e passo

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: 3 botões de remover apagam com 1 clique e sem aviso: modelo da biblioteca, passo da campanha e passo do workflow.
* Usuário percebe: Um toque errado não apaga mais um modelo usado pelo time.
* Evidência: `src/components/lux/campaigns/EmailTemplatesTab.tsx:195`, `src/components/lux/campaigns/CampaignFormFields.tsx:150`, `src/components/lux/campaigns/CampaignFormFields.tsx:186`, `src/components/automation/WorkflowEditor.tsx:569` (4 pontos em 3 arquivos (3 tipos de item, a variante A/B inclusa)). NÃO VERIFICADO VISUALMENTE
* Mudança: `remove.mutate(t.id)` direto → `confirmarAcao` com "Remover este modelo?" e o nome; passo ou variante com texto preenchido → remover com aviso "Passo removido" e botão "Desfazer"; lixeiras com aria-label ("Remover passo 2").
* Arquivos: `src/components/lux/campaigns/EmailTemplatesTab.tsx`, `src/components/lux/campaigns/CampaignFormFields.tsx`, `src/components/automation/WorkflowEditor.tsx`
* Aceite: Remover modelo sempre abre confirmação com o nome; remover passo preenchido pode ser desfeito; nenhuma lixeira sem nome acessível nesses 3 arquivos.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E113 — Não mostrar zeros enquanto Workflows e Campanhas carregam ou falham

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: No erro e no carregamento em 1366 px as duas telas exibem 4 indicadores zerados e "0 ativos"; em Workflows o esqueleto ainda repete outra fileira de 4 quadros e um gráfico que a tela não tem.
* Usuário percebe: Falha de conexão aparece como falha, e não como "nenhuma automação".
* Evidência: `src/components/lux/WorkflowsView.tsx:244`, `src/components/lux/WorkflowsView.tsx:317`, `src/components/lux/WorkflowsView.tsx:334`, `src/components/lux/CampaignsView.tsx:335`, `src/components/lux/CampaignsView.tsx:449` (8 indicadores em 2 telas, mais 2 subtítulos)
* Mudança: Valor 0 fixo → Skeleton de 28 px no lugar do número durante a carga e "—" no erro; subtítulo oculto até ter dado; em Workflows `ViewSkeleton` → 5 linhas de 78 px, com a forma da lista; "Taxa média" sem execução → "—" em vez de "0%".
* Arquivos: `src/components/lux/WorkflowsView.tsx`, `src/components/lux/CampaignsView.tsx`
* Aceite: Nos modos erro e carregando nenhum "0" aparece nas duas telas; o esqueleto de Workflows não tem segunda fileira de indicadores nem gráfico.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E114 — Confirmar a remoção e destacar uma ação no workflow aberto

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Com o workflow aberto, "Remover" apaga com 1 clique e sem confirmação, e "Executar Agora" gira em todos os cartões ao mesmo tempo porque usa um único estado de envio.
* Usuário percebe: Um toque errado não apaga mais a automação, e só a executada mostra que está rodando.
* Evidência: `src/components/lux/WorkflowsView.tsx:348`, `src/components/lux/WorkflowsView.tsx:354`, `src/components/lux/WorkflowsView.tsx:210`, `src/components/lux/workflows/WorkflowCard.tsx:308`, `src/components/lux/workflows/WorkflowCard.tsx:331` (1 ação destrutiva sem confirmação e 1 estado compartilhado por 30 cartões). NÃO VERIFICADO VISUALMENTE
* Mudança: `deleteMutation.mutate(id)` direto → `confirmarAcao` com "Remover este workflow?" e o nome; `isRunning={runMutation.isPending}` → também comparar `runMutation.variables` com o id; "Executar Agora" → "Executar agora", "Ver Execução" → "Ver execução", "Último run" → "Última execução", "Scrape" → "Raspagem", "Scored" → "Pontuados".
* Arquivos: `src/components/lux/WorkflowsView.tsx`, `src/components/lux/workflows/WorkflowCard.tsx`
* Aceite: Remover sempre pede confirmação com o nome; só o workflow executado mostra "Executando..."; nenhum rótulo em inglês no cartão aberto além de "workflow".
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E115 — Mostrar erro e estado vazio em Configurar IPC

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Com falha de carregamento ou sem perfil, a tela é idêntica: "0 Peso médio", botão "Salvo" e 383 px em branco em 1366x768 (17% de ocupação), sem aviso nem ação.
* Usuário percebe: Falha de conexão aparece como falha, com botão para tentar de novo.
* Evidência: `src/components/lux/ICPConfigView.tsx:33`, `src/components/lux/ICPConfigView.tsx:165`, `src/components/lux/ICPConfigView.tsx:200`, `src/components/lux/ICPConfigView.tsx:250`, `src/components/lux/ICPConfigView.tsx:291` (2 estados sem tratamento em 1 tela; 0 usos de DataError ou EmptyState em ICPConfigView.tsx)
* Mudança: Sem tratamento → no erro, `DataError` com "Tentar de novo" (o hook useICPConfig passa a devolver erro e refetch); sem perfil, `EmptyState` "Nenhum perfil de cliente ideal" com botão "Criar perfil"; nos dois casos esconder peso médio, recalcular e "Salvo".
* Arquivos: `src/components/lux/ICPConfigView.tsx`, `src/hooks/useICPConfig.ts`
* Aceite: Os modos erro.1366 e vazio.1366 têm imagens diferentes; o erro oferece "Tentar de novo"; o vazio abre "Novo perfil"; "Salvo" não aparece em nenhum dos dois.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E116 — Confirmar antes de limpar a conversa do Agente IA

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: O botão "Limpar" apaga todo o histórico com 1 clique, sem confirmação, e aparece ativo mesmo sem nenhuma mensagem em 1366 px.
* Usuário percebe: Um toque sem querer não apaga mais a conversa.
* Evidência: `src/components/lux/AIAgentView.tsx:185`, `src/components/lux/AIAgentView.tsx:227`, `src/components/lux/AIAgentView.tsx:231`, `src/components/lux/AIAgentView.tsx:233` (1 botão)
* Mudança: `clearMutation.mutate()` direto → `confirmarAcao` com "Apagar toda a conversa?", a quantidade de mensagens e "Não há como desfazer"; botão "Limpar conversa" oculto quando só há a saudação, e desabilitado enquanto apaga.
* Arquivos: `src/components/lux/AIAgentView.tsx`
* Aceite: Nenhuma mensagem é apagada sem confirmar; o botão não aparece na conversa vazia.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E117 — Mostrar erro e carregamento na conversa do Agente IA

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Carregando, com erro e vazio, a tela é a mesma nos 3 estados em 1366 px: saudação e selo verde "Online", que é texto fixo.
* Usuário percebe: A pessoa sabe se a conversa está carregando ou se falhou.
* Evidência: `src/components/lux/AIAgentView.tsx:101`, `src/components/lux/AIAgentView.tsx:121`, `src/components/lux/AIAgentView.tsx:123`, `src/components/lux/AIAgentView.tsx:215`, `src/components/lux/AIAgentView.tsx:219` (3 estados idênticos; a consulta só lê `data` (linha 101))
* Mudança: Só `data` → tratar `isLoading` com 3 balões em Skeleton e `isError` com `DataError` "Não foi possível carregar a conversa" e "Tentar de novo"; selo "Online" fixo removido.
* Arquivos: `src/components/lux/AIAgentView.tsx`
* Aceite: Os modos vazio, erro e carregando geram 3 imagens diferentes; a saudação só aparece com a consulta concluída e sem mensagens; não há selo de situação sem dado por trás.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E118 — Mostrar erro com nova tentativa nos indicadores do Dashboard

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Quando a consulta falha, os indicadores do Dashboard ficam em carregamento para sempre, e o carregamento mostra 4 blocos numa grade de 5, deixando um buraco de cerca de 215px em 1366.
* Usuário percebe: Quando um número não carrega, há aviso e botão para tentar de novo.
* Evidência: `src/components/lux/StatsGrid.tsx:288`, `src/components/lux/StatsGrid.tsx:291`, `src/components/lux/StatsGrid.tsx:293`, `src/components/lux/StatsGrid.tsx:294`
* Mudança: Ler `isError` e `refetch` de `useDashboardStats` e mostrar `DataError` com "Tentar de novo"; carregamento de `length: 4` para `length: 5`.
* Arquivos: `src/components/lux/StatsGrid.tsx`
* Aceite: Com a consulta falhando aparece a mensagem de erro com botão que refaz a busca; no carregamento aparecem 5 blocos preenchendo a fileira.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E119 — Pedir confirmação antes de excluir raspagem e limpar histórico

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Três ações agem no primeiro clique, sem confirmação: Deletar e Cancelar na raspagem e Limpar no Oráculo, que apaga o histórico inteiro do usuário, enquanto excluir 1 item desse mesmo histórico pede confirmação.
* Usuário percebe: Nada do histórico é apagado sem confirmação.
* Evidência: `src/components/lux/GmapsScraperView.tsx:461`, `src/components/lux/GmapsScraperView.tsx:471`, `src/components/lux/LushaIntelligenceView.tsx:1690`, `src/components/lux/LushaIntelligenceView.tsx:238` (3 usos em 2 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: Abrir AlertDialog com o nome do item (Excluir a raspagem NOME? e Apagar as N buscas do histórico?), botão destructive com o verbo e Cancelar com foco inicial; trocar Deletar por Excluir.
* Arquivos: `src/components/lux/GmapsScraperView.tsx`, `src/components/lux/LushaIntelligenceView.tsx`
* Aceite: Nenhuma das três ações chama o servidor antes da confirmação, e o texto cita o nome ou a quantidade.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E120 — Mostrar esqueleto em vez de zeros enquanto Automações carrega

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Durante a carga em 1366 px os 7 indicadores mostram 0 e a aba exibe Nenhuma empresa encontrada, porque o estado de carga só é usado no botão Atualizar.
* Usuário percebe: Enquanto carrega, a tela mostra que está carregando.
* Evidência: `src/components/lux/automations/AutomationsRealtimeView.tsx:38`, `src/components/lux/automations/AutomationKpiCards.tsx:50`, `src/components/lux/automations/CompanyAutomationTable.tsx:39`
* Mudança: Com isLoading, mostrar 7 Skeleton no lugar dos números e 8 linhas de Skeleton de 40 px na tabela; o vazio só aparece depois da resposta.
* Arquivos: `src/components/lux/automations/AutomationsRealtimeView.tsx`, `src/components/lux/automations/AutomationKpiCards.tsx`
* Aceite: No cenário carregando não aparece nenhum 0 nem o texto Nenhuma empresa encontrada.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E121 — Oferecer nova tentativa e texto claro nos erros de CNPJ e do histórico do Oráculo

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: No erro, a tela de CNPJ mostra a frase técnica em inglês Edge Function returned a non-2xx status code sem botão e mantém 4 blocos de carga para sempre; o histórico do Oráculo também não tem botão.
* Usuário percebe: O aviso explica o problema em português e oferece nova tentativa.
* Evidência: `src/pages/CnpjSettingsPage.tsx:79`, `src/pages/CnpjSettingsPage.tsx:179`, `src/pages/CnpjSettingsPage.tsx:243`, `src/components/lux/lusha/SessionsPanel.tsx:275` (4 pontos em 2 arquivos)
* Mudança: Usar DataError com Não foi possível ler a configuração do CNPJ e o botão Tentar de novo; em Uso e fila, trocar a condição !status por carregando, sem Skeleton quando houver erro.
* Arquivos: `src/pages/CnpjSettingsPage.tsx`, `src/components/lux/lusha/SessionsPanel.tsx`
* Aceite: No cenário de erro há Tentar de novo em cada bloco, nenhum texto em inglês e nenhum esqueleto animado.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E122 — Pedir confirmação ao apagar execução de QA, resto de empresa, foto e autorização OAuth

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: 5 ações de apagar em 4 arquivos executam no primeiro clique.
* Usuário percebe: Nada é apagado nesses painéis sem confirmação.
* Evidência: `src/components/lux/monitoring/QaHistoryPanel.tsx:504`, `src/components/lux/monitoring/QaHistoryPanel.tsx:530`, `src/components/lux/settings/RestosDeEmpresaApagadaCard.tsx:132`, `src/components/lux/settings/AvatarUploader.tsx:172`, `src/components/lux/integrations/OAuthSnapshotsPanel.tsx:263` (5 ações em 4 arquivos (leitura de cada onClick destrutivo))
* Mudança: `onClick={() => remove.mutate(id)}` → `confirmarAcao` com o nome do item no título, botão `destructive` com verbo, e aviso de que vai para a Lixeira quando for o caso.
* Arquivos: `src/components/lux/monitoring/QaHistoryPanel.tsx`, `src/components/lux/settings/RestosDeEmpresaApagadaCard.tsx`, `src/components/lux/settings/AvatarUploader.tsx`, `src/components/lux/integrations/OAuthSnapshotsPanel.tsx`
* Aceite: Nos 5 pontos o primeiro clique abre a pergunta citando o item, e Cancelar não altera nada.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E123 — Trocar o erro técnico por mensagem que diga o que fazer

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Mais de 100 pontos mostram a mensagem crua do servidor, e 25 avisos têm só o título "Erro".
* Usuário percebe: A mensagem de erro diz o que fazer, em vez de mostrar texto do servidor.
* Evidência: `src/components/lux/ScrapeResultsView.tsx:149`, `src/components/lux/WorkflowsView.tsx:120`, `src/components/lux/CampaignsView.tsx:190`, `src/components/lux/IntentSignalsView.tsx:220`, `src/components/lux/GmapsScraperView.tsx:92`, `src/components/lux/AnalyticsView.tsx:76` (115 linhas (rg por error.message em toast, description e DataError, em src sem testes))
* Mudança: `title: "Erro", description: err.message` → `title: "Não foi possível excluir o resultado"`, `description: mensagemDeErro(err)`, usando o que já existe em src/lib/mensagensDeErro.ts.
* Arquivos: `src/lib/mensagensDeErro.ts`, `src/components/lux/ScrapeResultsView.tsx`, `src/components/lux/WorkflowsView.tsx`, `src/components/lux/CampaignsView.tsx`, `src/components/lux/IntentSignalsView.tsx`, `src/components/lux/GmapsScraperView.tsx`, `src/components/lux/AnalyticsView.tsx`
* Aceite: rg -n 'title: "Erro"' src -g '*.ts' -g '*.tsx' -g '!*test*' retorna 0 e nenhuma tela mostra texto do servidor sem tradução.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E124 — Diferenciar falha de lista vazia nos blocos do Dashboard e em Notificações

* Onda: 7 Estados e retorno
* Tipo: Correção
* Problema: Automações, Empresas, Atividades e Notificações (4 blocos) não tratam erro: quando a busca falha, mostram a mesma mensagem de quando não há nada.
* Usuário percebe: Falha de conexão deixa de parecer perda de dados.
* Evidência: `src/components/lux/AutomationsList.tsx:65`, `src/components/lux/AutomationsList.tsx:126`, `src/components/lux/CompanyTable.tsx:54`, `src/components/lux/CompanyTable.tsx:103`, `src/components/lux/ActivityFeed.tsx:60`, `src/components/lux/NotificationsPanel.tsx:71`
* Mudança: Ler `isError` e `refetch` em cada bloco e mostrar `DataError` com "Tentar de novo" antes do teste de lista vazia; no gráfico (DashboardView linhas 102 a 111), acrescentar o mesmo botão.
* Arquivos: `src/components/lux/AutomationsList.tsx`, `src/components/lux/CompanyTable.tsx`, `src/components/lux/ActivityFeed.tsx`, `src/components/lux/NotificationsPanel.tsx`, `src/components/lux/DashboardView.tsx`
* Aceite: No estado de erro, os 4 blocos e o gráfico mostram mensagem de falha com "Tentar de novo", e nenhum mostra texto de lista vazia.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E125 — Dar um próximo passo ao Pipeline sem nenhum negócio

* Onda: 7 Estados e retorno
* Tipo: Ajuste
* Problema: Sem negócios, a tela repete "Sem negócios" 5 vezes em 11 px e deixa 587 px vazios embaixo em 1920x1080 (23% de ocupação).
* Usuário percebe: Quem abre o funil pela primeira vez recebe o convite para criar o primeiro negócio.
* Evidência: `src/components/lux/deals/DealColumn.tsx:52`, `src/components/lux/deals/DealColumn.tsx:53`, `src/components/lux/deals/DealColumn.tsx:43` (5 repetições na tela (1 por etapa))
* Mudança: Com zero negócios no total: faixa única acima do quadro com EmptyState compacto (ícone 24 px, "Nenhum negócio no funil ainda", botão "Criar negócio"); coluna vazia isolada passa a mostrar área tracejada com "Solte um negócio aqui" em texto-apoio.
* Arquivos: `src/components/lux/DealsView.tsx`, `src/components/lux/deals/DealColumn.tsx`
* Aceite: Com 0 negócios há 1 mensagem e 1 botão que abre "Novo negócio"; a faixa tem até 240 px de altura; com negócios só em algumas etapas a faixa não aparece.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E126 — Convidar a criar o primeiro workflow na lista vazia

* Onda: 7 Estados e retorno
* Tipo: Ajuste
* Problema: Workflows vazio mostra só "Nenhum workflow criado", sem explicação nem botão, com 408 px em branco embaixo em 1366x768 (17% de ocupação), diferente de Campanhas, que tem os dois.
* Usuário percebe: Quem nunca usou automação entende para que serve e por onde começar.
* Evidência: `src/components/lux/WorkflowsView.tsx:335`, `src/components/lux/WorkflowsView.tsx:336`, `src/components/lux/WorkflowsView.tsx:338`, `src/components/lux/CampaignsView.tsx:472` (1 tela)
* Mudança: Bloco próprio → `EmptyState` com "Nenhum workflow ainda", a frase "Um workflow busca, enriquece e pontua empresas sozinho" e o botão "Criar workflow" (só com permissão de criar); indicadores zerados ocultos quando não há nenhum.
* Arquivos: `src/components/lux/WorkflowsView.tsx`
* Aceite: Com a lista vazia há 1 frase e 1 botão que abre "Novo workflow"; sem permissão, só a frase; os 4 indicadores zerados não aparecem.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]


## Onda 8: Navegação e acessibilidade

### E127 — Diferenciar os estados por ícone em Automações e na sincronização

* Onda: 8 Navegação e acessibilidade
* Tipo: Correção
* Problema: Os 3 estágios de cada empresa usam o mesmo ícone para feito e pendente, com um anel de carga até em etapa concluída, e na sincronização parcial e falha têm o mesmo ícone cinza.
* Usuário percebe: Dá para saber o que terminou sem depender da cor.
* Evidência: `src/components/lux/automations/AutomationStageBadge.tsx:11`, `src/components/lux/automations/AutomationStageBadge.tsx:31`, `src/components/lux/EspelhoView.tsx:194`
* Mudança: Estágio: CheckCircle2 em success quando feito e Circle em muted-foreground quando pendente, com texto oculto feito ou pendente. Sincronização: CheckCircle2, AlertTriangle em warning e XCircle em destructive, com um único rótulo em português no selo.
* Arquivos: `src/components/lux/automations/AutomationStageBadge.tsx`, `src/components/lux/EspelhoView.tsx`
* Aceite: Com a captura em tons de cinza, feito, pendente, parcial e falha continuam distinguíveis.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E128 — Dar teclado aos cartões clicáveis de Monitoramento, IPC, Oráculo e Stakeholders

* Onda: 8 Navegação e acessibilidade
* Tipo: Correção
* Problema: 4 cartões ou etiquetas em 4 telas respondem só ao clique do mouse.
* Usuário percebe: Quem usa teclado abre os mesmos cartões de quem usa mouse.
* Evidência: `src/pages/Monitoring.tsx:720`, `src/components/lux/ICPConfigView.tsx:435`, `src/components/lux/lusha/OracleV2Panel.tsx:216`, `src/components/lux/stakeholders/StakeholderCard.tsx:53` (4 usos em 4 arquivos (varredura por onClick em elemento não interativo sem onKeyDown))
* Mudança: cartão com `onClick` → o título do cartão vira `<button>` com a área de clique cobrindo o cartão; etiqueta clicável → `<button>` com `aria-pressed`.
* Arquivos: `src/pages/Monitoring.tsx`, `src/components/lux/ICPConfigView.tsx`, `src/components/lux/lusha/OracleV2Panel.tsx`, `src/components/lux/stakeholders/StakeholderCard.tsx`
* Aceite: Nos 4 pontos, Tab alcança o elemento e Enter executa a mesma ação do clique.
* Impacto: A · Esforço: M · Risco: M
* Depende de: —
* Status: [ ]

### E129 — Ligar os rótulos aos campos nos formulários de empresa e de sinal

* Onda: 8 Navegação e acessibilidade
* Tipo: Correção
* Problema: Nova empresa, Editar empresa e Sinais de intenção têm 34 rótulos e nenhum está ligado ao seu campo.
* Usuário percebe: Clicar no nome do campo leva a ele, e o leitor de tela diz o que preencher.
* Evidência: `src/components/lux/AddCompanyDialog.tsx:191`, `src/components/lux/EditCompanyDialog.tsx:366`, `src/components/lux/IntentSignalsView.tsx:67` (34 rótulos sem htmlFor (13 + 13 + 8); grep -c '<Label' e grep -c 'htmlFor' nos 3 arquivos). NÃO VERIFICADO VISUALMENTE
* Mudança: Adicionar `htmlFor` no rótulo e `id` igual no campo ou no gatilho da lista, como já faz `stakeholders/StakeholderEditDialog.tsx` (9 de 9).
* Arquivos: `src/components/lux/AddCompanyDialog.tsx`, `src/components/lux/EditCompanyDialog.tsx`, `src/components/lux/IntentSignalsView.tsx`
* Aceite: grep -c '<Label' igual a grep -c 'htmlFor' nos 3 arquivos; clicar no rótulo foca o campo.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E130 — Mostrar prioridade, valor e etiquetas completas no cartão do negócio

* Onda: 8 Navegação e acessibilidade
* Tipo: Correção
* Problema: O cartão indica a prioridade só pela cor de uma bandeira de 14 px, corta as etiquetas em 3 sem avisar e corta o título em 2 linhas sem dica.
* Usuário percebe: O que é urgente fica claro em palavras, e o nome e as etiquetas aparecem completos.
* Evidência: `src/components/lux/deals/DealCard.tsx:22`, `src/components/lux/deals/DealCard.tsx:66`, `src/components/lux/deals/DealCard.tsx:67`, `src/components/lux/deals/DealCard.tsx:106` (1 componente, 30 cartões na tela cheia)
* Mudança: Bandeira sem nome → bandeira com `title` e texto para leitor de tela "Prioridade alta", e palavra "Alta" visível só quando for alta; `slice(0, 3)` → 3 etiquetas mais "+N"; título com `title={deal.title}`; valor em texto-enfase com tabular-nums, sem glow-text.
* Arquivos: `src/components/lux/deals/DealCard.tsx`
* Aceite: Em escala de cinza dá para separar prioridade alta das demais; cartão com 5 etiquetas mostra "+2"; passar o mouse no título cortado mostra o nome inteiro.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E131 — Ligar rótulos aos campos de negócio, tarefa e motivo de perda

* Onda: 8 Navegação e acessibilidade
* Tipo: Correção
* Problema: O detalhe do negócio tem 5 campos sem rótulo associado e o "Novo Negócio" tem 3 (medição semRotulo em 1366 px); os rótulos são soltos, em 10 px maiúsculo, com a abreviação "Fech. esperado".
* Usuário percebe: Clicar no nome do campo leva a ele, e o leitor de tela diz o que preencher.
* Evidência: `src/components/lux/deals/DealDetailDrawer.tsx:125`, `src/components/lux/deals/DealDetailDrawer.tsx:159`, `src/components/lux/deals/DealDetailDrawer.tsx:198`, `src/components/lux/deals/AddDealDialog.tsx:49`, `src/components/lux/deals/AddDealDialog.tsx:79`, `src/components/lux/deals/DealTasksPanel.tsx:64` (8 campos medidos em 2 superfícies; mesmo padrão em LostReasonsDialog, StagesManagerDialog e DealTasksPanel (5 arquivos))
* Mudança: `<label>` sem htmlFor → `Label htmlFor` + `id`; estilo `text-[10px] uppercase tracking-wider` → texto-rotulo sem caixa alta, a 8 px do campo; "Fech. esperado" → "Fechamento previsto"; cor e nome da etapa com aria-label.
* Arquivos: `src/components/lux/deals/DealDetailDrawer.tsx`, `src/components/lux/deals/AddDealDialog.tsx`, `src/components/lux/deals/DealTasksPanel.tsx`, `src/components/lux/deals/LostReasonsDialog.tsx`, `src/components/lux/deals/StagesManagerDialog.tsx`
* Aceite: A ficha mede semRotulo=[] no detalhe e no "Novo negócio"; clicar em cada rótulo foca o campo; nenhum rótulo em caixa alta nesses 5 arquivos.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]


## Onda 9: Responsivo, textos e formatos

### E132 — Mostrar nome e Score lado a lado na lista de Empresas do celular

* Onda: 9 Responsivo, textos e formatos
* Tipo: Ajuste
* Problema: Em Empresas a 375 px caixa de seleção, estrela e ícone gastam cerca de 130 px antes do nome, e o Score fica fora da área visível à direita.
* Usuário percebe: No celular o vendedor vê o nome inteiro e a nota, lado a lado.
* Evidência: `src/components/lux/companies/CompanyTableRow.tsx:72`, `src/components/lux/companies/CompanyTableRow.tsx:75`, `src/components/lux/companies/CompanyTableRow.tsx:80`
* Mudança: Abaixo de 640 px: esconder a coluna da estrela (`hidden sm:table-cell`, também no cabeçalho) e o quadrado do ícone (`hidden sm:flex`); células com `px-2`; nome `truncate max-w-[180px]`.
* Arquivos: `src/components/lux/companies/CompanyTableRow.tsx`, `src/components/lux/CompaniesView.tsx`
* Aceite: A 375 px, nome e Score visíveis ao mesmo tempo sem rolagem lateral em todas as linhas.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E133 — Traduzir os códigos internos que aparecem na tela

* Onda: 9 Responsivo, textos e formatos
* Tipo: Correção
* Problema: Cerca de 40 pontos imprimem o valor do banco, como `google_maps`, `discovery`, `owner`, `create` e `scrape_queue`.
* Usuário percebe: A origem aparece como "Google Maps", e não como código de programa.
* Evidência: `src/components/lux/companies/CompanyTableRow.tsx:127`, `src/components/lux/CompanyDetailModal.tsx:251`, `src/components/lux/ActivityFeed.tsx:154`, `src/components/lux/organizations/WorkspaceSwitcher.tsx:56`, `src/components/lux/campaigns/CampaignTrackingDrawer.tsx:490`, `src/components/lux/campaigns/CampaignTrackingDrawer.tsx:516` (cerca de 40 pontos (leitura das expressões source, status, type e role impressas em JSX))
* Mudança: `{company.source}` → `rotuloDaOrigem(source)` num arquivo único de rótulos (origem, status, papel, evento): google_maps vira Google Maps, owner vira Proprietário.
* Arquivos: `src/components/lux/companies/CompanyTableRow.tsx`, `src/components/lux/CompanyDetailModal.tsx`, `src/components/lux/ActivityFeed.tsx`, `src/components/lux/organizations/WorkspaceSwitcher.tsx`, `src/components/lux/campaigns/CampaignTrackingDrawer.tsx`, `src/components/lux/monitoring/MonitoringView.tsx`, `src/components/lux/NotificationsPanel.tsx`
* Aceite: rg -n '\{company\.source\}' src -g '*.tsx' retorna 0 e nenhuma tela do menu mostra texto com sublinhado.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E134 — Traduzir os textos em inglês das telas do dia a dia

* Onda: 9 Responsivo, textos e formatos
* Tipo: Correção
* Problema: O Dashboard tem um cartão inteiro em inglês ("API Health", "Operational", "View Settings"), e outras telas misturam os dois idiomas.
* Usuário percebe: O painel fala português do começo ao fim.
* Evidência: `src/components/lux/DashboardView.tsx:121`, `src/components/lux/DashboardView.tsx:142`, `src/components/lux/DashboardView.tsx:150`, `src/components/lux/DashboardView.tsx:157`, `src/components/lux/StakeholderFinderView.tsx:346`, `src/components/lux/IntegrationsView.tsx:40`, `src/components/lux/CampaignsView.tsx:332`, `src/components/lux/QuickActions.tsx:27` (129 candidatos (heurística por dicionário, exige revisão))
* Mudança: "API Health" → "Saúde da API", "View Settings" → "Ver configurações", "Stakeholder Finder" → "Stakeholders", "Novo Scrape" → "Nova raspagem", "API Keys" → "Chaves de API", "Email Accounts" → "Contas de e-mail", "Timeline" → "Linha do tempo".
* Arquivos: `src/components/lux/DashboardView.tsx`, `src/components/lux/EnrichmentFunnel.tsx`, `src/components/lux/EnrichmentCostPanel.tsx`, `src/components/lux/layout/Sidebar.tsx`, `src/components/lux/auth/AuthLogo.tsx`, `src/components/lux/StakeholderFinderView.tsx`, `src/components/lux/IntegrationsView.tsx`, `src/components/lux/CampaignsView.tsx`, `src/components/lux/QuickActions.tsx`, `src/components/lux/CompanyDetailModal.tsx`, `src/components/lux/deals/DealDetailDrawer.tsx`, `src/pages/Monitoring.tsx`
* Aceite: rg -n 'API Health|View Settings|Stakeholder Finder|Novo Scrape|Email Accounts' src/components/lux -g '*.tsx' -g '!*test*' retorna 0.
* Impacto: A · Esforço: M · Risco: B
* Depende de: —
* Status: [ ]

### E135 — Formatar o valor do negócio em reais nos campos de edição

* Onda: 9 Responsivo, textos e formatos
* Tipo: Correção
* Problema: O mesmo negócio aparece como "R$ 12.501" no cartão e "12500.5" no detalhe em 1366 px, porque o campo é numérico cru e o cartão arredonda os centavos.
* Usuário percebe: O mesmo negócio mostra o mesmo valor, em reais, em todo lugar.
* Evidência: `src/components/lux/deals/DealDetailDrawer.tsx:127`, `src/components/lux/deals/DealCard.tsx:32`, `src/components/lux/deals/DealCard.tsx:49`, `src/components/lux/deals/AddDealDialog.tsx:54`, `src/components/lux/deals/AddDealDialog.tsx:55` (2 campos de valor com type="number" e 2 formatações com maximumFractionDigits 0 em 3 arquivos)
* Mudança: `type="number"` → campo de texto com `inputMode="decimal"`, prefixo da moeda do negócio e formato 1.234,56 ao sair; no cartão mostrar centavos quando houver (`R$ 12.500,50`).
* Arquivos: `src/components/lux/deals/DealDetailDrawer.tsx`, `src/components/lux/deals/AddDealDialog.tsx`, `src/components/lux/deals/DealCard.tsx`
* Aceite: Valor 12500.5 aparece como "R$ 12.500,50" no cartão e no detalhe; digitar "1.234,56" grava 1234.56; sem setinhas de incremento.
* Impacto: A · Esforço: M · Risco: M
* Depende de: —
* Status: [ ]

### E136 — Traduzir estados e origens que aparecem crus no Oráculo e em Automações

* Onda: 9 Responsivo, textos e formatos
* Tipo: Correção
* Problema: A aba Histórico do Oráculo mostra running e completed, que faltam no mapa de 13 estados, e a fila de Automações mostra google_maps, lusha e linkedin em todas as linhas.
* Usuário percebe: Os estados aparecem como "Concluída" ou "Com erro", em português.
* Evidência: `src/components/lux/lusha/StatusBadge.tsx:21`, `src/components/lux/lusha/SessionsPanel.tsx:341`, `src/components/lux/automations/AutomationQueuePanel.tsx:53`, `src/components/lux/automations/AutomationEventsFeed.tsx:47`, `src/components/lux/automations/AutomationEventsFeed.tsx:53` (4 pontos em 3 arquivos)
* Mudança: Incluir running como Em andamento, completed como Concluída, cancelled como Cancelada e failed como Falha; origem por um mapa único: Google Maps, Lusha, Manual, LinkedIn; valor desconhecido vira Outro.
* Arquivos: `src/components/lux/lusha/StatusBadge.tsx`, `src/components/lux/automations/AutomationQueuePanel.tsx`, `src/components/lux/automations/AutomationEventsFeed.tsx`
* Aceite: Nenhum texto em inglês ou com sublinhado nas abas Histórico, Fila e Eventos.
* Impacto: A · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E137 — Deixar claro o que é gratuito e o que gasta crédito no Oráculo

* Onda: 9 Responsivo, textos e formatos
* Tipo: Correção
* Problema: O subtítulo promete Busca gratuita, mas a mesma tela tem a aba Resultados (Lusha pago), o painel Consumo diz que consome créditos pagos e há 2 botões com o mesmo nome Buscar Decisores.
* Usuário percebe: A pessoa sabe antes de clicar qual busca gasta crédito.
* Evidência: `src/components/lux/LushaIntelligenceView.tsx:1273`, `src/components/lux/LushaIntelligenceView.tsx:1545`, `src/components/lux/LushaIntelligenceView.tsx:2017`, `src/components/lux/LushaIntelligenceView.tsx:2034`, `src/components/lux/lusha/LushaCreditUsagePanel.tsx:96`
* Mudança: Subtítulo para Encontre decisores por empresa e departamento; botões para Buscar por domínio e Buscar por departamento, cada um com uma linha em texto-apoio dizendo se usa crédito da Lusha, confirmada na função chamada; aba para Resultados.
* Arquivos: `src/components/lux/LushaIntelligenceView.tsx`, `src/components/lux/lusha/LushaCreditUsagePanel.tsx`
* Aceite: Os dois botões têm nomes diferentes e cada formulário informa o custo antes do clique.
* Impacto: A · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E138 — Manter o nome da empresa na tabela do Dashboard no celular

* Onda: 9 Responsivo, textos e formatos
* Tipo: Correção
* Problema: Em 375 a tabela Empresas Identificadas mostra setor, local e score, mas a coluna do nome fica sem largura e some; em 1366 o CNPJ de 108px é cortado em 52px.
* Usuário percebe: No celular, a lista de empresas mostra o nome das empresas.
* Evidência: `src/components/lux/CompanyTable.tsx:112`, `src/components/lux/CompanyTable.tsx:119`, `src/components/lux/CompanyTable.tsx:138`, `src/components/lux/CompanyTable.tsx:144`
* Mudança: Abaixo de 768px, mostrar só nome e score, com setor e local em `texto-apoio` sob o nome; esconder as colunas Setor, Localização e Fonte com `hidden md:block`; coluna do nome com `min-w-[180px]`.
* Arquivos: `src/components/lux/CompanyTable.tsx`
* Aceite: Em 375 todas as linhas mostram o nome da empresa e o score sem corte lateral; em 1366 o CNPJ aparece inteiro.
* Impacto: A · Esforço: M · Risco: M
* Depende de: E040
* Status: [ ]

### E139 — Corrigir acentos e datas nas páginas públicas e nos avisos de status

* Onda: 9 Responsivo, textos e formatos
* Tipo: Correção
* Problema: A Central de Ajuda tem pelo menos 81 palavras sem acento ("Prospeccao", "nao"), a página de Status tem 7 linhas assim e mostra a data como "2026-12-23T12:44:39.136Z" em 10px.
* Usuário percebe: As páginas que o cliente vê ficam bem escritas e com data legível.
* Evidência: `src/lib/helpContent.ts:41`, `src/lib/helpContent.ts:76`, `src/lib/helpContent.ts:88`, `src/pages/HelpCenter.tsx:130`, `src/pages/HelpCenter.tsx:155`, `src/pages/StatusPage.tsx:38` (81 palavras em helpContent.ts (lista parcial): grep -oiE "\b(nao/voce/automacao/prospeccao/organizacao/integracoes/negocios?/papeis/oraculo/regiao/endereco/supressao/...)\b" src/lib/helpContent.ts / wc -l)
* Mudança: Acentuar todos os textos visíveis desses arquivos (sem mexer nos `id`); datas da barra de disponibilidade em `dd/mm/aaaa` e `texto-apoio`; "Uptime (30 dias)" para "Disponibilidade (30 dias)"; "1 falhas" para "1 falha".
* Arquivos: `src/lib/helpContent.ts`, `src/pages/HelpCenter.tsx`, `src/pages/StatusPage.tsx`, `src/pages/EmbedBI.tsx`, `src/lib/bi-embed.ts`, `src/components/lux/layout/Sidebar.tsx`
* Aceite: Uma leitura completa de Ajuda, Status, painel incorporado e rodapé do menu não encontra palavra sem acento, e toda data aparece como dd/mm/aaaa; os testes de helpContent e bi-embed passam.
* Impacto: A · Esforço: M · Risco: B
* Depende de: E040
* Status: [ ]

### E140 — Formatar o faturamento em reais no detalhe da empresa

* Onda: 9 Responsivo, textos e formatos
* Tipo: Padronização
* Problema: No detalhe da empresa o faturamento aparece cru, como "12500.5" e "987654321.55", ao lado de um ícone de cifrão.
* Usuário percebe: Dá para ler de relance se são mil ou milhões.
* Evidência: `src/components/lux/CompanyDetailModal.tsx:285`
* Mudança: Quando o valor for numérico, exibir `R$ 12.500,50` com `tabular-nums`; quando for texto livre (faixa), manter o texto. Retirar o ícone de cifrão, já dito pelo R$.
* Arquivos: `src/components/lux/CompanyDetailModal.tsx`
* Aceite: 12500.5 aparece como R$ 12.500,50; valor vazio aparece como traço.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E141 — Traduzir e acentuar os painéis do detalhe da empresa

* Onda: 9 Responsivo, textos e formatos
* Tipo: Padronização
* Problema: O detalhe da empresa abre em Sinais com títulos em inglês e sem acento: "Firmographics", "Funding", "Headcount", "Empresa-mae", "grupo economico", "Timeline", "Tech Stack", "nao tem perfil".
* Usuário percebe: A ficha do cliente usa termos conhecidos e escritos certo.
* Evidência: `src/components/lux/company-detail/FirmographicsPanel.tsx:141`, `src/components/lux/company-detail/FirmographicsPanel.tsx:150`, `src/components/lux/company-detail/FirmographicsPanel.tsx:163`, `src/components/lux/company-detail/FirmographicsPanel.tsx:261`, `src/components/lux/company-detail/tabs/SocialTab.tsx:159`, `src/components/lux/CompanyDetailModal.tsx:327` (8 linhas com "nao" sem acento em textos de tela de company-detail (grep -rnE 'nao /Nao ', sem contar teste))
* Mudança: Firmographics → Dados da empresa; Funding → Investimento recebido; Headcount → Funcionários; Empresa-mae → Empresa controladora; grupo economico → grupo econômico; Timeline → Histórico; Tech Stack → Tecnologias; nao → não; Estagio da ultima rodada → Estágio da última rodada; codigo/descricao → código/descrição.
* Arquivos: `src/components/lux/company-detail/FirmographicsPanel.tsx`, `src/components/lux/company-detail/tabs/SocialTab.tsx`, `src/components/lux/CompanyDetailModal.tsx`
* Aceite: Nenhum dos termos antigos aparece nas 8 abas; grep por 'nao ' em textos de tela da pasta retorna 0.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E142 — Ajustar os cards de intenção no celular e tirar o número repetido

* Onda: 9 Responsivo, textos e formatos
* Tipo: Ajuste
* Problema: Em Sinais de intenção a 375 px os 3 cards ficam em 3 colunas fixas e o selo de contagem vaza cerca de 4 px da borda; em toda largura o mesmo número aparece duas vezes no card.
* Usuário percebe: Cada número aparece uma vez, dentro do quadro.
* Evidência: `src/components/lux/IntentSignalsView.tsx:473`, `src/components/lux/IntentSignalsView.tsx:480`, `src/components/lux/IntentSignalsView.tsx:482`, `src/components/lux/IntentSignalsView.tsx:484`
* Mudança: Retirar o selo e manter só o número em `numero-destaque`; grade `gap-2 sm:gap-4`, card `p-3 sm:p-4`; rótulo "Alta", "Média", "Baixa" em `texto-rotulo` com caixa normal.
* Arquivos: `src/components/lux/IntentSignalsView.tsx`
* Aceite: Cada número aparece uma vez por card e nada ultrapassa a borda a 375 px com texto longo.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E040
* Status: [ ]

### E143 — Fechar o buraco dos cards e filtros de Resultados de raspagem no celular

* Onda: 9 Responsivo, textos e formatos
* Tipo: Ajuste
* Problema: Em Resultados de raspagem a 375 px 3 cards em 2 colunas deixam um vão ao lado de Pendentes, as listas têm larguras fixas de 200 e 160 px, e o primeiro registro só começa em cerca de y=623 de 812.
* Usuário percebe: No celular cabem mais registros por tela, sem buracos.
* Evidência: `src/components/lux/ScrapeResultsView.tsx:330`, `src/components/lux/ScrapeResultsView.tsx:355`, `src/components/lux/ScrapeResultsView.tsx:364`
* Mudança: Cards de `grid-cols-2 lg:grid-cols-3 gap-3` para `grid-cols-3 gap-2 sm:gap-4`; listas de `w-[200px]` e `w-[160px]` para `flex-1 min-w-[140px] sm:flex-none sm:w-[200px]`; Exportar com `w-full sm:w-auto`.
* Arquivos: `src/components/lux/ScrapeResultsView.tsx`
* Aceite: A 375 px os 3 cards ficam em uma fileira, as 2 listas dividem a largura e o primeiro registro começa até y=540.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]

### E144 — Corrigir acentos nos textos de IPC, campanhas e mensagens

* Onda: 9 Responsivo, textos e formatos
* Tipo: Correção
* Problema: Há cerca de 25 linhas visíveis sem acento em 5 arquivos, como "As empresas ja qualificadas", "organizacao ativa", "Data de inicio" e "Ola {nome}"; em Configurar IPC aparecem já na abertura, em todas as larguras.
* Usuário percebe: Os textos, inclusive o modelo de mensagem que vai ao cliente, ficam escritos certo.
* Evidência: `src/components/lux/ICPConfigView.tsx:318`, `src/components/lux/ICPConfigView.tsx:319`, `src/components/lux/ICPConfigView.tsx:343`, `src/components/lux/ICPConfigView.tsx:370`, `src/components/lux/ICPConfigView.tsx:375`, `src/components/lux/campaigns/CampaignFormFields.tsx:118` (cerca de 26 linhas em 5 arquivos (grep -nE "organizacao/criterios/historico/destinatarios/inicio/Instrucoes/Configuracoes/proprio", descontados comentários e nomes de variável))
* Mudança: "ja" → "já", "criterios" → "critérios", "organizacao" → "organização", "Ultimas" → "Últimas", "Data de inicio" → "Data de início", "comeca/so" → "começa/só", "destinatarios" → "destinatários", "Configuracoes, Seguranca" → "Configurações, Segurança", "Ola" → "Olá"; "Destino (E.164)" → "Telefone com DDI".
* Arquivos: `src/components/lux/ICPConfigView.tsx`, `src/components/lux/CampaignsView.tsx`, `src/components/lux/campaigns/CampaignFormFields.tsx`, `src/components/lux/campaigns/BulkEmailWriter.tsx`, `src/components/lux/MessageComposerDialog.tsx`
* Aceite: O grep da contagem devolve só comentários e nomes de variável; testes que conferem esses textos atualizados.
* Impacto: M · Esforço: P · Risco: B
* Depende de: —
* Status: [ ]


## Onda 10: Blindagem

### E145 — Barrar no lint tamanho de texto fora da escala

* Onda: 10 Blindagem
* Tipo: Padronização
* Problema: Nada impede que um novo `text-[10px]` entre: o ESLint não tem regra de estilo, e hoje são 906 casos.
* Usuário percebe: A melhora não se perde nas próximas entregas.
* Evidência: `eslint.config.js:21` (0 regras de estilo no lint). NÃO VERIFICADO VISUALMENTE
* Mudança: Acrescentar `no-restricted-syntax` para literal com `text-[Npx]`, `text-xl`, `text-3xl` ou maior e `font-bold`, com a mensagem apontando o papel certo.
* Arquivos: `eslint.config.js`
* Aceite: Um arquivo de teste com `text-[10px]` faz `npx eslint` falhar; `npm run lint` passa na base.
* Impacto: A · Esforço: P · Risco: B
* Depende de: E054, E051
* Status: [ ]

### E146 — Barrar no lint cor fora do tema

* Onda: 10 Blindagem
* Tipo: Padronização
* Problema: 492 cores cruas e 81 cores escritas à mão entraram sem barreira.
* Usuário percebe: Cores continuam coerentes nas 6 peles e no tema claro.
* Evidência: `eslint.config.js:21` (0 regras de cor no lint). NÃO VERIFICADO VISUALMENTE
* Mudança: `no-restricted-syntax` para paleta crua, `#rrggbb`, `hsl(` literal e `text-muted-foreground/NN`, com exceção para logo do Google e confete.
* Arquivos: `eslint.config.js`
* Aceite: Um arquivo com `bg-blue-500` faz `npx eslint` falhar; `npm run lint` passa na base.
* Impacto: A · Esforço: P · Risco: B
* Depende de: E062, E063, E049
* Status: [ ]

### E147 — Barrar no lint medida, sombra e camada escritas à mão

* Onda: 10 Blindagem
* Tipo: Padronização
* Problema: Hoje entram livremente `z-[300]`, `shadow-[…]`, `transition-all` e `rounded-3xl`.
* Usuário percebe: O acabamento não volta a divergir.
* Evidência: `eslint.config.js:21` (10 camadas, 30 sombras e 59 `transition-all` na base atual). NÃO VERIFICADO VISUALMENTE
* Mudança: `no-restricted-syntax` para `z-[`, `shadow-[`, `rounded-(xl|2xl|3xl)`, `transition-all` e `<table>` ou `<button>` crus fora de `src/components/ui`.
* Arquivos: `eslint.config.js`
* Aceite: Um arquivo com `z-[99]` faz `npx eslint` falhar; `npm run lint` passa na base.
* Impacto: M · Esforço: P · Risco: B
* Depende de: E043, E059, E058, E060, E075, E081
* Status: [ ]

### E148 — Testar o contraste dos 12 temas a cada mudança

* Onda: 10 Blindagem
* Tipo: Padronização
* Problema: Nenhum teste confere contraste: 177 de 468 combinações passaram abaixo do mínimo.
* Usuário percebe: Nenhuma pele nova sai com texto ilegível.
* Evidência: `src/index.css:24`, `package.json:18` (177 de 468 combinações abaixo do mínimo). NÃO VERIFICADO VISUALMENTE
* Mudança: Criar `src/lib/__tests__/contraste.test.ts`, que lê `src/index.css` e exige 4,5:1 em texto e 3:1 em borda de campo nos 12 temas.
* Arquivos: `src/lib/__tests__/contraste.test.ts`
* Aceite: `npx vitest run src/lib/__tests__/contraste.test.ts` passa e falha se `--warning-text` da pele clara voltar a L 42.
* Impacto: A · Esforço: P · Risco: B
* Depende de: E046, E047, E048
* Status: [ ]

### E149 — Testar rolagem lateral nas três larguras

* Onda: 10 Blindagem
* Tipo: Padronização
* Problema: Nenhum teste e2e mede estouro de tela; a auditoria achou rolagem lateral em mais de 10 telas.
* Usuário percebe: Uma tela que passa a cortar conteúdo é barrada antes de ir ao ar.
* Evidência: `playwright.config.ts:6` (0 testes de largura). NÃO VERIFICADO VISUALMENTE
* Mudança: Criar `e2e/layout-larguras.spec.ts`: para cada tela de menu em 375, 1366 e 1920 px, exige `scrollWidth <= innerWidth` e um único `h1`.
* Arquivos: `e2e/layout-larguras.spec.ts`
* Aceite: `npx playwright test layout-larguras` passa em todas as telas e falha se `TabsList` voltar a `inline-flex` sem limite.
* Impacto: A · Esforço: M · Risco: B
* Depende de: E001, E082
* Status: [ ]

### E150 — Publicar a página de referência do padrão visual

* Onda: 10 Blindagem
* Tipo: Padronização
* Problema: Não existe página que mostre os papéis de texto, cores, controles e estados.
* Usuário percebe: Quem for mexer no sistema copia o componente certo em vez de criar outro.
* Evidência: `src/App.tsx:277`, `src/components/lux/layout/nav-items.ts:114` (0 páginas de referência). NÃO VERIFICADO VISUALMENTE
* Mudança: Criar `/admin/padrao-visual` (só admin, fora do menu, com link em Plataforma) mostrando os tokens e cada componente base em todos os estados.
* Arquivos: `src/pages/PadraoVisual.tsx`, `src/App.tsx`, `src/pages/AdminPlatform.tsx`
* Aceite: A rota abre para admin e mostra os 8 papéis de texto, as cores, os 3 tamanhos de controle e vazio, erro e carregando.
* Impacto: M · Esforço: M · Risco: B
* Depende de: E064, E065, E066, E070, E072, E074, E076, E077
* Status: [ ]

## Backlog além das 150

Achados válidos, com evidência, de impacto menor. Só títulos.

- Dar largura útil ao campo de LinkedIn da empresa no celular (`src/components/lux/LushaIntelligenceView.tsx:1383`)
- Travar o tamanho da caixa de ícone do cabeçalho nas três telas (`src/components/lux/EspelhoView.tsx:130`)
- Manter selo e botão de remover inteiros na Lista de Supressão (`src/components/lux/EmailSuppressionsView.tsx:137`)
- Impedir que o painel de Configurações passe da borda direita com texto longo (`src/components/lux/SettingsView.tsx:218`)
- Mostrar erro, e não lista vazia, quando a consulta falha em 6 abas do Monitoramento (`src/components/lux/monitoring/DlqTriageView.tsx:30`)
- Quebrar em duas linhas os cabeçalhos que estouram o celular em 5 abas (`src/components/lux/monitoring/SlaCompliancePanel.tsx:68`)
- Dar rolagem própria à tabela do Monte Carlo e aos filtros do Histórico QA no celular (`src/components/lux/monitoring/MonteCarloReportPanel.tsx:111`)
- Remover do CSS as classes de efeito que ninguém usa (`src/index.css:831`)
- Tirar gradiente e brilho de texto das telas de trabalho (`src/components/lux/deals/DealCard.tsx:69`)
- Unificar a barra de progresso em 8 px (`src/components/ui/progress.tsx:12`)
- Compactar os indicadores de Automações para mostrar mais empresas (`src/components/lux/automations/AutomationKpiCards.tsx:32`)
- Igualar a altura e enxugar o texto dos cartões de indicador (`src/components/lux/StatsGrid.tsx:195`)
- Tirar o vazio e o corte de texto dos atalhos do Dashboard (`src/components/lux/QuickActions.tsx:60`)
- Manter o valor ao lado do provedor no cartão de custo (`src/components/lux/EnrichmentCostPanel.tsx:123`)
- Zerar a barra do funil quando não há empresas (`src/components/lux/EnrichmentFunnel.tsx:88`)
- Fazer o período do Dashboard parecer informação e não botão (`src/components/lux/DashboardView.tsx:260`)
- Liberar largura para o nome no card de stakeholder (`src/components/lux/stakeholders/StakeholderCard.tsx:84`)
- Compactar a lista de convites da tela Workspaces (`src/components/lux/organizations/InviteSection.tsx:163`)
- Colocar o botão Buscar Decisores no fim do formulário por domínio (`src/components/lux/LushaIntelligenceView.tsx:1312`)
- Fechar o buraco na grade de departamentos do Oráculo (`src/components/lux/LushaIntelligenceView.tsx:1967`)
- Equilibrar as colunas de Automações e de custo no Dashboard (`src/components/lux/DashboardView.tsx:180`)
- Ajustar a altura da tabela de empresas do Dashboard ao conteúdo (`src/components/lux/CompanyTable.tsx:65`)
- Fechar o buraco da grade na aba Dados & Enriquecimento (`src/components/lux/analytics/DataEnrichmentTab.tsx:25`)
- Corrigir os cartões de execução: altura, ícone encolhido e relógio girando (`src/pages/Monitoring.tsx:721`)
- Tirar a paginação de dentro da grade de execuções (`src/pages/Monitoring.tsx:712`)
- Paginar tarefas e falhas da Fila de Scraping e mostrar o erro inteiro (`src/components/lux/monitoring/ScrapeQueuePanel.tsx:24`)
- Alinhar o botão de demonstração e o rodapé da tela de entrada (`src/pages/Login.tsx:52`)
- Manter o fechar visível e o botão no tamanho certo em Novidades (`src/components/lux/ChangelogDialog.tsx:42`)
- Subir o mapa e deixar a legenda sempre visível (`src/components/lux/CompaniesMapView.tsx:45`)
- Traduzir e hierarquizar o rastreio da campanha (`src/components/lux/campaigns/CampaignTrackingDrawer.tsx:259`)
- Limpar e nomear os cartões de critério do IPC (`src/components/lux/ICPConfigView.tsx:407`)
- Ajustar altura, campo e datas da conversa do Agente IA (`src/components/lux/AIAgentView.tsx:35`)
- Trocar a classe glass-card sem estilo por um cartão de verdade (`src/components/lux/EmailSuppressionsView.tsx:66`)
- Ajustar os dois cartões da API do Google na tela de raspagem (`src/components/lux/PlacesApiNewToggle.tsx:80`)
- Unificar a barra de busca e dar nome ao campo (`src/components/lux/CompanyFilters.tsx:216`)
- Unificar a paginação (`src/components/lux/CompanyPagination.tsx:34`)
- Ligar a cor dos indicadores do Status do Sistema ao valor medido (`src/components/lux/monitoring/MonitoringView.tsx:155`)
- Mostrar o nome "Fila morta (DLQ)" inteiro no Status do Sistema (`src/components/lux/monitoring/MonitoringView.tsx:292`)
- Eliminar o vão abaixo do gráfico de latência no Status do Sistema (`src/components/lux/monitoring/MonitoringView.tsx:196`)
- Mostrar só os 5 alertas mais recentes em Violações de Organização (`src/components/lux/OrgViolationsView.tsx:186`)
- Alinhar a tabela Próxima melhor ação e reduzir a altura das linhas (`src/components/lux/settings/NextBestActionPanel.tsx:134`)
- Trocar o selo fixo "Conectado" e os emojis em Configurações > Integrações (`src/components/lux/SettingsView.tsx:51`)
- Trocar a chave pública truncada por um botão Copiar em API & Chaves (`src/components/lux/SettingsView.tsx:474`)
- Traduzir a tela administrativa de empresas e dar saída ao erro (`src/pages/AdminCompanies.tsx:107`)
- Juntar os formatadores repetidos num lugar só (`src/lib/money.ts:41`)
- Unificar o cartão de indicador (`src/components/lux/StatsGrid.tsx:168`)
- Trocar as falsas abas de Fornecedores pelo componente de abas (`src/components/lux/EspelhoView.tsx:220`)
- Compactar a lista de falhas do Enriquecimento por CNPJ (`src/pages/CnpjSettingsPage.tsx:173`)
- Encolher o botão Voltar ao app para a largura do texto (`src/pages/Monitoring.tsx:367`)
- Acertar o eixo e a legenda do gráfico de piores cenários da Resiliência (`src/components/lux/monitoring/ResilienceReport.tsx:194`)
- Reorganizar o formulário do Web Scrape em uma linha de ações (`src/components/lux/monitoring/WebScrapeView.tsx:86`)
- Unificar o tamanho do título principal dos painéis do Monitoramento (`src/components/lux/monitoring/SlaCompliancePanel.tsx:70`)
- Igualar a altura dos controles lado a lado na raspagem e no teto de créditos (`src/components/lux/GmapsScraperView.tsx:182`)
- Pôr o rótulo Papel acima do campo em Administração da plataforma (`src/components/lux/admin/PapeisGlobaisCard.tsx:120`)
- Remover a margem dobrada da Lixeira e de Violações de Organização (`src/components/lux/RecycleBinView.tsx:136`)
- Padronizar datas, legendas e referências dos gráficos de SLA, QA e Disjuntores (`src/components/lux/monitoring/SlaTrendChart.tsx:94`)
- Evitar que o ponto final do minigráfico de latência vire uma elipse (`src/components/lux/monitoring/LatencySparkline.tsx:80`)
- Juntar os dois avisos vazios do Simulador de Falhas (`src/components/lux/monitoring/ResilienceSimulatorPanel.tsx:83`)
- Fechar a linha de filtros da Trilha de Auditoria e clarear os identificadores (`src/components/lux/monitoring/AuditTrailPanel.tsx:105`)
- Distinguir falha de lista vazia nas abas Metas, NPS e Ranking (`src/components/lux/analytics/GoalsTab.tsx:124`)
- Mostrar erro e carregamento nas listas de chaves, webhooks e contas de e-mail (`src/components/lux/integrations/ApiKeysPanel.tsx:21`)
- Avisar falha de leitura na Lixeira e nos Alertas de violação (`src/components/lux/RecycleBinView.tsx:43`)
- Citar o nome do item nas confirmações genéricas (`src/components/lux/ScrapeResultsView.tsx:551`)
- Trocar a caixa de confirmação do navegador pela do sistema (`src/components/lux/settings/AuditLogStreamPanel.tsx:194`)
- Desligar as animações decorativas que nunca param (`src/components/lux/layout/Sidebar.tsx:105`)
- Oferecer nova tentativa quando uma tela não carrega (`src/components/lux/FalhaDaTela.tsx:28`)
- Manter cabeçalho e filtros de Empresas ao carregar e no erro (`src/components/lux/CompaniesView.tsx:554`)
- Pedir confirmação e trocar a janela do navegador em Metas, NPS e Relatórios agendados (`src/components/lux/analytics/GoalsTab.tsx:96`)
- Pedir confirmação ao excluir time, suspender membro, rotacionar token e restaurar permissões (`src/components/lux/organizations/TeamsSection.tsx:298`)
- Separar "falhou" de "sem dados" no Status do Sistema (`src/components/lux/monitoring/MonitoringView.tsx:73`)
- Trocar o 0 por traço enquanto os indicadores de Status carregam ou falham (`src/components/lux/monitoring/AutomationStatusPanel.tsx:174`)
- Pedir confirmação antes de expurgar, reprocessar em massa e ligar falhas em produção (`src/components/lux/monitoring/ScrapeQueuePanel.tsx:191`)
- Não exibir zeros nos indicadores da raspagem quando a leitura falha (`src/components/lux/GmapsScraperView.tsx:275`)
- Dar uma ação aos estados vazios da raspagem e da supressão (`src/components/lux/GmapsScraperView.tsx:487`)
- Mostrar o erro de senha no campo e bloquear Salvar em Configurações (`src/components/lux/SettingsView.tsx:138`)
- Trocar os giradores por esqueleto nas listas do grupo (`src/components/lux/EmailSuppressionsView.tsx:96`)
- Dizer o motivo real quando a aba Saúde do Banco falha (`src/components/lux/monitoring/DbHealthDashboard.tsx:73`)
- Desenhar o carregamento de Recuperação & DR no formato da tela (`src/components/lux/monitoring/SystemRecoveryPanel.tsx:256`)
- Ligar cada rótulo ao seu campo em campanha, workflow e novo negócio (`src/components/automation/WorkflowEditor.tsx:131`)
- Nomear os botões que mostram só ícone (`src/components/lux/CampaignsView.tsx:579`)
- Deixar um único título principal por página (`src/components/lux/layout/Sidebar.tsx:115`)
- Deixar visível e nomeado o botão de dispensar notificação (`src/components/lux/NotificationsPanel.tsx:326`)
- Aumentar e nomear os controles do cabeçalho e da barra inferior (`src/components/lux/layout/Header.tsx:98`)
- Tornar seleção, favorito e chips de Empresas acessíveis por teclado (`src/components/lux/companies/CompanyTableRow.tsx:73`)
- Permitir abrir e mover negócios pelo teclado (`src/components/lux/deals/DealCard.tsx:56`)
- Aumentar e nomear os controles do editor avançado de workflow (`src/components/automation/WorkflowEditor.tsx:535`)
- Levar a barra de 30 abas a uma linha rolável no celular (`src/pages/Monitoring.tsx:532`)
- Mostrar busca, filtros, Exportar e Sincronizar só na aba Execuções (`src/pages/Monitoring.tsx:383`)
- Nomear campos, interruptores e botões sem rótulo (`src/components/lux/GmapsScraperView.tsx:199`)
- Permitir ler por inteiro nomes e erros cortados (`src/components/lux/automations/CompanyAutomationTable.tsx:60`)
- Permitir abrir itens de Automações, Atividades e Notificações pelo teclado (`src/components/lux/AutomationsList.tsx:147`)
- Dar nome acessível às chaves e aos botões de ícone de Configurações (`src/components/lux/SettingsView.tsx:383`)
- Dar nome aos controles sem rótulo do Monitoramento (`src/pages/Monitoring.tsx:383`)
- Tornar as dicas de Estágio e Score acessíveis sem mouse (`src/components/lux/CompaniesView.tsx:662`)
- Subir a barra de salvar do IPC acima do menu do celular (`src/components/lux/StickySaveBar.tsx:30`)
- Chamar a nota de "Score IPC" em todas as telas (`src/components/lux/CompaniesView.tsx:667`)
- Padronizar data e tempo relativo (`src/components/lux/deals/DealCard.tsx:101`)
- Recolher os filtros de Stakeholders no celular (`src/components/lux/StakeholderFinderView.tsx:402`)
- Unificar nomes de tela, de fonte e contagens de Empresas e contatos (`src/components/lux/CompaniesView.tsx:561`)
- Trocar jargão técnico por português nas telas de captura (`src/components/lux/GmapsScraperView.tsx:175`)
- Escrever o plural certo no lugar de "(s)" (`src/components/lux/companies/LifecycleFunnel.tsx:52`)
- Mostrar porcentagem e decimal com vírgula (`src/components/lux/AnalyticsView.tsx:88`)
- Usar um só nome para cada tela nos atalhos, no menu e nos selos (`src/components/lux/QuickActions.tsx:27`)
- Dar largura ao texto dos itens da Lixeira no celular (`src/components/lux/RecycleBinView.tsx:94`)
- Pôr os 4 indicadores do Analytics em duas colunas no celular (`src/components/lux/AnalyticsView.tsx:113`)
- Unificar datas, valores, plurais e acentos nas telas de captura (`src/components/lux/EspelhoView.tsx:50`)
- Acentuar os textos sem acento de Analytics, Configurações, Integrações e Workspaces (`src/components/lux/settings/PiiMaskingPanel.tsx:56`)
- Acentuar os textos de Incidentes, Erros do Cliente, Instagram e Chaos (`src/components/lux/monitoring/IncidentsPanel.tsx:90`)
- Traduzir estados e nomes técnicos crus do Monitoramento (`src/components/lux/monitoring/AutomationStatusPanel.tsx:329`)
- Adotar um só nome para a fila de falhas definitivas e para a raspagem (`src/components/lux/monitoring/AutomationStatusPanel.tsx:219`)
- Formatar porcentagens e durações do Monitoramento em pt-BR (`src/components/lux/monitoring/ApiLatencyPanel.tsx:30`)
- Repor os acentos nos botões de paginação (`src/components/lux/CompanyPagination.tsx:34`)
- Usar maiúscula só na primeira palavra de títulos e botões (`src/components/lux/CampaignsView.tsx:360`)
- Conter os botões de exportação do RLS Discovery no celular (`src/components/lux/settings/RLSDiscoveryView.tsx:356`)

## Propostas além do refinamento

Mudam estrutura, fluxo ou identidade. Só títulos, para decisão sua.

- Transformar o detalhe da empresa em página própria, com endereço que pode ser compartilhado
- Trocar a tabela de Empresas por cartões no celular
- Unir o funil e a faceta Ciclo de vida em um só controle em Empresas
- Permitir converter vários resultados de raspagem em empresas de uma vez
- Juntar Mapa de Empresas e Empresas em uma tela com alternância entre lista e mapa
- Agrupar as 8 abas do detalhe da empresa em 4 ou 5
- Oferecer modelo de planilha e área de soltar arquivo na importação CSV
- Mover Resultados de raspagem para dentro do Google Maps no menu
- Unificar as duas buscas do Oráculo em um único formulário
- Mostrar os resultados do Oráculo logo abaixo da busca que os gerou
- Resumir a última sincronização do Espelho em uma linha com detalhe ao abrir
- Levar Enriquecimento por CNPJ para dentro do layout do app, com menu lateral
- Guardar a aba ativa de Automações no endereço da página
- Mover o editor de preço por chamada do Dashboard para Configurações
- Mostrar os indicadores antes dos atalhos no Dashboard
- Agrupar os itens administrativos do menu lateral em uma única entrada
- Mostrar o nome do workspace e de quem convidou na tela de convite
- Permitir escolher o período do Dashboard (7, 30 ou 90 dias)
- Exibir os símbolos de tecla conforme o sistema (Ctrl no Windows, Command no Mac)
- Esconder a janela de atalhos de teclado em telas de toque
- Agrupar as ações secundárias da campanha num menu "Mais ações"
- Oferecer visão em lista compacta do Pipeline, além do quadro
- Criar campanha em etapas (dados, sequência, revisão) numa página própria
- Tirar os 4 indicadores do topo de Workflows e Campanhas e resumir em uma linha
- Adicionar busca e filtro por situação em Workflows e Campanhas
- Sugerir perguntas prontas clicáveis na conversa vazia do Agente IA
- Separar conversas do Agente IA por assunto, com histórico
- Tirar os painéis técnicos de administrador (RLS, restos de empresa, mascaramento, aquecimento de domínio, lead score, próxima melhor ação) da aba Conta de Configurações
- Mover notificações push, canais de mensagem e stream de auditoria para fora da aba Segurança
- Refletir a aba aberta de Configurações, Integrações e Analytics no endereço da página
- Unir as visões repetidas do mesmo funil no Analytics em uma só
- Dividir a tela Workspaces em abas: Membros, Convites, Times, Permissões e Histórico
- Trocar as 12 abas da Lixeira por um filtro de tipo com contagem em lista única
- Pôr o registro de violações antes da configuração de alertas em Violações de Organização
- Remover o cartão Distribuição Geográfica de Tráfego do Status do Sistema, que só leva ao mapa de empresas
- Unir RLS Discovery e Cobertura do Registry RLS, que mostram a mesma lista em duas telas
- Conceder papel de plataforma buscando por e-mail em vez de digitar o ID do usuário
- Criar regra de lint que recuse botão de ícone sem nome e campo sem rótulo
- Criar um dicionário único de rótulos para origem, status, papel e evento
- Agrupar as 30 abas do Monitoramento técnico por assunto
- Salvar conjuntos de filtros com nome e compartilhar por link
- Oferecer desfazer por alguns segundos nas exclusões que vão para a Lixeira
- Agrupar as 30 abas do Monitoramento em 5 ou 6 seções (Visão geral, Filas e falhas, Banco, APIs e provedores, Políticas e simulação, Auditoria)
- Unir Triagem DLQ, DLQ Replay e a parte de falhas da Fila de Scraping em uma única tela de falhas definitivas
- Unir Monte Carlo e Resiliência em um só relatório
- Unir Latência e Latência Motor com um filtro de rota
- Abrir o Monitoramento dentro do layout com menu lateral, sem o botão Voltar ao app
- Separar os leads do Instagram do painel técnico e levá-los para a área de prospecção
- Dividir a aba SLA em Conformidade, Recomendações e Histórico
