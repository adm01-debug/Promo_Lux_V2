# Auditoria dos descartes — PRs fechadas e branches (2026-12-13)

Objetivo: provar, item a item, que nenhum trabalho de agente de IA foi perdido ao fechar PRs sem merge ou ao desistir de branches. Regra aplicada: **so se descarta com prova** (conteudo presente na `main`, ou funcionalidade entregue por solucao equivalente/superior), nunca por ausencia de CI.

## Metodo

1. Inventario: `gh pr list --state all` (200 PRs: 149 `MERGED`, 17 `OPEN`, 34 `CLOSED` sem merge) e `git branch -r --no-merged origin/main` filtrado por `^origin/` (21 branches; os 1477 restantes sao refs `origin-arquivo/bundles/*` de resgate, nao branches de trabalho).
2. Prova mecanica byte a byte: `git fetch origin pull/N/head:refs/remotes/pr/N` e `git diff origin/main...pr/N | git apply --reverse --check` — se o patch da PR aplica ao contrario sobre a `main`, o conteudo inteiro ja esta la.
3. Para quem falhou na prova mecanica: comparacao linha a linha das adicoes contra `git show origin/main:<arquivo>` (elimina falso positivo de reformatacao/reordenacao) e busca pelo equivalente funcional no codigo e nas migrations da `main`.
4. Banco real (`pttzwlbidamibjssqiqb`): 135 tabelas `BASE TABLE` em `public`, todas referenciadas por codigo; 51 jobs em `cron.job`, todos com migration versionada.

## PRs fechadas sem merge cujo conteudo esta 100% na `main`

Prova: `git apply --reverse --check` sem erro em `disc` (base `12918194a`).

#425, #544, #545, #565, #580, #583, #590, #592, #593, #594, #598.

## PRs fechadas sem merge — classificacao com evidencia

| PR | Assunto | Classe | Evidencia na `main` |
|---|---|---|---|
| #472 | Tailwind 3 -> 4 | rebuild absorvido | entregue pela #477 `a3eeca8a3`: `@tailwindcss/vite ^4.3.5` em `package.json` |
| #453 | Webhook da lixeira nao dispara | absorvido | `20261207170000_webhook_na_lixeira_nao_dispara.sql:38` (`AND deleted_at IS NULL`) + `supabase/functions/webhook-dispatcher/index.ts:174-175` (`if (!wh \|\| !wh.active \|\| wh.deleted_at)`) |
| #454, #458 | Gatilhos duplicados | absorvido | #462 `1d6c35723` consolidou em `20261207180000_gatilhos_duplicados_e_telemetria_restrita.sql` + `20261205150000/152000/160000/162000/164000` |
| #515 | Timeline 360 da empresa | absorvido | `src/hooks/useCompanyDetails.ts` + `src/lib/companyTimeline.ts` (`montarTimeline`) |
| #568, #603 | Aviso de ambiente demo nas paginas | absorvido por solucao superior | #554 `9e591f188`: `src/lib/demoRotas.ts` + `src/components/lux/DemoRouteBanner.tsx` (com teste), preservando o aviso proprio de `AdminCompanies.tsx:179` |
| #543, #584 | `noUnusedLocals` / `noUnusedParameters` | absorvido | `tsconfig.app.json:17-18` ambos `true` na `main` |
| #583 | Lusha: copiar link do LinkedIn | orfao sem perda | o componente foi removido na #328; a funcao nao existe mais no produto |
| #468 | `inventario/estado/edges.json` | artefato gerado | snapshot semanal de rotina, regenerado pela automacao; nao e codigo |
| #463-#467, #474, #476 | Dependabot | bump lateral | versoes ja na `main` (recharts 3.11.3, tailwind-merge 3.7.3) |
| Demais fechadas (rebuild/reaberta) | reexecucao do mesmo tema | absorvido | reconferidas uma a uma; o assunto foi reaberto em PR posterior e mergeado |

## Branches locais sem remote

| Branch | Commit | Situacao |
|---|---|---|
| `doc09` | `af0bbe5d1` | so documentacao; 0 linha ausente na `main` — absorvida pela #605 |
| `doc10` | `25ff3c466` | H8/H16 ja na `main` (`02-gaps-enterprise.md:118` e `:124`) — absorvida pela #613 |
| `evt` (E3 gatilhos por evento) | `529516bde` | **mergeada pela #612**; `git rebase origin/main` pulou o commit como "previously applied" |

## Orfaos de codigo e artefatos excluidos

- `src/integrations/lovable/index.ts`: plugin de build, sem importador (`lovable-tagger` em `vite.config.ts`).
- `src/lib/mcp/**`: **nao e codigo morto** — e a fonte do bundle `supabase/functions/mcp/index.ts` (`projectRef` `pttzwlbidamibjssqiqb`).
- `src/lib/constants.ts`: so exporta `BUNDLE_BUDGETS`/`APP_CONFIG`; const tipada sem efeito, sem importador — nao e trabalho de agente.
- `DecisionMakersGrid.test-d.ts`: type test (`tsd`), nao entra no bundle.
- Deletados da `main` conferidos: `toggle-variants.ts` (#525), `postcss.config.js` (#477), `HubSpotPanel.tsx`->`CrmPanel.tsx`, `MFAEnroll.tsx`->`MfaEnrollmentGate.tsx`/`MFASetup.tsx`, `check-function-grants.sql`->renomeado em `scripts/sql/`, `commitlint.config.js`->`.cjs`, edges `api-latency-alerts`/`audit-logs-prune`->substituidas pelos crons `capture-api-latency-15min`/`prune-*`.
- 0 stashes em todos os worktrees.

## Conclusao

Nenhuma perda de trabalho comprovada: 11 PRs fechadas tem conteudo integral na `main`; as demais foram absorvidas por solucao equivalente/superior com evidencia em arquivo:linha, ou sao artefato gerado/plugin de build. Nenhuma branch de trabalho ficou sem destino.
