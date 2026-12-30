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
- Commits: Conventional Commits `<tipo>(<escopo>): <assunto>`. **Validado por hook desde a etapa 282**:
  `.husky/commit-msg` roda `npx --no -- commitlint --edit`, e a config é uma só (`commitlint.config.cjs`;
  a `commitlint.config.js` foi removida porque `package.json` tem `"type": "module"` e o cosmiconfig
  carregava a `.js` como ESM, estourando `module is not defined in ES module scope`). O hook só vale em
  clone que rodou `npm install` (o `prepare: husky` é que aponta `core.hooksPath` para `.husky/`) — não é
  portão de CI. Mensagem fora do padrão é recusada com a lista de problemas do commitlint.
- Para listar PRs abertas com os arquivos que tocam numa chamada só, use `github_graphql`
  (`pullRequests(states:OPEN){ nodes { number files { nodes { path } } } }`):
  `github_list_pull_requests` devolve o repositório inteiro em cada nó e estoura o contexto.

## Gerenciador de pacotes — npm, decidido na etapa 281

**npm é o gerenciador oficial.** Decidido em 2026-12-02 (etapa 281 do `docs/qa/04-PLANO.md`, achado G23-7):
conviviam três travas (`package-lock.json`, `bun.lock`, `bun.lockb`), ou seja três árvores de dependência
possíveis. `bun.lock` e `bun.lockb` foram removidos. O argumento é o CI: todos os workflows instalam com
npm, e nenhum usa bun.

- Reproduzir o CI: **`npm ci --legacy-peer-deps`**. É instalação fiel à trava (não reescreve
  `package-lock.json`) e falha se a trava divergir de `package.json` — medido em 2026-12-02: 774 pacotes,
  lock byte a byte idêntico. `--legacy-peer-deps` continua obrigatório (peer ranges de React 17/18 e
  date-fns 2/3 na árvore; sem a flag, ERESOLVE antes de instalar nada).
- **Não use `npm install` em workflow**: ele resolve a árvore e reescreve a trava (era o achado G8-2).
- `bun` ainda é exigido por **um** script: `npm run generate-audit-pdf` (`bun scripts/generate-audit-pdf.ts`).
  Ele não precisa de trava do bun — roda sobre o `node_modules` que o npm instalou. Nenhum workflow o chama.
- `.husky/pre-commit` usa **node** (`node node_modules/lint-staged/bin/lint-staged.js`), não bun.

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

São **12** arquivos em `.github/workflows/` (medido em 2026-12-02): `ci.yml`, `db-migrations.yml`,
`edge-tests-daily.yml`, `edge-functions-deploy.yml`, `functions-retirement.yml`, `deploy-watchdog.yml`,
`production-smoke.yml`, `dependency-review.yml`, `automation-local.yml`, `contexto.yml`,
`inventario-estado-semanal.yml` e `avisar-falha.yml` (este último é **reutilizável**: só tem
`workflow_call` e nunca roda sozinho — ver "Aviso de falha" abaixo).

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
4. **O e2e (Playwright) roda desde as etapas 284/285 — mas parcialmente.** O job `E2E (Playwright)` do
   `ci.yml` executa `navigation`, `accessibility`, `monitoring-navigation`, `lusha-smoke` e
   `rls-guarantees`. As demais specs exigem Supabase real com org, serviço e credencial de usuário e
   **continuam fora**. Em `rls-guarantees`, os 2 casos de isolamento entre inquilinos se auto-pulam
   enquanto `E2E_USER_A_*`/`E2E_USER_B_*` não existirem como segredos. E o job **não é check obrigatório**
   (o ruleset cobra 3 checks, ver tabela acima) — verde na `main` não prova que o e2e passou.
## Aviso de falha — issue do repositório (etapa 286)

Antes da etapa 286 **nenhum** workflow avisava falha (achado G22-2): o único `if: failure()` do repositório
escrevia no resumo da execução, que só aparece para quem abre a página do Actions.

- Canal: **issue deste repositório**, com título fixo. Não exige segredo novo e o GitHub já manda e-mail de
  issue nova para quem acompanha o repositório. Não há webhook de Slack nem SMTP configurado aqui — se o
  dono quiser Slack/e-mail transacional, é ele que cadastra o segredo.
- Implementação: `.github/workflows/avisar-falha.yml` (`workflow_call`, entradas `workflow` e `titulo`).
  O job que chama precisa conceder `issues: write`.
- Quem chama hoje: `ci.yml` (`[ci] CI Pipeline falhou na main`, só em **push na `main`** — em PR a falha já
  aparece no PR) e `production-smoke.yml` (`[producao] Smoke test de producao falhou`).
- `producao-x-main.yml` (segunda, 10:41 UTC, só leitura) compara migrations (número e nome), funções e a
  última publicação com a `main`; divergência abre `[producao] Producao diferente da main`, pelo `vigia-rotinas.yml`.
- Idempotente: enquanto a issue de título fixo estiver aberta, a falha seguinte entra como **comentário**.
  **Fechar é manual** — de propósito: fechar sozinho esconderia uma falha que voltou. Mesmo padrão de
  `deploy-watchdog.yml`, que por ser vigia de estado fecha sozinho.

## Smoke de produção — agendado **e** por deploy (etapa 287)

`production-smoke.yml` roda em três gatilhos: `schedule` (09:00 UTC), `workflow_dispatch` e
**`deployment_status`**. O deploy do front não é feito por workflow — a Vercel publica no merge em `main` —,
então o gatilho pós-mudança é o Deployment do GitHub que a Vercel cria. O job filtra
`deployment_status.state == 'success'` **e** `deployment.environment == 'Production'` (medido em 2026-12-02:
a Vercel usa `Production` para produção e `Preview` para PR); sem esse filtro cada preview de cada PR
disparava o smoke. Armadilha do GitHub: workflow disparado por `deployment_status` roda **sempre** a versão
do arquivo na branch default — o gatilho só passa a valer depois do merge.

## Guards que você pode rodar antes do PR

- `node scripts/ci/check-claude-md-integrity.mjs` — exige os cabeçalhos do `AGENTS.md` e barra o conjunto
  `AGENTS.md` + `CLAUDE.md` + `docs/agentes/*.md` encolher >30% (ou qualquer arquivo vigiado encolher >50%).
  Rode sempre que mexer em `AGENTS.md` ou `docs/agentes/`. **Desde a etapa 289 está no `quality-gate`**
  (com `CLAUDE_MD_BASE=origin/main`), logo não é mais só conferência manual.
- `npm run test:coverage` — desde a etapa 283 é o que o `quality-gate` roda no lugar de `npm run test`:
  mesma suíte, e reprova se a cobertura cair abaixo da catraca de `vitest.config.ts`. O limite declarado
  era 70% e nunca era cobrado; o piso medido na `main` em 2026-12-02 foi statements 57.45% / branches
  47.27% / functions 48% / lines 60.43%, então a catraca ficou nesse piso (55/45/45/58) para nascer verde.
  Subir é decisão do dono.
- `npm run db:lint` (`scripts/check-migrations.sh`) — nomes, ordem e conteúdo das migrations, sem tocar banco.
- `npm run test:grants`, `npm run test:audit-triggers`, `bash scripts/check-security-definer.sh`,
  `bash scripts/check-queue-kind-coverage.sh` — **só com `SUPABASE_DB_URL` exportada** (ver armadilha 3).
- `npm run test:auth-gates` (`scripts/sql/check-auth-gates.sql`) — comportamento dos portões de
  autenticação: limite de tentativas de login (`check_auth_rate_limit`, teto por IP) e segundo fator do
  admin (`aal2_quando_mfa_obrigatorio`). Fechou A-131, que apontava esses dois sem teste nenhum. **É o
  único guard que escreve**: conta tentativas e liga/desliga a flag `require_admin_mfa` dentro de uma
  transação que termina em `ROLLBACK`. Por isso recusa `SUPABASE_DB_URL` remota e roda no job
  "Replay em banco efêmero" do `db-migrations.yml` (Postgres descartável), não no "Database Guards"
  (que usa a conexão de leitura de produção).
- `bash scripts/check-view-security-definer.sh` (E124 / A-123) — visão de `public` sem `security_invoker`
  só passa se estiver em `scripts/sql/view-security-definer-allowlist.txt`. Roda no "Database Guards" e no
  replay do `db-migrations.yml`.
- **PR que toca `supabase/migrations/**`** (E124 / A-130): o "Database Guards" também sobe um banco
  descartável com as migrations da PR e roda os guardas nele ("Travas nas migrations da PR"). Enquanto o
  dono não decidir a D07, essas travas e a de visão **só avisam** (`TRAVAS_SO_AVISAM: 'true'` no `ci.yml` e
  no `db-migrations.yml`): o check fica verde, leia o aviso na PR. PR de fork não roda o job.
