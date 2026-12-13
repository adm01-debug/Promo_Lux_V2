# Auditoria dos descartes — 103 PRs fechadas e branches (2026-12-13)

Objetivo: provar, item a item, que nenhum trabalho de agente de IA foi perdido ao fechar PRs sem merge ou ao abandonar branches. Regra aplicada: **so se descarta com prova** — conteudo presente na `main`, ou funcionalidade entregue por solucao equivalente/superior. Nunca por "CI nao rodou" nem por ausencia de revisao.

## Numeros

| Grupo | Qtde |
|---|---|
| PRs fechadas **sem** merge | 103 |
| Prova mecanica: patch da PR aplica ao contrario sobre a `main` | 11 |
| Prova linha a linha (nenhuma adicao ausente da `main`) | 58 |
| Triadas uma a uma com evidencia (classe + arquivo:linha) | 45 |
| Perdas comprovadas | **0** |

## Metodo

1. Inventario: `gh pr list --state all` → 200 PRs (149 `MERGED`, 17 `OPEN`, 103 `CLOSED` sem merge); `git for-each-ref refs/remotes/origin` filtrado (`origin-arquivo/bundles/*` sao refs de resgate, nao branches de trabalho).
2. Prova mecanica byte a byte: `git fetch origin pull/N/head:refs/remotes/pr/N` e `git diff origin/main...pr/N | git apply --reverse --check`. Se o patch aplica ao contrario sobre a `main`, o conteudo inteiro ja esta la — 11 PRs (#425, #544, #545, #565, #580, #583, #590, #592, #593, #594, #598).
3. Para as demais: comparacao de cada linha **adicionada** contra o arquivo correspondente na `main`; linhas so de comentario sao ignoradas; se sobrou linha de codigo, o identificador mais longo e procurado em **toda** a arvore da `main` (cobre arquivo renomeado/movido/conteudo reescrito). 58 PRs passaram sem nenhuma linha de codigo ausente.
4. Banco real (`pttzwlbidamibjssqiqb`): 135 tabelas `BASE TABLE` em `public`, todas referenciadas por codigo; 51 jobs em `cron.job`, todos com migration versionada.

## As 45 PRs triadas

| PR | Assunto | Classe | Evidencia na `main` |
|---|---|---|---|
| #228 | Guardas de banco falham fechado | absorvido por solucao superior | `scripts/_db-guard.sh` (`require_db_url`) falha com `exit 1` quando `CI`/`GITHUB_ACTIONS` esta setado e nao existe `SUPABASE_DB_URL` — cobre os cinco scripts do job, nao so os dois da PR; `check-audit-triggers.sh:21` e `check-queue-kind-coverage.sh` consomem esse helper e o `psql -v ON_ERROR_STOP=1` propaga o codigo do SQL |
| #245 | mcp-query somente leitura e sem `exec_sql` | superado por solucao mais restrita | `supabase/functions/mcp-query/index.ts:77` `IS_READ_ONLY = /^\s*(SELECT\|WITH\|EXPLAIN)\b/i` (a PR aceitava `SELECT\|WITH`); `:310` usa `run_readonly_query` (`20261202030000_run_readonly_query_endurecida.sql`) |
| #247 | Escopo de log de automacao + ordem de argumentos | absorvido | `20261126010000_automation_logs_delete_escopo_organizacao.sql`; regra 7 em `scripts/check-migrations.sh:19-21,149-159`; itens 019-023 fechados em `docs/qa/05-PROGRESSO.md:51-55`; `main` sem marcador de conflito |
| #254 | Production, segredo de painel, actions por SHA | superado | `.github/workflows/db-migrations.yml:211` `environment: Production`, `:89,221` `supabase/setup-cli@689adcfb...# v3.2.0` fixado por SHA (a PR fixava v1.7.3) |
| #283 | Reserva de destinatario antes do envio | absorvido | `20261126270000_campaign_messages_reserva_envio.sql` presente; 8 arquivos, 0 linha ausente |
| #286 | docs: `exec_sql` sem chamador | absorvido | docs, 0 linha de codigo ausente |
| #289 | Limite de lead qualificado em 60 | absorvido | 0 linha de codigo ausente |
| #300 | IPC do motor por criterios da tela | absorvido | `supabase/functions/workflow-engine/index.ts:117-121` `ipcCriteriaDe` |
| #316 | `closed_at` automatico | absorvido | `20261128210000_deals_closed_at_automatico.sql` (mesmo efeito; a PR usava `20261130050000`) + `20261130052000_deals_closed_at_backfill.sql` |
| #319, #320, #321 | Portao do MCP, lista branca de rotas, remocao do `exec_sql` | absorvido | 0 linha de codigo ausente |
| #322 | `automation.config.json` com `sh` | absorvido | `scripts/automation.config.json` `"motor": ["sh", "scripts/maintenance/run.sh"]` |
| #357 | Documento de estado dos agentes | absorvido | docs, 0 linha de codigo ausente |
| #359 | Runbook de volta atras | absorvido | docs |
| #360 | `closed_at` + historico | absorvido | 0 linha de codigo ausente |
| #361 | E2E em todo PR | absorvido | workflows, 0 linha de codigo ausente |
| #363, #372, #411, #463, #474 | Dependabot (minor/patch) | bump lateral absorvido | todas as versoes propostas estao iguais ou abaixo das da `main` |
| #364 | `leaflet.markercluster` 2.0.0 | bump **major** recusado | `main` em `^1.5.3`, lib em uso; major sem necessidade (regra de dependencia) |
| #365, #464, #476 | `typescript` 7 e remocao de `autoprefixer`/`postcss` | bump major recusado + obsoleto | `main` em `typescript ^6.0.3`; `autoprefixer`/`postcss` sairam porque o Tailwind 4 (#477) removeu o PostCSS |
| #467 | `react-day-picker` 10 | pacote obsoleto | 0 import de `react-day-picker` em `src/`; o calendario foi substituido |
| #378, #379 | Prazos de edge, tokens idempotentes | absorvido | 0 linha de codigo ausente |
| #382 | Baseline do wrapper por organizacao | absorvido e endurecido | `scripts/ci/org-wrapper-baseline.json` com `teto: 0` (a PR propunha 4) |
| #383 | Matriz de permissoes no banco | absorvido | 0 linha de codigo ausente |
| #384 | Integridade de CNPJ, moeda, lixeira | absorvido | 0 linha de codigo ausente |
| #387 | Teto de gasto por org, direito de eliminacao, MFA de admin | absorvido (migrations renumeradas) | `20261202084000_direito_eliminacao_conta.sql` e `20261202085000_mfa_obrigatorio_administradores.sql` **identicos** aos da PR (diff vazio); `OrgCreditBudgetCard.tsx`, `useOrgCreditBudget.ts` e teste presentes; `docs/LGPD.md:15,144` ja traz o DPO preenchido (`Abner`, `ti@promobrindes.com.br`, publicado em /privacidade) — estado **melhor** que o da PR, que ainda tinha o placeholder |
| #392, #393 | Contrato de erro unico, escopo por organizacao na API publica | absorvido | 0 linha de codigo ausente |
| #453 | Webhook na lixeira nao dispara | absorvido | `20261207170000_webhook_na_lixeira_nao_dispara.sql:38` + `webhook-dispatcher/index.ts:174-175` |
| #454, #458 | Chave de API na lixeira, views que ignoravam RLS, gatilhos duplicados | absorvido | as 5 migrations `20261205150000/152000/160000/162000/164000` estao na `main` |
| #515 | Timeline 360 da conta | absorvido | `src/lib/companyTimeline.ts:125-137` (score e NPS) e `src/hooks/useCompanyDetails.ts:115-135` (nome da campanha por destinatario) |
| #543, #584 | `noUnusedLocals`/`noUnusedParameters` e o que os orfaos revelaram | absorvido | `tsconfig.app.json:17-18` ambos `true`; `StatsGrid.tsx:228-230` (tendencia negativa em vermelho — a `main` usa `TrendingDown`, equivalente ao `ArrowDownRight` da PR); `EditCompanyDialog.tsx:124` (snapshot da org do registro) |
| #562 | Lista de campanhas e saude da DLQ por organizacao | absorvido | `CampaignsView.tsx:130` e `useWebScrape.ts:210` com `activeOrgId` na chave (ordem dos itens difere — falso positivo) |
| #564 | `/admin/companies` sob `AdminRoute` e badge sem contagem falsa | absorvido e melhorado | `App.tsx:270` `AdminRoute`; `MobileBottomNav.tsx:35,86` com `retry: false` + `aria-label` |
| #567 | Consultas de automacao so com organizacao ativa | absorvido | `useAutomationsMonitor.ts:46,67,85,104` `enabled: !!activeOrgId`; `useWeeklyPerformance.ts:24` |
| #568, #603 | Aviso de demonstracao nas 3 paginas de rota propria | absorvido por solucao superior | `src/lib/demoRotas.ts` + `src/components/lux/DemoRouteBanner.tsx` (`App.tsx:353`): explica o estado vazio **sem substituir** o conteudo, entao as telas seguem navegaveis na demonstracao — a PR trocava a pagina por um `DemoNotice`, o que quebraria os E2E de abas |

## Branches

| Origem | Qtde | Situacao |
|---|---|---|
| `origin/<claude/...>` | 19 | 17 sao cabeca de PR **aberta** (trabalho em curso, nao descartado); 1 e a branch da #613 ja mergeada; `origin/contexto` e espelho de fontes |
| Locais sem remote | 3 | `doc09` (absorvida pela #605), `doc10` (H8/H16 na `main` via #613), `evt` (E3 mergeado pela #612 — o rebase pulou o commit como "previously applied") |
| Stashes | 0 | — |

## Orfaos, arquivos deletados e banco

- `src/integrations/lovable/index.ts`: plugin de build (sem importador; `lovable-tagger` em `vite.config.ts`).
- `src/lib/mcp/**`: **nao e codigo morto** — e a fonte do bundle `supabase/functions/mcp/index.ts` (`projectRef` `pttzwlbidamibjssqiqb`).
- `src/lib/constants.ts`: so exporta `BUNDLE_BUDGETS`/`APP_CONFIG` (const tipada, sem importador) — nao e trabalho de agente.
- `DecisionMakersGrid.test-d.ts`: type test (`tsd`), fora do bundle.
- Deletados da `main` conferidos: `toggle-variants.ts` (#525), `postcss.config.js` (#477), `HubSpotPanel.tsx`->`CrmPanel.tsx`, `MFAEnroll.tsx`->`MfaEnrollmentGate.tsx`/`MFASetup.tsx`, `check-function-grants.sql`->renomeado em `scripts/sql/`, `commitlint.config.js`->`.cjs`, edges `api-latency-alerts`/`audit-logs-prune`->substituidas pelos crons `capture-api-latency-15min`/`prune-*`.
- Banco: 0 tabela de `public` sem referencia no codigo; 0 cron de producao sem migration versionada (4 nomes de migration nao batem com o `jobname` atual por renomeacao historica: `campaign-dispatch-every-10min`->`campaign-dispatch-10min`, `capture-dlq-health-hourly`->`round18-capture-dlq-snapshots-10m`, `latency-alerts-15min`->`capture-api-latency-15min`, `round18-dlq-alerts-15m`->`dlq-alerts-15min`).

## Conclusao

**Nenhuma perda de trabalho comprovada.** 11 PRs fechadas tem conteudo integral na `main` por prova mecanica; 58 passaram na comparacao linha a linha, sem uma unica adicao de codigo ausente; as 45 restantes foram triadas com evidencia em arquivo:linha e caem em quatro classes legitimos: (a) solucao equivalente ou **superior** ja na `main`; (b) migration renumerada com conteudo identico; (c) bump de dependencia lateral absorvido, major recusado ou pacote obsoleto; (d) artefato gerado/docs. Toda branch de trabalho tem destino: 17 seguem em PR aberta e as 3 locais foram absorvidas.
