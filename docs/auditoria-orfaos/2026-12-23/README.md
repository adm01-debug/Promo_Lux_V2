# Auditoria de código órfão em `src/` (2026-12-23)

> Documento de decisão para o dono. Linguagem de negócio; detalhe técnico só nas colunas de evidência.
> Lista completa, item a item: [`itens.csv`](./itens.csv) (437 itens).
> Continuação de [`../2026-12-14/`](../2026-12-14/README.md) e [`../2026-12-17/`](../2026-12-17/README.md), medida
> no commit `a002ab1` (`main` de 23/12).

**437 itens órfãos, 1 funcionalidade perdida (A) aberta.** É o interruptor "Places API (New)" do painel de
raspagem: grava a flag e não muda nada. O fio está pronto na
[PR #730](https://github.com/adm01-debug/Promo_Lux_V2/pull/730), que fica **aguardando o dono** porque
ligar a chave passa a gerar consulta paga ao Google. Dos outros 436, 10 são duplicatas de algo que já
funciona (B), 3 são código morto (C) e 423 são intencionais (D). Nenhuma funcionalidade nova entrou órfã desde
17/12.

## O que mais pesa no negócio

1. **Todas as funcionalidades perdidas das três auditorias estão no ar, menos uma.** O deploy de produção
   voltou: `dpl_dGJkmXkCSVa9Zbz7s5pknc9nezE3` está `READY` no commit `57dc64e`, e
   `https://promo-lux-v2.vercel.app` responde 200 (conferido às 14:27 UTC de 23/12). O código servido traz as
   quatro telas desta sessão (seção 3, com o trecho do arquivo publicado que prova cada uma).
2. **O interruptor "Places API (New)" engana o admin** (seção 4). Ele aparece ligado ou desligado, mas
   nenhuma raspagem o consulta. A PR #730 faz a chave valer: ligada, toda nova raspagem vai direto para a
   Places API (paga, até 20 lugares por palavra-chave, teto de 240 consultas/h por organização); desligada,
   nada muda.
3. **A Places API já é paga hoje sem passar pelo interruptor.** Ela é chamada na contingência da criação de
   raspagem (sem teto por hora), no `scrape-queue-worker` e no `workflow-engine`. Isso não é órfão, é custo
   sem controle: fica nos próximos passos.
4. **Os 41 exports novos desde 17/12 são todos intencionais (D).** Cada um foi classificado por um agente
   e conferido por um segundo, que concordou nos 41 (seção 5).

## 1. Placar

### Por categoria

| Categoria                     | O que significa                                               |   Itens | Ação                                      |
| ----------------------------- | ------------------------------------------------------------- | ------: | ----------------------------------------- |
| **A — Feature perdida**       | feita para uma tela e nunca ligada                            |   **1** | PR #730 pronta, aguardando o dono (custo) |
| **B — Duplicata/substituído** | existe versão viva fazendo o mesmo                            |  **10** | só relatório                              |
| **C — Morto**                 | sem uso e sem propósito atual                                 |   **3** | só relatório                              |
| **D — Intencional**           | tipos, gerado, auxiliar de teste, cópia da edge, rota técnica | **423** | nenhuma                                   |
| **Total**                     |                                                               | **437** |                                           |

### Por tipo de item

| Tipo                              |   A |   B |   C |   D |   Total |
| --------------------------------- | --: | --: | --: | --: | ------: |
| arquivo órfão                     |   · |   1 |   · |   8 |   **9** |
| função/valor exportado sem uso    |   · |   9 |   3 | 163 | **175** |
| tipo exportado sem uso            |   · |   · |   · | 236 | **236** |
| export duplicado                  |   · |   · |   · |   8 |   **8** |
| rota sem link no menu             |   · |   · |   · |   8 |   **8** |
| funcionalidade perdida (profunda) |   1 |   · |   · |   · |   **1** |

### Por pasta

| Pasta               |   A |   B |   C |   D |   Total |
| ------------------- | --: | --: | --: | --: | ------: |
| `src/lib/`          |   · |   1 |   2 | 164 | **167** |
| `src/hooks/`        |   · |   4 |   · | 157 | **161** |
| `src/components/`   |   1 |   4 |   1 |  81 |  **87** |
| `src/integrations/` |   · |   1 |   · |   9 |  **10** |
| `src/App.tsx`       |   · |   · |   · |   8 |   **8** |
| `src/contexts/`     |   · |   · |   · |   3 |   **3** |
| `src/vite-env.d.ts` |   · |   · |   · |   1 |   **1** |

## 2. Números da varredura

| Medida                                 | 14/12 (`ea38ce1`) |  17/12 (`82b18ac`) | **23/12 (`a002ab1`)** |
| -------------------------------------- | ----------------: | -----------------: | --------------------: |
| Arquivos `.ts/.tsx` em `src/`          |               704 |                  — |               **828** |
| Arquivos de teste                      |               196 |                  — |               **261** |
| Alcançáveis a partir de `src/main.tsx` |               498 |                  — |               **558** |
| Arquivos órfãos (fora testes)          |                10 |                 10 |                 **9** |
| Exports sem uso em produção (knip)     |               379 | 322 (outra config) |               **419** |

`src/lib/constants.ts` saiu da lista de órfãos: foi apagado na limpeza da
[#690](https://github.com/adm01-debug/Promo_Lux_V2/pull/690). Os 9 que sobram são os mesmos de antes:

- 7 na árvore `src/lib/mcp/` (D: empacotada na edge `mcp` pelo Vite);
- `src/integrations/lovable/index.ts` (B: o login vivo está em `src/hooks/useLoginForm.ts`);
- `src/vite-env.d.ts` (D: declaração de tipos).

Dos 419 exports sem uso, 378 já tinham classificação em 14/12 ou 17/12, e vale a mais recente. Os outros 41
são novos e estão na seção 5.

### Comandos

| Etapa                   | Comando                                                                                                                                                                                                                      | Resultado                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Alcance de arquivo      | `TSPATH=$(node -p "require.resolve('typescript')") node reach.cjs <repo> reach.json` — BFS a partir de `src/main.tsx` com o resolvedor do TypeScript (aliases do `tsconfig.app.json`, `import()`/`lazy`, `import.meta.glob`) | `828 261 558 270 9`       |
| Exports sem uso         | `npx -p knip@5 -p typescript@5 knip --config knip.json --production --include exports,types,nsExports,nsTypes,duplicates --reporter json` (entrada `src/main.tsx!`, projeto `src/**/*.{ts,tsx}!`; mesma config de 14/12)     | 419 itens em 190 arquivos |
| Evidência por item novo | `rg -n -w <símbolo> src supabase e2e scripts` + `git log -S'<símbolo>' -- <arquivo>`, por agente, com contraprova por um segundo agente                                                                                      | 41 D, 0 discordâncias     |
| Rotas                   | `grep -noE 'path="[^"]+"' src/App.tsx` + referências fora do `App.tsx` e `src/components/lux/layout/nav-items.ts`                                                                                                            | 8 sem link, todas D       |

## 3. Funcionalidades perdidas já ligadas: prova de produção

| Item  | O que o usuário ganhou                                       | PR (merge)                                                                                                                                               | Onde ficou ligado (`main` `a002ab1`)                                                                    | Prova no arquivo publicado em produção                                                                  |
| ----- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| A1    | Histórico de quedas dos serviços externos na aba Disjuntores | [#630](https://github.com/adm01-debug/Promo_Lux_V2/pull/630) (`f6e2d6b`)                                                                                 | `src/pages/Monitoring.tsx:32` (import) e `:857`; menu `nav-items.ts:122` (só admin); rota `App.tsx:255` | `assets/Monitoring-DTu3KPF3.js` contém "Histórico dos disjuntores" e `circuit_breaker_snapshots`        |
| A2    | Extração de dados com IA no detalhe da raspagem web          | [#631](https://github.com/adm01-debug/Promo_Lux_V2/pull/631) (`ea38ce1`) + flag [#634](https://github.com/adm01-debug/Promo_Lux_V2/pull/634) (`d4e0f90`) | `src/components/lux/monitoring/WebScrapeView.tsx:21` e `:305`                                           | mesmo arquivo contém "Extração estruturada por IA", `web-scrape-extract` e `web_scrape_extract_enabled` |
| S-092 | "Esqueci a senha" avisa e-mail inválido antes de enviar      | [#637](https://github.com/adm01-debug/Promo_Lux_V2/pull/637) (`e071b27`)                                                                                 | `src/hooks/useLoginForm.ts:5` (import) e `:157`                                                         | `assets/Login-CLPsmq60.js`: `handleForgotPassword` faz `safeParse({email})` e mostra "Email inválido"   |
| S-224 | Quem só consulta vê quando cada workflow dispara             | [#638](https://github.com/adm01-debug/Promo_Lux_V2/pull/638) (`7a2aaf1`)                                                                                 | `src/components/lux/workflows/WorkflowCard.tsx:21` (import) e `:260`                                    | `assets/WorkflowsView-MnG0fWMu.js`: selo com chave `${evento}-${índice}`, "Disparar quando:" 2x         |

Ligadas por outras sessões, conferidas no HEAD e fora da lista de exports sem uso:

- `runWithOrgRetry`: [#660](https://github.com/adm01-debug/Promo_Lux_V2/pull/660), `EditCompanyDialog.tsx:15,296`;
- selo de visibilidade `COR_VISIBILIDADE`: [#688](https://github.com/adm01-debug/Promo_Lux_V2/pull/688);
- P-01, P-02 e P-03: [#691](https://github.com/adm01-debug/Promo_Lux_V2/pull/691), [#692](https://github.com/adm01-debug/Promo_Lux_V2/pull/692) e [#693](https://github.com/adm01-debug/Promo_Lux_V2/pull/693).

Re-scan de 23/12: `useCircuitBreakerSnapshots`, `useWebScrapeExtract`, `resetEmailSchema`, `rotuloDoGatilho`,
`runWithOrgRetry` e `COR_VISIBILIDADE` têm **0** ocorrências no resultado do knip. Sobra `ResetEmailInput`, o tipo
derivado do schema (`auth.ts:55`, D, como `LoginInput`, `SignupInput` e `NewPasswordInput` ao lado).

## 4. A aberta — P-04, interruptor "Places API (New)"

- **O problema:** o interruptor (`src/components/lux/PlacesApiNewToggle.tsx:11`, flag `use_places_api_new`)
  grava pela RPC `set_places_api_new_flag`, mas nenhum caminho de raspagem lê a flag. O único leitor é a edge
  `gmaps-places-search` (`supabase/functions/gmaps-places-search/index.ts:80`), que nada no app chama. O
  bloqueio de 17/12, a PR #679, foi fechado: o conteúdo dela entrou pela #701.
- **O que a [PR #730](https://github.com/adm01-debug/Promo_Lux_V2/pull/730) faz:** o `create` do
  `gmaps-proxy` lê `is_places_api_new_enabled()` antes do scraper externo.
  - Ligada: pula o scraper e usa o caminho de contingência que já existe (`fetchPlacesResults` + `saveScrapeResults`, o job aparece na lista normalmente), com teto de 240 consultas/h por organização.
  - Desligada: nada muda.
  - O texto de ajuda do interruptor, que prometia "o worker roteia… 36+ campos", agora diz o que a chave faz.
- **O que falta você decidir:** se aceita o custo de ligar a chave (cada palavra-chave vira uma consulta paga
  da Places API, tier "pro"). O merge também publica a edge, e isso passa pela aprovação manual do
  Environment `Production`. Com a chave desligada, que é o padrão, não há custo novo.

## 5. Os 41 exports novos desde 17/12 — todos D

| Motivo                                                   | Itens | Exemplos                                                                         |
| -------------------------------------------------------- | ----: | -------------------------------------------------------------------------------- |
| tipo usado só no próprio arquivo                         |    19 | `JobDoRelatorio`, `PushCrmInput`, `ConsentimentoEvento`                          |
| exportado para teste (e usado dentro do próprio arquivo) |    13 | `textoDoErro`, `taxaEngajamento`, `acaoDeAtalhoPendente`, `montarRelatorioDoJob` |
| chave de cache do react-query usada no próprio hook      |     7 | `CHAVE_NOVIDADES_ADMIN`, `CHAVE_ROTINAS_HTTP`, `CHAVE_MFA_DA_PLATAFORMA`         |
| constante usada só no próprio arquivo                    |     2 | `LIMITE_DE_NOVIDADES`, `TERMINAIS`                                               |

A evidência de cada um (comando, arquivo:linha do uso interno e do teste) está no CSV, coluna `evidencia`,
linhas com `classificado_em = 2026-12-23 (novo)`.

## 6. Duplicatas (B) e código morto (C) que ainda existem

A limpeza da [#690](https://github.com/adm01-debug/Promo_Lux_V2/pull/690) apagou 8 itens B/C das auditorias
anteriores. Restam:

- **B (10):**
  - `src/integrations/lovable/index.ts` (arquivo inteiro);
  - `useRecentCompanies`, `dlqCategoryRetryable`, `TIER_LABEL`, `isLostStage`, `useMembershipAuditLog`;
  - `VIEW_ICONS`, `TableSkeleton`, `ActionFeedback`, `staleCronNames`.

  A versão viva de cada um está em [`../2026-12-14/`](../2026-12-14/README.md) (seção 4).

- **C (3):** `getScoreTierLabel` (`company-filters-utils.ts`), `sanitizeInput` e `sanitizeEmail` (`src/lib/sanitize.ts`).

Pela regra desta auditoria, nenhum foi apagado.

## 7. NÃO VERIFICADO

- **Uso real das telas por um usuário logado** (clique, request ao Supabase, log da edge): esta sessão não
  tem credencial de usuário do app. O MCP do Supabase recusou `execute_sql` e `query_logs` no projeto
  `pttzwlbidamibjssqiqb` ("You do not have permission"). A prova é o código publicado (seção 3), não o uso.
- **Valor atual das flags `web_scrape_extract_enabled` e `use_places_api_new` em produção:** mesmo motivo.
- **`deno check` da edge alterada na #730:** não há `deno` nesta sessão. Fica a cargo da CI.
- **Se o gateway `connector-gateway.lovable.dev/google_maps` usado pela edge órfã ainda funciona:** a #730
  não depende dele (usa `fetchPlacesResults`, chamada direta ao Google).
- **Uso dinâmico por string:** um símbolo montado por texto em tempo de execução escaparia do `rg -w`;
  nenhum caso apareceu, mas não há prova geral.

## 8. Próximos passos

1. **Decidir a [PR #730](https://github.com/adm01-debug/Promo_Lux_V2/pull/730)** — faz o interruptor da Places API valer; sem ela, o admin liga uma chave que não faz nada · `supabase/functions/gmaps-proxy/index.ts`.
2. **Teto por hora na contingência da criação de raspagem** — com o scraper externo fora do ar, cada raspagem criada paga a Places API sem limite · `supabase/functions/gmaps-proxy/index.ts` (bloco `if (!externalId)`).
3. **Apagar a edge `gmaps-places-search` e as 13 duplicatas/mortos** — o card de consumo da Places conta lugares em vez de consultas por causa dela, e as cópias confundem quem mexe no código · `supabase/functions/gmaps-places-search/`, seção 6.
