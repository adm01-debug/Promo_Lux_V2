# GitHub (perímetro, CI, workflows) — referência para agentes

Ler quando mexer em settings do repo, branch protection, `.github/workflows/`, ou quando um merge ou um
workflow falhar de forma estranha.

## Escrita no GitHub

- Repo `adm01-debug/Promo_Lux_V2` (grafia canônica; a API aceita `promo_lux_v2`), branch `main`, **público**
  (`gh repo view --json visibility` → `PUBLIC`, 2026-11-29).
- **Escrita: somente MCP `GITHUB - MCP - FOREVER`** (`github_push_files`). O MCP padrão do GitHub retorna
  403 em write. `github_push_files` sobrescreve o arquivo — mande o conteúdo integral com apenas a mudança
  semântica, e confira depois que o arquivo remoto bate com o que você testou. Ele aceita `files` e `delete`
  no mesmo commit (1 commit atômico).
- `git push`/`gh` só quando o repo estiver entre as fontes autorizadas da sessão; fora disso o proxy devolve
  403 e a escrita vai pelo MCP.
- Commits: Conventional Commits `<tipo>(<escopo>): <assunto>`. **Nenhum hook valida isso**: `.husky/` tem só
  `pre-commit`; o `commitlint` está instalado com config duplicada (`commitlint.config.cjs` **e**
  `commitlint.config.js`) e nada o chama. Siga o padrão mesmo assim.
- Para listar PRs abertas com os arquivos que tocam numa chamada só, use `github_graphql`
  (`pullRequests(states:OPEN){ nodes { number files { nodes { path } } } }`):
  `github_list_pull_requests` devolve o repositório inteiro em cada nó e estoura o contexto.

## Perímetro do GitHub — estado canônico

**Regra:** qualquer mudança nos campos abaixo atualiza **esta tabela** no mesmo PR.

| Campo | Estado canônico (medido) | Como conferir |
|---|---|---|
| Branch protection | **há ruleset ativo** `main - pull request e checks obrigatorios` (`id` 27261319): PR obrigatória, histórico linear, não-fast-forward, proibição de deletar a branch | `gh api repos/adm01-debug/Promo_Lux_V2/rulesets` |
| Required checks | **3**: `quality-gate` · `Security Scan (console.log + hardcoded secrets)` · `Database Guards (Grants/RLS + Audit Triggers)` | `gh api repos/adm01-debug/Promo_Lux_V2/rulesets/27261319` |
| Review obrigatório | nenhum | idem |
| Merge | `allow_squash_merge=true` · `allow_merge_commit=true` · `allow_rebase_merge=true` | idem |
| `delete_branch_on_merge` | **`false`** — a branch sobrevive ao merge; apague você mesmo | idem |
| `allow_auto_merge` | **`false`** — não existe auto-merge aqui | idem |
| Environments | `staging` e `production` usados por `db-migrations.yml`; "Required reviewers" em `production` é **NÃO VERIFICADO** (configuração de org, fora do repo) | API / painel |
| Workflow Copilot PR Reviewer | `dynamic/agents/copilot-pull-request-reviewer`, ativo — gerenciado pela plataforma, fora do repo | `docs/estado/05-infra-ci-testes.md` §5 (medido em 2026-08-16, não reconferido) |

**Consequência prática:** há CI que conclui e 3 checks obrigatórios, mas a CI **confirma**, não descobre erro.
O critério utilizável antes do push é **os gates locais (`lint`, `tsc`, `vitest`) passando no que você tocou** —
rode e cite a saída na PR. Como o ruleset proíbe `deletion`, o squash-merge não apaga a branch: apague depois
manualmente (ou aceite que fica, o que não afeta nada).

## Workflows — estado real, não aparência

São **11** arquivos em `.github/workflows/` (medido em 2026-11-29): `ci.yml`, `db-migrations.yml`,
`edge-tests-daily.yml`, `edge-functions-deploy.yml`, `functions-retirement.yml`, `deploy-watchdog.yml`,
`production-smoke.yml`, `dependency-review.yml`, `automation-local.yml`, `contexto.yml` e
`inventario-estado-semanal.yml`.

**Todos concluem com sucesso.** Últimas 5 execuções de cada um (evidência:
`gh api repos/adm01-debug/Promo_Lux_V2/actions/workflows/<id>/runs?per_page=5`):

| Workflow | Últimas execuções |
|---|---|
| CI Pipeline | success, success, failure, success, success |
| Database Migrations | success, success, success, cancelled, success |
| Edge Functions Daily Tests | success ×5 |
| Edge Functions Deploy | pending, success, success, cancelled, success |
| Functions Retirement | success ×2 |
| Deploy Watchdog · Production Smoke · Dependency Review · Automação local · Contexto · Inventário | success ×5 |

Uma falha isolada numa janela de 5 não significa esteira quebrada — leia o run com
`gh run view <id> --log-failed` antes de concluir qualquer coisa.

### Armadilhas já medidas (não repita o diagnóstico)

1. **Nenhum arquivo está em base64 hoje.** `ci.yml` tem 162 linhas de YAML legível e `name: CI Pipeline`;
   `scripts/check-anon-grants-view.sh` tem 43 linhas e é executável. A corrupção em base64 descrita nas
   auditorias antigas **foi corrigida**; se algum arquivo voltar a nascer como base64, é regressão.
2. **O que ainda trava merge não é CI vermelha, é `mergeStateStatus=BEHIND`**: a `main` anda rápido, então
   rebase antes de mergear. `UNSTABLE` (Vercel NEUTRAL, Supabase CANCELLED/SKIPPED) **mergeia**.
3. **`gh pr merge N --squash --delete-branch` falha** com o ruleset `deletion` ativo, e o erro aparece
   disfarçado de "required status checks are expected". Use `gh pr merge N --squash` sem `--delete-branch`.
4. **O e2e (Playwright) não roda em nenhum workflow.** `e2e/*.spec.ts` só executa localmente
   (`npm run test:e2e`, porta 8080) e, numa máquina onde a 8080 está ocupada, com `E2E_BASE_URL` apontando
   para outro Vite. Verde na CI **não** cobre e2e.
## Guards que você pode rodar antes do PR

- `node scripts/ci/check-claude-md-integrity.mjs` — exige os cabeçalhos do `AGENTS.md` e barra o conjunto
  `AGENTS.md` + `CLAUDE.md` + `docs/agentes/*.md` encolher >30% (ou qualquer arquivo vigiado encolher >50%).
  Rode sempre que mexer em `AGENTS.md` ou `docs/agentes/`.
- `npm run db:lint` (`scripts/check-migrations.sh`) — nomes, ordem e conteúdo das migrations, sem tocar banco.
- `npm run test:grants`, `npm run test:audit-triggers`, `bash scripts/check-security-definer.sh`,
  `bash scripts/check-queue-kind-coverage.sh` — **só com `SUPABASE_DB_URL` exportada** (ver armadilha 3).
