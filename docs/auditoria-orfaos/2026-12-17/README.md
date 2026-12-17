# Auditoria de código órfão em `src/` (2026-12-17)

> Documento de decisão para o dono. Linguagem de negócio; detalhe técnico só nas colunas de evidência.
> Lista completa, item a item: [`itens.csv`](./itens.csv) (333 itens: 322 do scan de export + 11 da varredura profunda).
> Continuação de [`../2026-12-14/`](../2026-12-14/README.md), medida no commit `82b18ac` (`main` de 17/12).

**313 itens órfãos pelo scan de alcance e de export. 1 é funcionalidade perdida (A) e já foi ligada: o
selo de visibilidade do registro ([PR #688](https://github.com/adm01-debug/Promo_Lux_V2/pull/688)).** Os
outros 312 não pedem ação de produto: 9 são duplicatas de algo que já funciona (B), 6 são código morto (C) e
297 são intencionais (D: tipos, código gerado, auxiliares de teste, cópias da edge, exports redundantes de
código vivo). Somam-se 8 rotas sem link no menu, todas intencionais.

**Uma varredura profunda, por 12 agentes em ângulos que nenhum scan de export cobre, achou mais 4
funcionalidades perdidas** — módulo importado, export usado, e mesmo assim a funcionalidade não chega ao
usuário. Três foram ligadas ([#691](https://github.com/adm01-debug/Promo_Lux_V2/pull/691),
[#692](https://github.com/adm01-debug/Promo_Lux_V2/pull/692) e
[#693](https://github.com/adm01-debug/Promo_Lux_V2/pull/693)) e uma não foi tocada por cair em arquivo de PR
aberta. Detalhe na [seção 9](#9-varredura-profunda-o-que-nenhum-scan-de-export-enxerga) — é a parte com mais
efeito no dia a dia deste documento.

## O que mais pesa no negócio

1. **As 3 funcionalidades perdidas que a auditoria de 14/12 deixou "A LIGAR" estão ligadas na `main`.**
   Conferido por `grep` no HEAD: `runWithOrgRetry` em `src/components/lux/EditCompanyDialog.tsx:15,307`;
   `resetEmailSchema` em `src/hooks/useLoginForm.ts:5,157`; `rotuloDoGatilho` em
   `src/components/lux/workflows/WorkflowCard.tsx:21,260`. Nenhuma aparece mais na lista de exports sem uso.
2. **Uma funcionalidade nova ficou pela metade e foi terminada aqui.** A visibilidade por registro
   (privado / meu time / organização, gap A4, `37099ae` #650) gravava e lia o valor, mas nenhuma lista
   mostrava: o vendedor não sabia que uma empresa ou campanha estava restrita, e não entendia por que um
   colega não enxergava o mesmo registro. Ligada na [PR #688](https://github.com/adm01-debug/Promo_Lux_V2/pull/688).
3. **Nenhum arquivo novo entrou órfão.** Entre `ea38ce1` (14/12) e `82b18ac` (17/12) entraram 36 arquivos
   em `src/` fora de teste — 15 componentes, 8 hooks, 13 em `src/lib/` e `src/pages/` — e todos têm
   consumidor. Os dois únicos símbolos novos sem uso são `COR_VISIBILIDADE` (o item A acima) e
   `requireAuth` (`src/lib/mcp/supabase.ts:34`, código morto: os 5 tools MCP fazem a checagem inline).
4. **Os 10 arquivos órfãos continuam os mesmos de 14/12**, com a mesma classificação: 7 são a árvore
   `src/lib/mcp/` (empacotada na edge `mcp` pelo plugin do Vite, não é código morto), 1 é o login antigo
   da Lovable (B), 1 são constantes nunca usadas (C) e 2 são auxiliares de teste (D).

## 1. Placar

### Por categoria

| Categoria                     | O que significa                                 |   Itens | Ação                                                                     |
| ----------------------------- | ----------------------------------------------- | ------: | ------------------------------------------------------------------------ |
| **A — Feature perdida**       | feita para uma tela e nunca ligada              |   **1** | ligada ([PR #688](https://github.com/adm01-debug/Promo_Lux_V2/pull/688)) |
| **B — Duplicata/substituído** | existe versão viva fazendo o mesmo              |   **9** | só relatório                                                             |
| **C — Morto**                 | sem uso e sem propósito atual                   |   **6** | só relatório                                                             |
| **D — Intencional**           | tipos, gerado, auxiliar de teste, cópia da edge | **297** | nenhuma                                                                  |
| **Total**                     |                                                 | **313** |                                                                          |
| rotas sem link (todas D)      | alvo de e-mail, iframe ou redirecionamento      |   **8** | manter                                                                   |

### Por tipo de item

| Tipo                   |   A |   B |   C |   D |   Total |
| ---------------------- | --: | --: | --: | --: | ------: |
| arquivo órfão          |   · |   1 |   1 |   8 |  **10** |
| função/valor exportado |   1 |   8 |   5 |  74 |  **88** |
| tipo exportado         |   · |   · |   · | 205 | **205** |
| export duplicado       |   · |   · |   · |   8 |   **8** |
| rota sem link          |   · |   · |   · |   8 |   **8** |

### Por pasta

| Pasta               |   A |   B |   C |   D |   Total |
| ------------------- | --: | --: | --: | --: | ------: |
| `src/hooks/`        |   · |   3 |   · | 121 | **124** |
| `src/lib/`          |   1 |   2 |   4 |  96 | **103** |
| `src/components/`   |   · |   3 |   2 |  74 |  **79** |
| `src/integrations/` |   · |   1 |   · |   2 |   **3** |
| `src/contexts/`     |   · |   · |   · |   2 |   **2** |
| `src/test/`         |   · |   · |   · |   2 |   **2** |
| `src/__tests__/`    |   · |   · |   · |   1 |   **1** |

## 2. Números da varredura

Commit medido: `82b18ac9b4172ed4c1848e66210bbe5e80ca9ac3` (`main`, 17/12).

| Medida                                      | 14/12 (`ea38ce1`) |  17/12 (`82b18ac`) |
| ------------------------------------------- | ----------------: | -----------------: |
| Arquivos `.ts/.tsx` em `src/`               |               704 |            **753** |
| Arquivos de teste                           |               196 |            **214** |
| Alcançáveis a partir de `src/main.tsx`      |               498 |            **530** |
| Inalcançáveis                               |               206 |            **223** |
| **Arquivos órfãos (fora testes)**           |            **10** | **10** (os mesmos) |
| Exports de valor sem uso em produção (knip) |               166 |             **88** |
| Tipos exportados sem uso (knip)             |               207 |            **205** |
| Exports duplicados (knip)                   |                 8 |              **8** |

Fecha a conta: 530 alcançáveis + 223 inalcançáveis = 753; dos 223, 214 são testes (que o Vitest executa
direto, sem ninguém importar) e 9 têm `export` — os 10 arquivos órfãos menos `src/lib/constants.ts`, que
não é alcançável nem por teste. A queda de 166 para 88 exports de valor vem das PRs mergeadas entre as duas
datas e de a varredura de 17/12 ignorar os arquivos de teste como consumidores (um export usado só por
teste conta como sem uso, conforme a regra desta auditoria).

### Comandos

```bash
# da raiz do repositorio; os tres scripts estao versionados ao lado deste documento

# 1. alcance a partir das entradas reais (index.html -> src/main.tsx), resolvendo
#    @/ e ./ do tsconfig/vite, import/export-from, import() dinâmico, require() e vi.mock()
#    escreve o inventário bruto em .orfaos/inventario.json (fora do git)
node docs/auditoria-orfaos/2026-12-17/scripts/scan.mjs

# 2. exports sem uso em produção (testes ignorados; entradas src/main.tsx + src/lib/mcp/*)
npx -p knip@5 -p typescript@5.9 knip \
  --config docs/auditoria-orfaos/2026-12-17/scripts/knip.json --reporter json

# 3. componentes exportados sem nenhum uso em JSX fora do próprio arquivo
node docs/auditoria-orfaos/2026-12-17/scripts/jsx-scan.mjs
```

O scan 3 exige triagem manual: ele acusa 47 componentes, e 45 são falso-positivo por serem usados via
registro (`src/lib/viewRegistry.ts` faz `lazy(() => import(...).then(m => ({ default: m.XView })))`,
`src/components/lux/view-skeleton-map.tsx` mapeia os esqueletos) ou por import com apelido
(`import { LinkedinIcon as Linkedin }`). Os 2 que sobram já estão na tabela B/C acima.

O grafo `graphify-out/graph.json` do HEAD (11.243 nós, 24.939 arestas, `built_at_commit` = `82b18ac`) foi
usado para orientar: tem as relações `imports`, `imports_from`, `re_exports` e `dynamic_import`, mas é
grafo de símbolos, não de arquivos — por isso o alcance de arquivo foi medido com o scan próprio.

## 3. Funcionalidade perdida (A)

| ID    | Função             | Onde                       | Impacto no negócio                                                                                                                                                                | Destino                                                                  |
| ----- | ------------------ | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| S-402 | `COR_VISIBILIDADE` | `src/lib/visibility.ts:20` | Na lista de empresas e de campanhas não dava para ver que um registro está privado ou restrito ao time; o vendedor não entendia por que um colega não enxergava o mesmo registro. | LIGADO — [PR #688](https://github.com/adm01-debug/Promo_Lux_V2/pull/688) |

### S-402 — `COR_VISIBILIDADE` (`src/lib/visibility.ts:20`)

- **O que é:** mapa de cores criado para a UI e nunca importado.
- **Evidência:** criado em `37099ae` ("feat: visibilidade por registro (privado/time/org) - A4", #650) junto
  com `ROTULO_VISIBILIDADE` e `DESCRICAO_VISIBILIDADE`; o cabeçalho do arquivo (`src/lib/visibility.ts:1-3`)
  diz "aqui ficam só rótulos e cores para a UI não duplicar texto em cada tela". Os outros quatro exports do
  arquivo estão vivos (`EditCompanyDialog.tsx:18`, `CampaignsView.tsx:20`); só o de cor ficou sem importador.
  O fio já estava quase inteiro: `CompaniesView.tsx:59` seleciona `visibility` do banco, `:94` declara a
  coluna no tipo da linha e `:104` a carrega — e nenhum componente a exibia; `CampaignsView.tsx:293` lia o
  valor só para preencher o `Select` do diálogo de edição.
- **Banco (leitura):** `public.companies.visibility` e `public.campaigns.visibility` são `text NOT NULL
DEFAULT 'org'`, e a política de `SELECT` das duas (`Members view companies` / `Members view campaigns`)
  chama `pode_ver_registro(visibility, user_id, organization_id)`. Fonte: snapshot do projeto oficial
  `pttzwlbidamibjssqiqb` em `origin/contexto:docs/contexto/supabase/snapshot.json`, gerado 2026-12-16.
- **Onde foi ligado:** novo `src/components/lux/SeloVisibilidade.tsx`, usado em
  `src/components/lux/companies/CompanyTableRow.tsx:90` (ao lado do nome da empresa na tabela) e em
  `src/components/lux/CampaignsView.tsx:496` (ao lado do selo de status no card da campanha). O selo só
  aparece quando a visibilidade **não** é `org`: `org` é o padrão de toda linha e um selo em todas elas
  seria ruído sem informação. A autorização continua inteira no banco; aqui é só exibição.
- **Estado: no ar.** PR #688 mergeada em `main` por squash como `29417eb`; o deploy de produção da Vercel
  para esse commit (deployment `8618333797`, `Production`) voltou `success` em 2026-12-17T00:55:10Z.
  Conferido no pacote servido, não só no status: `https://promo-lux-v2.vercel.app/assets/Index-DUiYmPBN.js`
  referencia `assets/SeloVisibilidade-OpEthc1S.js` — um chunk que só existe por causa desta mudança — e os
  chunks `CompaniesView-BpH03XjZ.js` e `CampaignsView-xpkgT63B.js` importam esse mesmo arquivo.
  `GET /assets/SeloVisibilidade-OpEthc1S.js` devolve 200 com 1.022 bytes contendo os três rótulos
  (`Organização` / `Meu time` / `Só eu`), as três classes de `COR_VISIBILIDADE` e o retorno `null` para `org`.
- **Verificado:** `npx tsc --noEmit -p tsconfig.app.json` exit 0; `npx eslint` nos 5 arquivos tocados exit 0;
  `npx vitest run` em `SeloVisibilidade.test.tsx`, `CompanyTableRow.test.tsx`, `CampaignsView.test.tsx` e
  `CompanyTable.test.tsx` → 4 arquivos, 32 testes, todos passaram.

## 4. Os 3 itens A de 14/12 — todos ligados na `main`

| ID de 14/12 | Função             | Onde está ligado agora                                                                          |
| ----------- | ------------------ | ----------------------------------------------------------------------------------------------- |
| S-014       | `runWithOrgRetry`  | `src/components/lux/EditCompanyDialog.tsx:15` (import) e `:307` (chamada)                       |
| S-092       | `resetEmailSchema` | `src/hooks/useLoginForm.ts:5` (import) e `:157` (`safeParse` no "esqueci a senha")              |
| S-224       | `rotuloDoGatilho`  | `src/components/lux/workflows/WorkflowCard.tsx:21` (import) e `:260` (chips do ramo só leitura) |

Os dois que a auditoria anterior deixou "LIGADO no código, deploy BLOQUEADO" (`useCircuitBreakerSnapshots`,
`useWebScrapeExtract`) também não aparecem mais como exports sem uso.

## 5. Duplicatas (B) e código morto (C)

Nada foi apagado, renomeado ou refatorado — a regra desta auditoria é só relatar. Detalhe linha a linha em
[`itens.csv`](./itens.csv), colunas `categoria`, `evidencia` e `destino`.

**B — duplicata/substituído (9):**

| Onde                                                                    | Versão viva que faz o mesmo                                |
| ----------------------------------------------------------------------- | ---------------------------------------------------------- |
| `src/integrations/lovable/index.ts` (arquivo inteiro)                   | `src/hooks/useLoginForm.ts:77` (login pelo Supabase)       |
| `src/hooks/useMembershipAuditLog.ts:69 useMembershipAuditLog`           | `useMembershipAuditLogPaged` (`MembershipAuditLog.tsx:69`) |
| `src/hooks/useLeadScores.ts:17 TIER_LABEL`                              | constante equivalente já em uso                            |
| `src/hooks/useLostReasons.ts:124 isLostStage`                           | checagem inline no mesmo fluxo                             |
| `src/lib/dlq/classify.ts:67 dlqCategoryRetryable`                       | helper equivalente vivo                                    |
| `src/lib/resilience/simulator.ts:60 DEFAULT_BREAKER`                    | `DEFAULT_BREAKER_SIM` (limites divergentes)                |
| `src/components/lux/command-palette/commandPaletteData.ts:9 VIEW_ICONS` | constante substituída                                      |
| `src/components/lux/ViewSkeleton.tsx:7 TableSkeleton`                   | alias sem uso                                              |
| `src/components/lux/StepProgress.tsx:74 ActionFeedback`                 | substituído por `toast`                                    |

**C — morto (6):** `src/lib/constants.ts` (arquivo inteiro), `src/lib/mcp/supabase.ts:34 requireAuth`,
`src/lib/orgErrorHandler.ts:259 getCurrentCorrelationId`, `src/lib/resilience/scenarios.ts:55 transientCount`,
`src/components/lux/PageTransition.tsx:57 MotionSection`,
`src/components/lux/lusha/LushaCookieHealthBanner.tsx:94 LushaCookieHealthOk`.

## 6. Rotas registradas sem link no menu (8, todas intencionais)

| Rota                      | Por que não tem link                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `/login`                  | `src/App.tsx:210` — alvo do redirecionamento do `ProtectedRoute`                                                                |
| `/reset-password`         | `src/App.tsx:228` — alvo do e-mail de recuperação de senha                                                                      |
| `/invite/:token`          | `src/App.tsx:236` — alvo do e-mail de convite                                                                                   |
| `/survey/:token`          | `src/App.tsx:288` — alvo do e-mail de pesquisa                                                                                  |
| `/.lovable/oauth/consent` | `src/App.tsx:220` — consentimento OAuth do MCP, chega por redirecionamento (R-1 de 14/12)                                       |
| `/embed/bi`               | `src/App.tsx:322` — alvo do iframe; o snippet é gerado na aba "BI embutido" (`IntegrationsView.tsx:45,54` → `BiEmbedPanel.tsx`) |
| `/lusha`                  | `src/App.tsx:319` — redirecionamento antigo para `?view=lusha` (R-2 de 14/12)                                                   |
| `/espelho`                | `src/App.tsx:320` — redirecionamento antigo para `?view=espelho` (R-3 de 14/12)                                                 |

As demais rotas com tela própria (`/monitoring`, `/admin/companies`, `/ajuda`) estão no menu
(`src/components/lux/layout/nav-items.ts:117,112,120`), `/settings/cnpj` é alcançada por
`src/components/lux/SettingsView.tsx:417`, e `/status` e `/privacidade` têm link em
`src/components/lux/auth/LoginCard.tsx:182,198` e `src/pages/HelpCenter.tsx:151,154`.

As 24 telas internas (`?view=`) estão todas registradas em `src/lib/viewRegistry.ts` e todas têm entrada em
`src/components/lux/layout/nav-items.ts` — `Record<View, …>` nas duas pontas faz o TypeScript recusar uma
tela nova que não seja ligada nos dois lugares, que é o que impede o padrão "`cadastros-nav-items`" de voltar.

## 7. Itens com arquivo em PR aberta (não tocados)

Nenhum item A caiu em arquivo de PR aberta. Para registro, os órfãos de categoria D que estão em arquivos
com PR aberta no momento da varredura: `src/components/lux/map/MapMarkerIcons.tsx` (`goldIcon`, `greenIcon`,
`redIcon`) em [#682](https://github.com/adm01-debug/Promo_Lux_V2/pull/682) e
`src/integrations/supabase/withOrg.ts:361 fromOrg` em
[#667](https://github.com/adm01-debug/Promo_Lux_V2/pull/667) e
[#665](https://github.com/adm01-debug/Promo_Lux_V2/pull/665). Como são D, não exigiriam ação de qualquer forma.

## 8. NÃO VERIFICADO

- **A tela aberta no navegador, com um registro restrito de verdade.** O código está provadamente no ar
  (abaixo), mas o selo só aparece em registro com `visibility` diferente de `org`, e esta sessão não tem
  credencial de usuário do app para abrir a lista autenticada.
- **Comportamento do selo com dado real de produção.** As telas foram cobertas por teste automatizado
  (32 testes verdes), não por acesso ao `https://promo-lux-v2.vercel.app` autenticado — esta sessão não tem
  credencial de usuário do app.
- **Quantas empresas e campanhas estão hoje com `visibility` diferente de `org`.** O snapshot do banco traz
  o schema e as políticas, não a contagem por valor de coluna, e esta sessão não tem MCP de SQL para o
  projeto oficial `pttzwlbidamibjssqiqb` (regra do `AGENTS.md`, seção Banco). Se nenhum registro estiver
  restrito hoje, o selo existe e não aparece — correto, mas sem efeito visível até alguém restringir um registro.

## 9. Varredura profunda: o que nenhum scan de export enxerga

As seções 1-8 medem **alcance de arquivo e uso de export**. Esse tipo de scan não vê a classe de defeito
mais cara deste repositório: o módulo _é_ importado, o export _é_ usado, e mesmo assim a funcionalidade não
chega ao usuário — o componente está montado fora do provider que ele precisa, o campo do hook não é
desestruturado, o controle escreve numa linha que não existe, a edge function existe e ninguém a invoca.

Para cobrir isso rodei 12 agentes em paralelo (6 buscadores por ângulos independentes + 6 refutadores
adversariais, 332 chamadas de ferramenta, ~25 min). Dos 16 achados brutos, 12 sobreviveram à refutação.
Os ângulos: provider/contexto montado fora do lugar; campo de hook exportado e não consumido; controle de UI
que escreve no vazio; edge function sem invocador; aba/diálogo/drawer sem gatilho; atalho de teclado
anunciado sem listener.

### 9.1 Funcionalidade perdida (A) — 4 achados

| ID   | O que o usuário perdia                                                                                                           | Causa (arquivo:linha)                                                                                                                                         | Destino                                                                   |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| P-01 | Com edição pendente, clicar no menu **não fazia nada** — sem aviso, sem navegar. Pegava Configurações, IPC, Campanhas e Empresa. | `<UnsavedChangesDialog />` montado em `src/App.tsx:372`, fora do `<UnsavedChangesProvider>` que só abre em `:379`                                             | LIGADO — [PR #691](https://github.com/adm01-debug/Promo_Lux_V2/pull/691)  |
| P-02 | O admin só descobria o tamanho do export de auditoria depois de baixar, ou quando o export estourava o teto no meio.             | `countLogs` pronto em `src/hooks/useAuditLogExport.ts:50` e não desestruturado em `AuditLogExportPanel.tsx:17`                                                | LIGADO — [PR #692](https://github.com/adm01-debug/Promo_Lux_V2/pull/692)  |
| P-03 | O switch do Chaos Engineering aparecia cinza e "desligado", sem dizer que não havia nada para ligar.                             | a linha global de `chaos_scrape_enabled` nunca foi semeada e o painel só fazia UPDATE por id (`ChaosEngineeringPanel.tsx:62-66,139`)                          | LIGADO — [PR #693](https://github.com/adm01-debug/Promo_Lux_V2/pull/693)  |
| P-04 | O interruptor "Places API (New)" grava a flag certa e o worker a lê, mas **nada no app invoca** a edge `gmaps-places-search`.    | `supabase/functions/gmaps-places-search/index.ts:80` lê a flag; o único lugar que cita a função no front é a lista de latências (`ScrapeLatencyPanel.tsx:15`) | EM PR ABERTA [#679](https://github.com/adm01-debug/Promo_Lux_V2/pull/679) |

**P-04 não foi tocado por regra.** Ligar o fio exige mexer em `src/components/lux/GmapsScraperView.tsx` e
`src/lib/api/gmaps.ts`, os dois dentro da PR aberta #679 (`gmaps.ts` também na #682). Além disso é decisão de
custo do dono: cada consulta é uma chamada paga da Places API no tier "pro" (`FIELD_MASK` em
`gmaps-places-search/index.ts:30-40`, teto de 240/hora por organização em `:27`). Quando a #679 mergear, o
trabalho é rotear a busca para a edge quando a flag estiver ligada.

### 9.2 Duplicata/substituído e morto (B/C) — 8 achados, só relatório

| Onde                                                                     | O que acontece                                                                                                                                                                                                               | Cat. |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| `src/hooks/useMFA.ts` (`enroll`, `unenroll`, `challenge`)                | `MFASetup.tsx` refaz cadastro e remoção com `supabase.auth.mfa` cru; do hook só `MFAVerify.tsx:29` usa (`factors`, `verify`)                                                                                                 | B    |
| `src/hooks/useAutomationsMonitor.ts:105-115`                             | baixa até 100 linhas inteiras (`select("*")`) de `scrape_dead_letter` por atualização só para virar o número de `kpis.errors` (`:180`) — o único consumidor (`AutomationsRealtimeView.tsx:17`) nem desestrutura `deadLetter` | B    |
| `src/hooks/useDealPredictions.ts:42,47` (`totalWeighted`)                | soma calculada a cada render e lida só pelo mock de um teste (`DealsView.currency.test.tsx:28`)                                                                                                                              | B    |
| `src/hooks/usePermissions.ts` (`isOwner`/`isManager`/`isSDR`/`isViewer`) | as telas usam `can()`; os quatro atalhos de papel não têm consumidor (as ocorrências de `isOwner` em `MemberRow.tsx` são prop própria, vinda de `OrganizationsView.tsx:514`)                                                 | B    |
| `StakeholderEditDialog.tsx:50,216` (`companyNome`)                       | a prop existe e o texto usa, mas os dois usos reais (`StakeholderFinderView.tsx:531,537`) não a passam: a descrição cai no genérico. Só o teste passa                                                                        | B    |
| `src/components/lux/AppBreadcrumbs.tsx:104`                              | o tooltip promete "Avançar (Alt+→)" e não existe listener: `ArrowRight` em `src/` só aparece como ícone do lucide. O botão funciona; o atalho anunciado, não                                                                 | C    |
| `src/hooks/useKeyboardShortcuts.ts:73-76`                                | `if (e.key === "?" \|\| e.key === "/")` com corpo vazio                                                                                                                                                                      | C    |
| botão "Reprocessar com reviews individuais"                              | refutado como A: o caminho existe e funciona; é duplicata de um fluxo vivo                                                                                                                                                   | B    |

### 9.3 Refutados (não eram defeito)

`WorkflowEditor` em modo só leitura, a tabela `workflow_run_events`, `api_latency_snapshots` e o item de menu
do "espelho" entraram como suspeitos e caíram na refutação: todos têm consumidor vivo. O do espelho é o caso
mais instrutivo — a tela está ligada por `src/App.tsx:320` e por `nav-items.ts`; o que parecia ausência era a
rota antiga `/espelho` redirecionando para `?view=espelho`.
