# Auditoria de código órfão em `src/` (2026-12-14)

> Documento de decisão para o dono. Linguagem de negócio; detalhe técnico só nas colunas de evidência.
> Lista completa, item a item: [`itens.csv`](./itens.csv) (394 linhas, uma por item).
> **Desatualizado:** os 3 itens "A LIGAR" e o deploy travado já foram resolvidos — estado atual em [`../2026-12-23/`](../2026-12-23/README.md).

**394 itens órfãos. 5 são funcionalidades perdidas (A): 2 já foram ligadas no código e esperam deploy; 3 ainda faltam ligar.** Os outros 389 não pedem ação de produto: 12 são duplicatas de algo que já funciona (B), 11 são código morto (C) e 366 são intencionais (D: tipos, código gerado, auxiliares de teste, cópias da edge).

## O que mais pesa no negócio

1. **Deploy de produção travado agora.** Desde **14/12 às 00:05 UTC** todo deploy do `promo-lux-v2` sai `BLOCKED` na Vercel, de todos os agentes. Produção está **fora do ar** (`https://promo-lux-v2.vercel.app/monitoring` responde `503 DEPLOYMENT_PAUSED`, conferido às 02:28 UTC). O último deploy de produção pronto é o `31e297d` (PR #625, criado às 00:01 UTC de 14/12); nada mergeado depois disso chegou ao ar, incluindo as duas funcionalidades ligadas nesta auditoria. **A causa não é código nem configuração do projeto:** o registro da conta Vercel às 00:05:41 UTC diz que o sistema pausou o projeto porque a equipe `promo-brindes-2027` atingiu o **teto de gastos** (spend management). No ciclo que começou em 09/12 foram cobrados US$ 34,71, dos quais US$ 28,99 (84%) em minutos de build. Em 24 h, o `promo-lux-v2` gerou 262 deploys (232 prévias de branches). Subir o teto é decisão de custo e só o dono faz (Vercel → Settings → Billing → Spend Management). A PR [#635](https://github.com/adm01-debug/Promo_Lux_V2/pull/635) corta as prévias automáticas das branches de agentes e está aberta esperando aprovação (infra/custo).
2. **3 funcionalidades prontas e nunca ligadas** (seção 3): o botão "Tentar novamente" depois de erro de troca de organização, a validação do e-mail em "Esqueci a senha" e a exibição dos gatilhos de cada workflow para quem só consulta. As três são pequenas e só de tela; nenhuma pede banco, segredo ou custo.
3. **12 duplicatas (B):** cada uma tem uma versão viva fazendo o mesmo trabalho (seção 4). Não quebram nada, mas confundem quem mexe no código e algumas já divergiram da versão viva (ex.: `DEFAULT_BREAKER` com limites diferentes de `DEFAULT_BREAKER_SIM`). Pela regra desta auditoria, **não foram apagadas**.
4. **11 itens de código morto (C):** sem uso e sem propósito atual (seção 5). Também **não foram apagados**.

## 1. Placar

### Por categoria

| Categoria                     | O que significa                                               |   Itens | Ação                                   |
| ----------------------------- | ------------------------------------------------------------- | ------: | -------------------------------------- |
| **A — Feature perdida**       | feita para uma tela e nunca ligada                            |   **5** | ligar (2 ligadas no código, 3 a ligar) |
| **B — Duplicata/substituído** | existe versão viva fazendo o mesmo                            |  **12** | só relatório                           |
| **C — Morto**                 | sem uso e sem propósito atual                                 |  **11** | só relatório                           |
| **D — Intencional**           | tipos, gerado, auxiliar de teste, cópia da edge, rota técnica | **366** | nenhuma                                |
| **Total**                     |                                                               | **394** |                                        |

### Por tipo de item

| Tipo                  |   A |   B |   C |   D |   Total |
| --------------------- | --: | --: | --: | --: | ------: |
| arquivo órfão         |   · |   1 |   1 |   8 |  **10** |
| função/tipo exportado |   5 |  11 |  10 | 355 | **381** |
| rota sem link         |   · |   · |   · |   3 |   **3** |

As 381 funções/tipos exportados são 166 valores (funções, hooks, componentes, constantes), 207 tipos TypeScript e 8 exports duplicados (o mesmo componente exportado com nome e como `default`).

### Por pasta

| Pasta               |   A |   B |   C |   D |   Total |
| ------------------- | --: | --: | --: | --: | ------: |
| `src/lib/`          |   3 |   2 |   5 | 137 | **147** |
| `src/hooks/`        |   2 |   5 |   3 | 131 | **141** |
| `src/components/`   |   · |   4 |   3 |  82 |  **89** |
| `src/integrations/` |   · |   1 |   · |   9 |  **10** |
| `src/contexts/`     |   · |   · |   · |   3 |   **3** |
| `src/App.tsx`       |   · |   · |   · |   3 |   **3** |
| `src/vite-env.d.ts` |   · |   · |   · |   1 |   **1** |

A tabela por arquivo/subpasta (113 linhas) está no apêndice A.

## 2. Números da varredura

| Medida                                         | Início (`2997019`) |                           Final (`ea38ce1`) |
| ---------------------------------------------- | -----------------: | ------------------------------------------: |
| Arquivos `.ts/.tsx` em `src/`                  |                696 |                                         704 |
| Arquivos de teste                              |                193 |                                         196 |
| Alcançáveis a partir de `src/main.tsx`         |                493 |                                         498 |
| Inalcançáveis                                  |                203 |                206 (196 testes + 10 órfãos) |
| **Arquivos órfãos (fora testes)**              |             **10** |                          **10** (os mesmos) |
| Arquivos com export sem uso em produção (knip) |                  — |                                         163 |
| Exports sem uso em produção (knip)             |                  — | 379 (166 valores, 207 tipos, 8 duplicados)… |

… mais as 2 funções A que estavam sem uso no início e foram ligadas (`useCircuitBreakerSnapshots`, `useWebScrapeExtract`): 379 + 2 = 381 linhas de função/tipo no CSV. Prova de que nenhum arquivo novo das PRs ficou órfão: 498 alcançáveis + 10 órfãos = 704 − 196 testes.

## 3. Funcionalidades perdidas (A)

| ID    | Função                       | Onde                                       | Impacto no negócio                                                                                                                                                            | Destino                                                                                                                                                                                                         |
| ----- | ---------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-014 | `runWithOrgRetry`            | `src/lib/orgErrorHandler.ts:115`           | Quando a gravação falha por troca de organização, o vendedor não recebe o botão 'Tentar novamente' que foi construído para isso e precisa refazer a edição à mão.             | A LIGAR — Envolver as gravações em tabelas da org com runWithOrgRetry, começando por src/components/lux/EditCompanyDialog.tsx:299 (db.from("companies").update), que já trata o erro com handleOrgError em :190 |
| S-092 | `ResetEmailInput`            | `src/lib/schemas/auth.ts:55`               | Na tela de 'esqueci a senha', um email digitado errado vai direto para o servidor sem aviso amigável; a validação já pronta nunca foi ligada.                                 | A LIGAR — src/hooks/useLoginForm.ts:157 (handleForgotPassword): validar com resetEmailSchema.safeParse({ email: resetEmail }) e mostrar o erro no ForgotPasswordOverlay                                         |
| S-224 | `rotuloDoGatilho`            | `src/lib/workflows/eventos.ts:105`         | Quem só consulta os workflows não vê quais eventos disparam cada automação. O texto pronto para mostrar isso já existe e falta exibi-lo no card, como já se faz com a agenda. | A LIGAR — src/components/lux/workflows/WorkflowCard.tsx:199: adicionar ramo só leitura (como o da Agenda em :190), com chips de rotuloDoGatilho(g) para cada g em `gatilhos` quando canEdit for falso           |
| S-380 | `useCircuitBreakerSnapshots` | `src/hooks/useCircuitBreakerAlerts.ts:102` | Histórico de quedas dos serviços externos já coletado a cada 5 min e invisível para o admin.                                                                                  | LIGADO no código — PR #630 (f6e2d6b); deploy BLOQUEADO (teto de gastos Vercel)                                                                                                                                  |
| S-381 | `useWebScrapeExtract`        | `src/hooks/useWebScrape.ts:169`            | Extração de dados estruturados de páginas raspadas pronta no servidor e sem botão na tela.                                                                                    | LIGADO no código — PR #631 (ea38ce1) + flag PR #634 (d4e0f90); deploy BLOQUEADO (teto de gastos Vercel)                                                                                                         |

### S-014 — `runWithOrgRetry` (`src/lib/orgErrorHandler.ts:115`)

- **O que é:** helper nunca ligado.
- **Impacto no negócio:** Quando a gravação falha por troca de organização, o vendedor não recebe o botão 'Tentar novamente' que foi construído para isso e precisa refazer a edição à mão.
- **Evidência:** na verdade é feature perdida (A), não D. As duas ocorrências 'own' (src/lib/orgErrorHandler.ts:96 e :113) são só comentários (JSDoc e exemplo de uso). Nenhum arquivo de produção chama a função; ela só aparece em src/lib/**tests**/orgErrorHandler.test.ts. Por isso `lastOperation` (:103) nunca recebe valor em produção, e o ramo `lastOperation ? {label:"Tentar novamente", onClick: refreshOrgAndRetry}` (:566-571) nunca roda. O toast de OrgMismatchError sempre cai em 'Ir para a lista' ou 'Selecionar organização'. Origem: fabfd8b 2026-12-02 (#373). Não há menção em docs/.
- **Destino:** A LIGAR — Envolver as gravações em tabelas da org com runWithOrgRetry, começando por src/components/lux/EditCompanyDialog.tsx:299 (db.from("companies").update), que já trata o erro com handleOrgError em :190

### S-092 — `ResetEmailInput` (`src/lib/schemas/auth.ts:55`)

- **O que é:** schema nunca ligado.
- **Impacto no negócio:** Na tela de 'esqueci a senha', um email digitado errado vai direto para o servidor sem aviso amigável; a validação já pronta nunca foi ligada.
- **Evidência:** o 'NÃO VERIFICADO' foi resolvido. O schema base também está morto: grep -rnw resetEmailSchema só acha src/lib/schemas/auth.ts:31 (declaração) e :55 (este tipo), e os únicos imports de 'schemas/auth' são useLoginForm.ts:5 (loginSchema, signupSchema) e ResetPassword.tsx:9 (newPasswordSchema). O fluxo 'esqueci a senha' em src/hooks/useLoginForm.ts:154-162 (handleForgotPassword) só faz 'resetEmail.trim()' e 'if (!trimmed) return' antes de chamar supabase.auth.resetPasswordForEmail: não valida o formato do email. O resetEmailSchema (auth.ts:31-37, com mensagens 'O email é obrigatório.' e 'Formato de email inválido.') foi feito para esse ponto e nunca foi ligado, ao contrário dos schemas de login e cadastro, ligados no mesmo hook (:98, :124).
- **Destino:** A LIGAR — src/hooks/useLoginForm.ts:157 (handleForgotPassword): validar com resetEmailSchema.safeParse({ email: resetEmail }) e mostrar o erro no ForgotPasswordOverlay

### S-224 — `rotuloDoGatilho` (`src/lib/workflows/eventos.ts:105`)

- **O que é:** helper de UI nunca ligado.
- **Impacto no negócio:** Quem só consulta os workflows não vê quais eventos disparam cada automação. O texto pronto para mostrar isso já existe e falta exibi-lo no card, como já se faz com a agenda.
- **Evidência:** Confirmado e reforçado. eventos.ts:105-112 monta `${titulo} · ${rotulo}`. Só os testes o usam (src/lib/workflows/**tests**/eventos.test.ts:10, :41-53). WorkflowCard.tsx:9-19 importa ROTULOS_DE_EVENTO, FILTROS_DE_EVENTO, gatilhosDoWorkflow e outros, mas não rotuloDoGatilho. A seção 'Disparar quando' só renderiza com `canEdit && onUpdateTriggers` (WorkflowCard.tsx:199) e não tem ramo `else`. A Agenda, logo acima, tem esse padrão: um Select quando `canEdit && onUpdateSchedule` (:172) e, no ramo só leitura, `<span>{rotuloDaAgenda(agenda)}</span>` (:190). Falta o equivalente só leitura para gatilhos, que é o que rotuloDoGatilho entregaria. WorkflowsView.tsx:351 passa `canEdit={canEdit}`, então quem não tem permissão de editar cai nesse buraco. Origem: 529516b 2026-12-13 (#612, item E3). Sem menção em docs/.
- **Destino:** A LIGAR — src/components/lux/workflows/WorkflowCard.tsx:199: adicionar ramo só leitura (como o da Agenda em :190), com chips de rotuloDoGatilho(g) para cada g em `gatilhos` quando canEdit for falso

### S-380 — `useCircuitBreakerSnapshots` (`src/hooks/useCircuitBreakerAlerts.ts:102`)

- **O que é:** hook nunca ligado (resolvido nesta auditoria).
- **Impacto no negócio:** Histórico de quedas dos serviços externos já coletado a cada 5 min e invisível para o admin.
- **Evidência:** tabela circuit_breaker_snapshots ~47,6k linhas coletadas a cada 5 min (contexto/supabase/stats.md:23), RLS admin (policies.md:71), docs/DATA_DICTIONARY.md:146 'Histórico ... dos disjuntores'; nenhuma tela lê
- **Destino:** LIGADO no código — PR #630 (f6e2d6b); deploy BLOQUEADO (teto de gastos Vercel)

### S-381 — `useWebScrapeExtract` (`src/hooks/useWebScrape.ts:169`)

- **O que é:** hook nunca ligado (resolvido nesta auditoria).
- **Impacto no negócio:** Extração de dados estruturados de páginas raspadas pronta no servidor e sem botão na tela.
- **Evidência:** edge supabase/functions/web-scrape-extract existe; docs/AUDITORIA_FIRECRAWL.md:209 marca G2 pronto; nenhum botão chama
- **Destino:** LIGADO no código — PR #631 (ea38ce1) + flag PR #634 (d4e0f90); deploy BLOQUEADO (teto de gastos Vercel)

### Onde as duas ligadas entraram

- **Histórico dos disjuntores** — PR [#630](https://github.com/adm01-debug/Promo_Lux_V2/pull/630) (`f6e2d6b`). Menu Monitoramento (`src/components/lux/layout/nav-items.ts:117`, só administradores), rota `src/App.tsx:246`, painel na aba Disjuntores (`src/pages/Monitoring.tsx:33` e `:698`), hook chamado em `src/components/lux/monitoring/CircuitBreakerHistoryCard.tsx:31,69`. Deploy `dpl_Edksnh88ewPeSnhcBE4gj2d9er6q`: **BLOCKED**.
- **Extração de dados com IA** — PRs [#631](https://github.com/adm01-debug/Promo_Lux_V2/pull/631) (`ea38ce1`, a tela) e [#634](https://github.com/adm01-debug/Promo_Lux_V2/pull/634) (`d4e0f90`, liga a flag `web_scrape_extract_enabled`, custo de IA aprovado pelo dono em 14/12). Painel no detalhe de tarefa concluída do motor web (`src/components/lux/monitoring/WebScrapeView.tsx:21` e `:305`; tela em `src/pages/Monitoring.tsx:46` e `:750`), hook chamado em `src/components/lux/monitoring/WebScrapeExtractPanel.tsx:8,23`. O Supabase concluiu o processamento da migração na `main` com sucesso às 02:12:25 UTC. Deploy `dpl_8Lqxi1ubWG9rVhr8xKwfaJmcKjr7`: **BLOCKED**.
- Rodado de verdade na `main` `ea38ce1`: testes dos dois painéis 12/12 passaram (`npx vitest run …CircuitBreakerHistoryCard.test.tsx …WebScrapeExtractPanel.test.tsx`); build de produção local (`vite build`) sem erro, com o painel de IA, a chamada `web-scrape-extract` e a leitura de `circuit_breaker_snapshots` presentes no pacote `Monitoring-*.js`.

## 4. Duplicatas e substituídos (B)

| ID    | Função/arquivo          | Onde                                                         | Versão viva que faz o mesmo                                                                                                                                          | Impacto                                                                                                                                                             |
| ----- | ----------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-09  | `(arquivo inteiro)`     | `src/integrations/lovable/index.ts`                          | src/hooks/useLoginForm.ts:77                                                                                                                                         | Login antigo da Lovable; o login real usa o Supabase direto.                                                                                                        |
| S-064 | `useRecentCompanies`    | `src/hooks/useDashboardData.ts:156`                          | src/components/lux/CompanyTable.tsx:54 (useVirtualCompanies em src/hooks/useVirtualCompanies.ts:23-26)                                                               | O painel já lista as empresas mais recentes por outro caminho; esta versão antiga não aparece em tela nenhuma.                                                      |
| S-066 | `dlqCategoryRetryable`  | `src/lib/dlq/classify.ts:67`                                 | src/lib/dlq/classify.ts:42 (classifyDlqReason().retryable, consumido em src/hooks/useDlqItems.ts:41)                                                                 | A tela de falhas já mostra se o item pode ser reenviado; esta função é um segundo caminho que ninguém usa.                                                          |
| S-086 | `TIER_LABEL`            | `src/hooks/useLeadScores.ts:17`                              | src/components/lux/stakeholders/StakeholderCard.tsx:40 (TIER_BADGE)                                                                                                  | Os rótulos Quente/Morno/Frio já aparecem na tela por outra cópia; esta não é usada.                                                                                 |
| S-094 | `isLostStage`           | `src/hooks/useLostReasons.ts:124`                            | src/components/lux/DealsView.tsx:102; src/components/lux/deals/DealDetailDrawer.tsx:46                                                                               | Nenhum efeito para o usuário: as telas de negócios já reconhecem o negócio perdido por conta própria, e esta função repetida não é chamada.                         |
| S-105 | `useMembershipAuditLog` | `src/hooks/useMembershipAuditLog.ts:69`                      | src/hooks/useMembershipAuditLog.ts:144 (useMembershipAuditLogPaged), usado em src/components/lux/organizations/MembershipAuditLog.tsx:69                             | Nenhum: o histórico de membros da organização já usa a versão com páginas; esta versão antiga não aparece em tela nenhuma.                                          |
| S-115 | `DEFAULT_BREAKER`       | `src/lib/resilience/simulator.ts:60`                         | src/lib/resilience/simulator.ts:139 (DEFAULT_BREAKER_SIM), usado em src/hooks/useResilienceSimulator.ts:52                                                           | Nenhum efeito hoje, mas esta constante antiga traz um limite (5 falhas) diferente do que o simulador usa de fato (3) e pode confundir quem for ajustar o disjuntor. |
| S-202 | `VIEW_ICONS`            | `src/components/lux/command-palette/commandPaletteData.ts:9` | src/components/lux/command-palette/commandPaletteData.ts:70-74 (array `sections` com ícone por item); src/components/lux/CommandPalette.tsx:197 (recentes com Clock) | Nenhum efeito para o usuário: é uma segunda tabela de ícones que ninguém lê, porque a paleta de comandos já define os ícones em outro lugar.                        |
| S-206 | `TableSkeleton`         | `src/components/lux/ViewSkeleton.tsx:7`                      | src/components/lux/skeletons/SkeletonPrimitives (TableRowSkeleton), usado em src/components/lux/skeletons/ViewSkeletons.tsx:21 e :137                                | Nenhum efeito visível: é um apelido para um componente de carregamento que as telas já usam pelo nome original.                                                     |
| S-222 | `ActionFeedback`        | `src/components/lux/StepProgress.tsx:74`                     | src/App.tsx:358-359 (Toaster/Sonner globais); uso em src/components/lux/CommandPalette.tsx:101                                                                       | Nenhum efeito: é um terceiro jeito de mostrar 'ação concluída' que nunca foi usado, porque o sistema já mostra esses avisos de outra forma.                         |
| S-257 | `staleCronNames`        | `src/components/lux/monitoring/cronFreshness.ts:106`         | src/components/lux/monitoring/SystemRecoveryPanel.tsx:211                                                                                                            | O painel de monitoramento já mostra quantos agendamentos estão atrasados; a função que listaria os nomes deles ficou sem uso.                                       |
| S-275 | `DeliveryStatus`        | `src/hooks/useCampaignMessages.ts:4`                         | src/components/lux/campaigns/CampaignMessagesDrawer.tsx:22-28                                                                                                        | Não afeta o usuário: é uma definição de status de envio sem uso, que nem inclui o status "needs_review" que o sistema grava.                                        |

## 5. Código morto (C)

| ID    | Função/arquivo              | Onde                                                      | Tipo                                    | Impacto                                                                                                                                                      |
| ----- | --------------------------- | --------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F-10  | `(arquivo inteiro)`         | `src/lib/constants.ts`                                    | constantes sem uso                      | Constantes de orçamento de bundle e configuração nunca usadas.                                                                                               |
| S-013 | `MotionSection`             | `src/components/lux/PageTransition.tsx:57`                | componente de animação sem uso          | Efeito de animação preparado e nunca usado em tela nenhuma; não afeta o usuário.                                                                             |
| S-016 | `getCurrentCorrelationId`   | `src/lib/orgErrorHandler.ts:259`                          | getter sem uso                          | Função de diagnóstico que ninguém chama; apagar não muda nada para o usuário.                                                                                |
| S-078 | `FeatureFlag`               | `src/hooks/useFeatureFlags.ts:6`                          | tipo sem uso e desatualizado            | Descrição de dados antiga, que não bate mais com a tabela de flags e não é usada; não afeta o usuário.                                                       |
| S-119 | `transientCount`            | `src/lib/resilience/scenarios.ts:55`                      | função sem uso                          | Nenhum: é uma contagem auxiliar do simulador de resiliência que nenhuma tela mostra.                                                                         |
| S-123 | `getScoreTierLabel`         | `src/components/lux/company-filters-utils.ts:150`         | só teste                                | Nenhum efeito direto. A tela de empresas escreve à mão o nome da faixa ('Médio') em vez de usar este rótulo ('Regular'), e por isso os dois nomes não batem. |
| S-168 | `sanitizeInput`             | `src/lib/sanitize.ts:33`                                  | só teste                                | Nenhum: o texto digitado já é validado nos formulários e escapado na exibição; esta função extra não é chamada.                                              |
| S-169 | `sanitizeEmail`             | `src/lib/sanitize.ts:46`                                  | só teste                                | Nenhum: os e-mails já são validados nos formulários; esta função não é usada.                                                                                |
| S-216 | `LushaCookieHealthOk`       | `src/components/lux/lusha/LushaCookieHealthBanner.tsx:94` | alias especulativo sem uso              | Nenhum efeito para o usuário: é um apelido de ícone criado 'para o caso de precisar' e nunca usado.                                                          |
| S-330 | `WarmupState`               | `src/hooks/useWarmupProfile.ts:29`                        | tipo sem uso (tabela não lida no front) | Ninguém usa esta definição; hoje a tela de aquecimento de e-mail não mostra em que dia do aquecimento a campanha está nem quantos e-mails já saíram no dia.  |
| S-333 | `WebScrapePaginaDescoberta` | `src/hooks/useWebScrape.ts:90`                            | tipo sem uso                            | Não afeta o usuário: é uma definição de dados que sobrou no código de raspagem de sites.                                                                     |

## 6. Intencionais (D) — por motivo

Nenhum destes pede ação. A evidência de cada um está no CSV.

| Motivo                                      | Itens |
| ------------------------------------------- | ----: |
| tipo usado só no próprio arquivo            |   142 |
| export redundante de código vivo            |    48 |
| exportado para teste, usado internamente    |    44 |
| tipo interno                                |    25 |
| cópia sincronizada com edge                 |    17 |
| tipo usado em teste                         |    13 |
| usado internamente + teste                  |     9 |
| empacotado na edge mcp pelo Vite            |     7 |
| gerado shadcn/ui                            |     7 |
| export duplicado (nomeado + default)        |     5 |
| export default redundante                   |     4 |
| export redundante de algo vivo              |     3 |
| tipo interno + teste                        |     3 |
| tipo inferido de schema vivo                |     3 |
| constante interna                           |     3 |
| export duplicado                            |     3 |
| rota técnica/redirect                       |     3 |
| constante interna + teste                   |     2 |
| gerado                                      |     2 |
| tipo exportado usado internamente           |     2 |
| re-export redundante                        |     2 |
| barrel/re-export de cópia sincronizada      |     2 |
| tipo interno exportado + colisão de nome    |     2 |
| declaração de tipos                         |     1 |
| só teste                                    |     1 |
| registro consumido só por teste             |     1 |
| função interna exportada                    |     1 |
| exportado só para teste, usado internamente |     1 |
| tipo exportado (zod infer)                  |     1 |
| exportado só para teste                     |     1 |
| tipo exportado                              |     1 |
| tipo exportado / cópia sincronizada         |     1 |
| constante espelho do motor (edge)           |     1 |
| tipo de retorno exportado                   |     1 |
| tipo exportado redundante                   |     1 |
| tipo de props usado em teste de tipos       |     1 |
| tipo de props + colisão de nome             |     1 |
| reexport redundante de tipo vivo            |     1 |

Destaques:

- **`src/lib/mcp/` (7 arquivos):** não são importados pelo app, mas o Vite os empacota na função `mcp` do servidor (`vite.config.ts:5,20` → `supabase/functions/mcp/index.ts`). Apagar quebraria o MCP.
- **`src/components/ui/` (34):** componentes do shadcn/ui gerados com exports completos; usamos só parte deles.
- **`src/integrations/supabase/types.ts`:** tipos gerados pela CLI do Supabase.
- **Cópias sincronizadas com a edge (17):** ex.: `src/lib/lusha/departmentMap*`, `parseTraceparent`, `JANELA_PADRAO_MINUTOS` — o front mantém a mesma regra que a função do servidor.

## 7. Rotas sem link no menu

| ID  | Rota                      | Por que não tem link                                                                                                    |
| --- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| R-1 | `/.lovable/oauth/consent` | login do MCP externo (src/hooks/useLoginForm.ts:8); acessada por redirecionamento OAuth, não por menu                   |
| R-2 | `/lusha`                  | redirecionamento antigo para ?view= (src/App.tsx:311); a tela está no menu (src/components/lux/layout/nav-items.ts:100) |
| R-3 | `/espelho`                | redirecionamento antigo para ?view= (src/App.tsx:312); a tela está no menu (src/components/lux/layout/nav-items.ts:101) |

Todas são D: nenhuma tela ficou inacessível.

## 8. Correções a relatórios anteriores desta mesma auditoria

O relatório enviado no chat às 02:31 UTC de 14/12 errou na contagem de C e em parte da classificação. A revisão item a item com contraprova corrigiu:

| Item                                                                                                                    | Antes                 | Agora                    | Por quê                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------ | ------------------------------------------------------------------------------------------------- |
| Total de C (símbolos)                                                                                                   | "1" no resumo do chat | **10** (+1 arquivo = 11) | o resumo citou só `useRecentCompanies`; o inventário já listava 17 candidatos a C                 |
| `rotuloDoGatilho`                                                                                                       | B                     | **A**                    | o card de workflow não mostra os gatilhos para quem só consulta; o texto pronto é exatamente isso |
| `runWithOrgRetry`                                                                                                       | D (automático)        | **A**                    | as 2 referências internas eram comentário; o botão "Tentar novamente" nunca aparece em produção   |
| `resetEmailSchema`/`ResetEmailInput`                                                                                    | não listado           | **A**                    | validação de "Esqueci a senha" pronta e nunca usada                                               |
| `useRecentCompanies`                                                                                                    | C                     | **B**                    | o painel já lista as recentes por `useVirtualCompanies`                                           |
| `ActionFeedback`, `TableSkeleton`, `VIEW_ICONS`, `TIER_LABEL`, `isLostStage`, `dlqCategoryRetryable`, `DEFAULT_BREAKER` | C                     | **B**                    | todos têm versão viva (coluna "Versão viva" da seção 4)                                           |
| `MANAGED_ENTITIES`, `MANAGED_ROLES`, `parseTraceparent`, `JANELA_PADRAO_MINUTOS`                                        | C                     | **D**                    | re-export redundante ou cópia sincronizada com a edge                                             |
| `MotionSection`                                                                                                         | D (automático)        | **C**                    | a única referência interna era comentário                                                         |

## 9. Como foi feito

| Etapa                             | Comando / fonte                                                                                                                                                                                                                          | Resultado                                                                      |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| PRs abertas antes de mexer        | `gh api repos/adm01-debug/Promo_Lux_V2/pulls?state=open`                                                                                                                                                                                 | nenhuma tocava os arquivos ligados                                             |
| Alcance de arquivos               | `TSPATH=node_modules/typescript node scan/reach.cjs <repo> reach.json` — busca em largura a partir de `src/main.tsx` com o resolvedor do TypeScript (`paths` de `tsconfig.app.json`, `import`, `export from`, `import()`, `import type`) | 10 arquivos órfãos                                                             |
| Contraprova de arquivos           | `npx -p knip@5 -p typescript@5 knip --config knip.json --production --include files --reporter json`                                                                                                                                     | mesmos 10                                                                      |
| Exports sem uso                   | `npx -p knip@5 -p typescript@5 knip --config knip.json --production --include exports,types,nsExports,nsTypes,duplicates --reporter json` (config: entrada `src/main.tsx!`, projeto `src/**/*.{ts,tsx}!`)                                | 379                                                                            |
| Evidência por item                | `rg -n -w <nome> src supabase e2e scripts` (sem `docs/`, `graphify-out/`, `dist/`)                                                                                                                                                       | contagens: no próprio arquivo, em teste, em outro arquivo de produção, na edge |
| Classificação automática (D)      | item com uso só no próprio arquivo, só em teste e no próprio arquivo, ou cópia na edge                                                                                                                                                   | 320 itens                                                                      |
| Revisão dos duvidosos             | 59 itens (sem uso nenhum, só em teste, ou com o nome em outro arquivo de produção) → 4 lotes classificados por agente e **contraprova por um segundo agente** que tentou refutar cada um                                                 | 37 D, 11 B, 9 C, 2 A                                                           |
| Amostra dos automáticos           | 1 em 6 (54 itens) conferido por agente                                                                                                                                                                                                   | 53 confirmados, **1 corrigido** (`runWithOrgRetry` → A)                        |
| Recheque mecânico dos automáticos | refeita a contagem ignorando linhas de comentário                                                                                                                                                                                        | 1 suspeito (`MotionSection` → C, conferido à mão)                              |
| Grafo do repositório              | `graphify-out/`                                                                                                                                                                                                                          | **não usado**: construído em `64d414f`, HEAD era `31e297d`                     |

Base de código: `main` `ea38ce1` (14/12 02:26 UTC). Banco: retrato `origin/contexto:docs/contexto/supabase/` de 13/12 (o MCP SQL do projeto oficial respondeu "You do not have permission").

## 10. NÃO VERIFICADO

- **Telas funcionando em produção:** o site devolve `503 DEPLOYMENT_PAUSED` (teto de gastos da Vercel).
- **Flag `web_scrape_extract_enabled` ligada no banco de produção:** o MCP SQL foi recusado ("You do not have permission") e a rede desta sessão bloqueia `pttzwlbidamibjssqiqb.supabase.co` (403 do proxy). Só o check do Supabase Branching em `d4e0f90` (sucesso, 02:12:25 UTC) foi visto.
- **Replay local da migration da flag:** sem Docker nesta sessão; o banco de prévia do Supabase aplicou a migration.
- **Extração real com IA:** depende dos dois primeiros itens.
- **Uso dinâmico por string:** um símbolo montado por texto em tempo de execução escaparia do `rg -w`; nenhum caso foi encontrado na revisão dos 59 duvidosos, mas não há prova geral.

## 11. Próximos passos

1. **Subir o teto de gastos da Vercel** — tira o LUX do 503 e leva para produção tudo o que foi mergeado desde 00:01 UTC de 14/12 · Vercel → Settings → Billing → Spend Management, projeto `promo-lux-v2`.
2. **Mergear a PR [#635](https://github.com/adm01-debug/Promo_Lux_V2/pull/635)** — corta as prévias automáticas das branches de agentes, que consumiram 84% da conta no ciclo e estouraram o teto · `vercel.json`.
3. **Ligar as 3 funcionalidades perdidas restantes** (seção 3), uma PR cada, nesta ordem: "Tentar novamente" após erro de organização (`src/lib/orgErrorHandler.ts:115`), validação de "Esqueci a senha" (`src/hooks/useLoginForm.ts:157`), gatilhos visíveis no card de workflow (`src/components/lux/workflows/WorkflowCard.tsx:199`).

## Apêndice A — por arquivo/subpasta

| Arquivo/subpasta                           |   A |   B |   C |   D |  Total |
| ------------------------------------------ | --: | --: | --: | --: | -----: |
| `src/components/lux`                       |   · |   4 |   3 |  46 | **53** |
| `src/components/ui`                        |   · |   · |   · |  34 | **34** |
| `src/lib/dlq`                              |   · |   1 |   · |  15 | **16** |
| `src/lib/resilience`                       |   · |   1 |   1 |  13 | **15** |
| `src/hooks/useOracleV2.ts`                 |   · |   · |   · |  12 | **12** |
| `src/lib/schemas`                          |   1 |   · |   · |   9 | **10** |
| `src/integrations/supabase`                |   · |   · |   · |   9 |  **9** |
| `src/lib/orgErrorHandler.ts`               |   1 |   · |   1 |   6 |  **8** |
| `src/lib/lusha`                            |   · |   · |   · |   8 |  **8** |
| `src/lib/mcp`                              |   · |   · |   · |   7 |  **7** |
| `src/hooks/useInstagramResults.ts`         |   · |   · |   · |   7 |  **7** |
| `src/hooks/useLushaCreditUsage.ts`         |   · |   · |   · |   7 |  **7** |
| `src/hooks/useEspelhoEntidades.ts`         |   · |   · |   · |   6 |  **6** |
| `src/lib/ical.ts`                          |   · |   · |   · |   6 |  **6** |
| `src/lib/validarEnv.ts`                    |   · |   · |   · |   5 |  **5** |
| `src/lib/helpContent.ts`                   |   · |   · |   · |   5 |  **5** |
| `src/hooks/useWebScrape.ts`                |   1 |   · |   1 |   3 |  **5** |
| `src/lib/tracingBrowser.ts`                |   · |   · |   · |   4 |  **4** |
| `src/hooks/useAccountDeletion.ts`          |   · |   · |   · |   4 |  **4** |
| `src/hooks/useAuditTrail.ts`               |   · |   · |   · |   4 |  **4** |
| `src/hooks/useLostReasons.ts`              |   · |   1 |   · |   3 |  **4** |
| `src/lib/audio-ligacao.ts`                 |   · |   · |   · |   4 |  **4** |
| `src/lib/cohort.ts`                        |   · |   · |   · |   4 |  **4** |
| `src/lib/deal-stages.ts`                   |   · |   · |   · |   4 |  **4** |
| `src/lib/exportAnalyticsXLSX.ts`           |   · |   · |   · |   4 |  **4** |
| `src/hooks/useDlqReplay.ts`                |   · |   · |   · |   4 |  **4** |
| `src/lib/reportarErro.ts`                  |   · |   · |   · |   3 |  **3** |
| `src/lib/utils.ts`                         |   · |   · |   · |   3 |  **3** |
| `src/hooks/useErrosCliente.ts`             |   · |   · |   · |   3 |  **3** |
| `src/hooks/useLeadScores.ts`               |   · |   1 |   · |   2 |  **3** |
| `src/hooks/useOrgCreditBudget.ts`          |   · |   · |   · |   3 |  **3** |
| `src/hooks/useRolePermissions.ts`          |   · |   · |   · |   3 |  **3** |
| `src/lib/campaigns.ts`                     |   · |   · |   · |   3 |  **3** |
| `src/lib/xlsx.ts`                          |   · |   · |   · |   3 |  **3** |
| `src/lib/sanitize.ts`                      |   · |   · |   2 |   1 |  **3** |
| `src/lib/workflows`                        |   1 |   · |   · |   2 |  **3** |
| `src/lib/api`                              |   · |   · |   · |   3 |  **3** |
| `src/hooks/useDsar.ts`                     |   · |   · |   · |   3 |  **3** |
| `src/hooks/useMFA.ts`                      |   · |   · |   · |   3 |  **3** |
| `src/hooks/usePiiRules.ts`                 |   · |   · |   · |   3 |  **3** |
| `src/hooks/useScheduledReports.ts`         |   · |   · |   · |   3 |  **3** |
| `src/hooks/useStatusPage.ts`               |   · |   · |   · |   3 |  **3** |
| `src/hooks/useWebhooks.ts`                 |   · |   · |   · |   3 |  **3** |
| `src/lib/emailErrorMessages.ts`            |   · |   · |   · |   3 |  **3** |
| `src/App.tsx`                              |   · |   · |   · |   3 |  **3** |
| `src/hooks/useNavigationHistory.ts`        |   · |   · |   · |   2 |  **2** |
| `src/lib/companyTimeline.ts`               |   · |   · |   · |   2 |  **2** |
| `src/hooks/useDashboardData.ts`            |   · |   1 |   · |   1 |  **2** |
| `src/hooks/useFeatureFlags.ts`             |   · |   · |   1 |   1 |  **2** |
| `src/hooks/useMembershipAuditLog.ts`       |   · |   1 |   · |   1 |  **2** |
| `src/lib/geo.ts`                           |   · |   · |   · |   2 |  **2** |
| `src/lib/redirectUriChecklist.ts`          |   · |   · |   · |   2 |  **2** |
| `src/lib/mfa-policy.ts`                    |   · |   · |   · |   2 |  **2** |
| `src/hooks/oracleV2Helpers.ts`             |   · |   · |   · |   2 |  **2** |
| `src/hooks/useCircuitBreakerAlerts.ts`     |   1 |   · |   · |   1 |  **2** |
| `src/hooks/useCnpjEnrich.ts`               |   · |   · |   · |   2 |  **2** |
| `src/hooks/useDbHealth.ts`                 |   · |   · |   · |   2 |  **2** |
| `src/hooks/useDlqHealth.ts`                |   · |   · |   · |   2 |  **2** |
| `src/hooks/useIpAllowlist.ts`              |   · |   · |   · |   2 |  **2** |
| `src/hooks/useReaperAlerts.ts`             |   · |   · |   · |   2 |  **2** |
| `src/hooks/useWarmupProfile.ts`            |   · |   · |   1 |   1 |  **2** |
| `src/lib/attribution.ts`                   |   · |   · |   · |   2 |  **2** |
| `src/lib/enrichFailureMessages.ts`         |   · |   · |   · |   2 |  **2** |
| `src/lib/signal-groups.ts`                 |   · |   · |   · |   2 |  **2** |
| `src/components/automation`                |   · |   · |   · |   2 |  **2** |
| `src/vite-env.d.ts`                        |   · |   · |   · |   1 |  **1** |
| `src/integrations/lovable`                 |   · |   1 |   · |   · |  **1** |
| `src/lib/constants.ts`                     |   · |   · |   1 |   · |  **1** |
| `src/hooks/use-toast.ts`                   |   · |   · |   · |   1 |  **1** |
| `src/lib/apiRateLimit.ts`                  |   · |   · |   · |   1 |  **1** |
| `src/hooks/useChangelog.ts`                |   · |   · |   · |   1 |  **1** |
| `src/lib/exportCSV.ts`                     |   · |   · |   · |   1 |  **1** |
| `src/lib/dashboard-layout.ts`              |   · |   · |   · |   1 |  **1** |
| `src/lib/demoRotas.ts`                     |   · |   · |   · |   1 |  **1** |
| `src/lib/demoViews.ts`                     |   · |   · |   · |   1 |  **1** |
| `src/contexts/auth-context.ts`             |   · |   · |   · |   1 |  **1** |
| `src/contexts/demo-context.ts`             |   · |   · |   · |   1 |  **1** |
| `src/hooks/useIpBlockedNotice.ts`          |   · |   · |   · |   1 |  **1** |
| `src/hooks/useOrganizations.ts`            |   · |   · |   · |   1 |  **1** |
| `src/contexts/active-org-context.ts`       |   · |   · |   · |   1 |  **1** |
| `src/hooks/confirm-context.ts`             |   · |   · |   · |   1 |  **1** |
| `src/hooks/unsaved-changes-context.ts`     |   · |   · |   · |   1 |  **1** |
| `src/hooks/useActiveSessions.ts`           |   · |   · |   · |   1 |  **1** |
| `src/hooks/useApiKeys.ts`                  |   · |   · |   · |   1 |  **1** |
| `src/hooks/useApiLatencyAlertSettings.ts`  |   · |   · |   · |   1 |  **1** |
| `src/hooks/useAuditLogExport.ts`           |   · |   · |   · |   1 |  **1** |
| `src/hooks/useAutomationsMonitor.ts`       |   · |   · |   · |   1 |  **1** |
| `src/hooks/useCampaignMessages.ts`         |   · |   1 |   · |   · |  **1** |
| `src/hooks/useChecklistPrimeirosPassos.ts` |   · |   · |   · |   1 |  **1** |
| `src/hooks/useCnpjEnrichFailures.ts`       |   · |   · |   · |   1 |  **1** |
| `src/hooks/useCompanyDetails.ts`           |   · |   · |   · |   1 |  **1** |
| `src/hooks/useCompanyReviews.ts`           |   · |   · |   · |   1 |  **1** |
| `src/hooks/useDashboardLayout.ts`          |   · |   · |   · |   1 |  **1** |
| `src/hooks/useDealPredictions.ts`          |   · |   · |   · |   1 |  **1** |
| `src/hooks/useDeals.ts`                    |   · |   · |   · |   1 |  **1** |
| `src/hooks/useDlqAlertSettings.ts`         |   · |   · |   · |   1 |  **1** |
| `src/hooks/useDlqItems.ts`                 |   · |   · |   · |   1 |  **1** |
| `src/hooks/useEmailAccountAuditLog.ts`     |   · |   · |   · |   1 |  **1** |
| `src/hooks/useEmailSuppressions.ts`        |   · |   · |   · |   1 |  **1** |
| `src/hooks/useEmailTemplates.ts`           |   · |   · |   · |   1 |  **1** |
| `src/hooks/useICPConfig.ts`                |   · |   · |   · |   1 |  **1** |
| `src/hooks/useLeaderboard.ts`              |   · |   · |   · |   1 |  **1** |
| `src/hooks/useOAuthSandboxSnapshots.ts`    |   · |   · |   · |   1 |  **1** |
| `src/hooks/useOrgRateLimit.ts`             |   · |   · |   · |   1 |  **1** |
| `src/hooks/usePlacesApiUsage.ts`           |   · |   · |   · |   1 |  **1** |
| `src/hooks/useReaperAlertSettings.ts`      |   · |   · |   · |   1 |  **1** |
| `src/hooks/useReaperHistory.ts`            |   · |   · |   · |   1 |  **1** |
| `src/hooks/useSalesGoals.ts`               |   · |   · |   · |   1 |  **1** |
| `src/hooks/useScrapeQueue.ts`              |   · |   · |   · |   1 |  **1** |
| `src/hooks/useScrapeQueueJobs.ts`          |   · |   · |   · |   1 |  **1** |
| `src/lib/campaign-start.ts`                |   · |   · |   · |   1 |  **1** |
| `src/lib/csv.ts`                           |   · |   · |   · |   1 |  **1** |
| `src/lib/pipeline-funnel.ts`               |   · |   · |   · |   1 |  **1** |
