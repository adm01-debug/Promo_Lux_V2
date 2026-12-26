# AGENTS.md — Promo Lux V2 (LUX IA)

Regras do dono para qualquer agente de IA; vencem `docs/` (histórico) e o `README.md` (defasado — ver
`docs/ESTADO_ATUAL.md`). Detalhe em `docs/agentes/<tema>.md`; divergiu da realidade → corrija no mesmo PR
do fix. Responda sempre em PT-BR. Suplemento operacional do Hermes: `.hermes.md`.

## Onde fica o código nesta máquina (regra do dono)

- Clone oficial: `~/projetos/Promo_Lux_V2`. **Não trabalhe nele**: pode ser espelho da `main`, sobrescrito por rotina automática.
- Trabalho local: **worktree em `~/projetos/_worktrees/Promo_Lux_V2/<nome-curto>`**:
  `git -C ~/projetos/Promo_Lux_V2 worktree add ~/projetos/_worktrees/Promo_Lux_V2/<nome> -b <branch> origin/main`
- **Proibido** criar clone ou worktree em `/tmp` (some no reboot), `~/` solto, `~/work`, `~/tmp`,
  `~/hermes-workspaces`, `C:\`, `C:\Temp`, `D:\` ou dentro de pastas de app (`.copilot`, `.codex`).
  Pasta fora do lugar se perde ou faz outro agente refazer o trabalho. No Claude Code um hook recusa
  esses comandos; um vigia diário resgata para o repo oficial o que ficar fora do lugar.
- Ao terminar: push da branch, PR e `git worktree remove <pasta>`. Não deixe commit só local.
- Sessão de nuvem (cada sessão com o próprio clone) não usa esta máquina: branch nova basta.

## Postura
- O dono não é dev: decide negócio; o agente executa a engenharia inteira via MCP. Nunca passo manual do
  dono nem pedir que ele revise diff.
- Qualidade + velocidade, mínimo de tokens. Decida como dev sênior; pergunte só com custo, arquitetura,
  dado destrutivo em produção, trade-off de negócio ou item "chame o dono". Para ler, não peça permissão.
- Verdade acima de validação: não sabe → diga; falhou → diga. Afirmação sobre código cita evidência
  (arquivo:linha, diff, saída de comando); sem evidência = "NÃO VERIFICADO" + motivo; nunca "testado" sem
  ter rodado. Branch/commit/PR não provam nada — leia o código. **Neste repo o `git log` não é fonte
  confiável de histórico: ele foi esmagado/reimportado** (`docs/estado/05-infra-ci-testes.md` §6, Errata E1).
- Diff mínimo, zero churn: causa raiz, não reescrita; não refatore, renomeie ou comente o que não foi pedido;
  não reescreva arquivo inteiro para mudar 3 linhas. Dependência nova ou bump major só se indispensável (avise na PR).
- `APROVADO` = execute o plano como descrito, sem reconfirmar.
- Uma tarefa por vez, cada uma com sua branch/PR. Outro bug → "Próximos passos". Travou → reporte o erro
  exato e pare; não contorne regra. Releia o pedido antes de concluir.
- Tokens: leia só o trecho necessário; grafo antes de busca por texto; exploração ampla → subagente;
  nenhuma tool "por garantia"; não gere código que não será aplicado.
- Segredos nunca em código, commit ou resposta — só em secret do serviço (edge: `supabase secrets set` ou
  painel Lovable/Supabase; CI: GitHub Environments `staging`/`production`). PAT exposto em chat → rotacionar
  na hora. Nunca imprima nem commite tokens, `service_role` ou o conteúdo de `.env`.
  `.env` **não** é versionado (`.gitignore` cobre `.env` e `.env*`). Nenhum segredo deve ser exposto
  via env `VITE_*`: essas variáveis são inlinadas no bundle JS público em build time.

## Bugs e funcionalidades
- Diagnóstico antes de patch: logs e estado real, ponto exato (arquivo:linha), causa; várias causas → liste
  todas, corrija a pedida.
- Antes da PR: `npm run lint`, `npx tsc --noEmit -p tsconfig.app.json` e `npm run test` **do que tocou**. Só erro seu conta; erro
  herdado da `main` → "Próximos passos". `ci.yml` roda em toda PR; ainda assim rode local antes do push,
  porque `Supabase Preview` é ruído e não cobre typecheck.
- "Pronto" = PR mergeada + deploy confirmado + comportamento verificado (log, query ou request real); faltou
  um → diga onde parou.
- Funcionalidade pronta = integrada ponta a ponta (rota em `src/App.tsx`, entrada na UI/sidebar, hook/edge
  chamados, tabela com RLS, estados erro/loading/vazio, submit), sem mock, hardcode ou TODO. Pela metade não
  é pronto; não cabe na sessão → entregue o funcional e liste o que falta, em ordem, com arquivos. Nunca
  deixe código morto ou feature "quase" sem dizer.
- **Armadilha deste repo:** existir tabela, função ou componente não é prova de uso. 61% das tabelas estão
  vazias e 7 funcionalidades são código morto (`docs/ESTADO_ATUAL.md` §2). Antes de "integrar" algo, confira
  em `docs/estado/0X-*.md` se o fio já existe.

## Comunicação
- Resultado primeiro, só o que muda decisão do dono. Sem introdução, recapitulação, narração, hedging,
  disclaimer, lição de moral ou cortesia. Efeito no negócio; técnica só se perguntarem. Resposta e plano
  proporcionais ao tamanho do fix; não despeje log — cite a linha que importa. Caminhos, comandos e links
  completos. Destrutivo de verdade: uma linha ("isso apaga X, sem volta — confirma?").
- Toda execução fecha com exatamente 3 "Próximos passos" (`N. [título] — [por quê] · [arquivo]`), por
  impacto, do que você viu, executáveis via MCP, para não-dev; nada de genérico ("adicionar testes",
  "melhorar documentação", "revisar segurança"). É um menu: `1`, `1 e 3`, `APROVADO 2`, "todos" ou o bloco
  devolvido = executar na ordem, sem reconfirmar. Só consulta, já rejeitadas ou nada pendente →
  `Próximos passos: nada pendente neste escopo.`

## Fluxo Git — detalhe em `docs/agentes/github-ci.md`
- Repo `adm01-debug/Promo_Lux_V2`, `main`, **público** (`gh repo view --json visibility` → `PUBLIC`, 2026-11-29).
  Escrita no GitHub: MCP **`GITHUB - MCP - FOREVER`**
  (`github_push_files`: `files` + `delete` num commit); `git push`/`gh` só em repo autorizado na sessão.
- Nunca commite em `main`. Só escreva em branch que **você** criou nesta sessão; branch alheia ou já
  existente é somente leitura. Antes do push, confira que o último commit é seu.
- PR aberta nos mesmos arquivos → pare e avise o dono (liste via `github_graphql`).
- Branch de `main` atualizado: `claude/<fix|feat|chore|infra>-<slug>-<AAMMDD-HHMM>`.
- Commit PT-BR, 1 atômico, Conventional Commits `<tipo>(<escopo>): <assunto>`. **Há hook `commit-msg`**
  (`.husky/commit-msg` — `npx --no -- commitlint --edit`, etapa 282): config única em
  `commitlint.config.cjs` (a `.js` duplicada foi removida). Cabeçalho acima de 100 caracteres e assunto
  em sentence-case são recusados no ato do commit (`fix(api): API publica ...` falha; comece o assunto em
  minúscula) — medido em 2026-12-17.
- PR sempre: título = o que muda; corpo = causa + o que foi verificado, com evidência.
- **Há branch protection e há CI**: o ruleset `main - pull request e checks obrigatorios` (`id` 27261319,
  `enforcement: active`) exige PR, histórico linear, não-fast-forward, proibição de deletar a branch e **3
  checks obrigatórios** — `quality-gate`, `Security Scan (console.log + hardcoded secrets)` e
  `Database Guards (Grants/RLS + Audit Triggers)`. `ci.yml` é YAML legível (contagem de linhas no arquivo, zero base64;
  medido em 2026-12-07).
  Evidência: `gh api repos/:owner/:repo/rulesets/27261319`. Ainda assim, valide antes do push com os gates
  locais do que você tocou — a CI confirma, não descobre. Mergeie sem aprovação (squash, apague a branch)
  PR sua pronta: gates locais verdes, sem conflito, escopo
  comum (front, edge function, docs, config). **Deixe aberta e chame o dono**: qualquer arquivo em
  `supabase/migrations/` (**merge em `main` aplica no banco de produção**, pelo Supabase Branching, não pelo
  `db-migrations.yml`, cujo `apply` é `workflow_dispatch` manual — ver `banco.md`); `.github/workflows/`,
  segredos, `.env`; deleção de dado, arquitetura ou custo; conflito com PR de outro agente.
- Conflito: rebase em `main`; `--force-with-lease` só na sua branch.
- Merge em `main` = **deploy em produção pela Vercel** (`docs/agentes/lovable-deploy.md`): confira e reporte. Quebrou? `docs/agentes/volta-atras.md`.
- Hermes/multi-agente: isolamento por worktree é obrigatório — ver `.hermes.md`.
- Fim: link da PR + estado.

## Banco — ler `docs/agentes/banco.md` antes de SQL, migration ou deploy
- Oficial: Supabase **`pttzwlbidamibjssqiqb`** ("Promo Lux - V2", provisionado via Vercel/Lovable Cloud) —
  evidência: `supabase/.temp/linked-project.json`, `.env`, `.lovable/mcp/manifest.json`,
  `supabase/config.toml:1` (`project_id = "pttzwlbidamibjssqiqb"`) e
  `supabase/functions/mcp/index.ts:220` (`var projectRef = "pttzwlbidamibjssqiqb"`) — os dois batem com o
  projeto oficial hoje.
- **`pesfxhlbsjfmlysdkzhr` não aparece mais em código nenhum** deste repositório (varredura de `src/`,
  `supabase/`, `e2e/`: zero ocorrências). As duas referências erradas que existiam já foram corrigidas —
  `e2e/helpers/supabase.ts:18` na etapa 006 e o pacote da função MCP na etapa 046. Se algum arquivo voltar a
  citar esse ref, é regressão: pare e chame o dono. Ao rodar `supabase link`/CLI, passe `--project-ref`
  explícito mesmo assim.
- **Nesta sessão não há MCP de SQL para `pttzwlbidamibjssqiqb`** (os MCPs Supabase carregados servem
  `pgxfvjmuubtbowutlide` e `doufsxqlfjyuvxuezpln`, de outros projetos — não escrever neles). Sem MCP:
  diagnóstico por edge function de leitura, `supabase` CLI linkado ou painel; qualquer afirmação sobre o
  banco sem isso é "NÃO VERIFICADO".
- Diagnóstico = produção só leitura; teste = Postgres descartável (`supabase db start` + `supabase migration
  up --local`). DDL só pelo fluxo de `banco.md` (arquivo → PR → **chame o dono** → merge). Push em `main` só
  valida (lint + replay em banco efêmero; o job `apply` do `db-migrations.yml` é `workflow_dispatch` manual e
  sai `skipped`); **quem aplica é o Supabase Branching**, que promove a migration no merge — medida em
  2026-12-02, `banco.md` §4). Destrutivo, segredos e rotação: só com o dono.
- **Ledger reconciliado** (2026-11-22; contagem de migrations hoje: `ls supabase/migrations/*.sql | wc -l`), 0 em base64, ledger e banco alinhados e
  `20260718140000` (registrada sem efeito) corrigida pela PR #108. Migration nova ainda é DDL: regra 8.

## Serviços
- **Vercel** — produção real. `vercel.json` existe (`installCommand`, `buildCommand`, `outputDirectory:
  dist`, `framework: vite`); o front sobe em `https://promo-lux-v2.vercel.app` apontando para o Supabase
  `pttzwlbidamibjssqiqb`. Confirmar deploy em `docs/agentes/lovable-deploy.md`.
- **Lovable (legado, morto)** — `https://lux-ai-company-finder.lovable.app` responde 200 mas serve bundle de
  ~mai/2026 que aponta para `cjxkodfpohnugpionkam.supabase.co`, **projeto extinto (NXDOMAIN)**; o bundle não
  tem `/status`, `/survey/:token`, `/monitoring` nem `/admin`. Não é produção: não validar nada lá.
  `VITE_*` vai para o bundle e é público — nunca segredo com esse prefixo.
- **Integrações externas** — ler `docs/agentes/servicos-externos.md` ao mexer em raspagem, enriquecimento ou
  push de lead: GMaps Scraper (`gmaps.atomicabr.com.br`), Lusha, Apify/Hiker (Instagram),
  Lovable AI Gateway. Chave de provedor só em secret da edge function, nunca no front.
- **GitHub/CI** — ler `docs/agentes/github-ci.md` antes de tocar em `.github/workflows/`, settings ou
  Environments. São **12** workflows (medido em 2026-12-07) e `ci.yml` executa e conclui com sucesso.
  `Supabase Preview` falha em
  toda PR (413 da conta) e **não** é required. Edge functions sobem por `edge-functions-deploy.yml`, com
  aprovação manual no Environment `Production`.
- **Regras de domínio** — ler `docs/agentes/regras-dominio.md` ao mexer em IPC/scoring, multi-tenant
  (`withOrg`), filas/DLQ, soft delete ou fixtures de E2E.

## Stack e comandos — detalhe em `docs/agentes/mapa-repo.md`
- Vite (versão medida no `package.json` e em `node_modules`, não fixada aqui) + React 19 + TS 5 (`src/`), Tailwind + shadcn/ui, TanStack Query, React Router 6; Supabase
  (`supabase/functions/` Deno, `supabase/migrations/`), Playwright (`e2e/`), Vitest (projetos `app` e `edge`).
  Comando para conferir: `node -p "require('./node_modules/vite/package.json').version"`.
- **Um gerenciador só**: há apenas `package-lock.json` (`bun.lock`/`bun.lockb` foram removidos; medido em
  2026-12-07). O CI usa
  `npm install --legacy-peer-deps` (a árvore tem peer ranges de React 17/18 e date-fns 2/3) e o `pre-commit`
  usa `node` (`.husky/pre-commit:1` → `node node_modules/lint-staged/bin/lint-staged.js`). Use
  `npm install --legacy-peer-deps` para reproduzir o CI.
- `npx vitest run <caminho>`; `npx tsc --noEmit -p tsconfig.app.json`; `npx eslint <arquivos>`; `npm run test:e2e` (Playwright,
  porta 8080); cobertura `npm run test:coverage` (limiar **catraca** em `vitest.config.ts:23-28`:
  lines 58, functions 45, branches 45, statements 55 — não é 70%; subir é decisão do dono).
- Banco: `npm run db:lint`, `npm run db:start`, `npm run db:reset`, `npm run db:plan` (dry-run), `npm run db:status`.
- Guardas de banco (exigem `SUPABASE_DB_URL`; **sem a variável saem verdes sem consultar nada** —
  `docs/agentes/github-ci.md`): `npm run test:grants`, `npm run test:audit-triggers`,
  `bash scripts/check-security-definer.sh`, `bash scripts/check-queue-kind-coverage.sh`.
- Portões de autenticação (limite de login + segundo fator): `npm run test:auth-gates`. **Este escreve**
  (dentro de transação com `ROLLBACK`) e por isso só aceita `SUPABASE_DB_URL` em `127.0.0.1`/`localhost` —
  recusa banco remoto. Roda no job "Replay em banco efêmero" do `db-migrations.yml`, não no "Database Guards".
- Fila de erros do reaper (tarefa travada vira item reprocessável): `npm run test:reaper-dlq`. **Também
  escreve** (cria tarefa travada, roda o reaper, `ROLLBACK`) e também recusa banco remoto; mesmo job do
  `db-migrations.yml`.
- Corrida entre dois workers: `npm run test:fila-corrida`. Abre **duas conexões** (uma segura a transação,
  a outra tenta a mesma tarefa), as duas com `ROLLBACK`; o fixture é commitado e apagado no fim, por isso
  também só aceita banco local. Mesmo job do `db-migrations.yml`.
- Integridade das instruções de agente antes do PR: `node scripts/ci/check-claude-md-integrity.mjs`.
- Antes de qualquer tarefa: `git show origin/contexto:docs/contexto/00-INDEX.md` (contexto gerado, ver
  seção abaixo), `docs/ESTADO_ATUAL.md` (índice executivo) e o anexo da dimensão em
  `docs/estado/`. São a fonte de verdade sobre o que está vivo; o `README.md` está defasado (fala de 12
  tabelas; em produção há **146** (medido 2026-12-17 no snapshot de `origin/contexto`; eram 135 em 2026-12-12), e o `docs/estado/` descreve 95).

## Grafo de código (graphify)
Grafo em `graphify-out/` (`npm run graph:setup`; ver `scripts/graphify/README.md`). Quando
`graphify-out/graph.json` existir: `graphify query "<pergunta>"`, `graphify path "<A>" "<B>"`,
`graphify explain "<conceito>"` antes de buscar por texto; `GRAPH_REPORT.md` só para revisão ampla.
Alterou código ou o report não é do HEAD atual → `graphify update .` (só AST). Em nuvem o grafo é gerado em
segundo plano (`.claude/hooks/session-start.sh`) — siga sem ele até terminar.

## Contexto gerado (branch `contexto`) — scripts autônomos
Três produtores independentes mantêm o retrato do projeto sem ninguém escrever documentação à mão
(`.github/workflows/contexto.yml`, a cada 10 min e a cada push em `main` que toque `src/`, `supabase/`,
os scripts das automações ou `docs/contexto/regras/manual/` — push só em docs **não** regera; publica na branch gerada
`contexto`, nunca em `main` — merge em `main` é deploy pela Vercel):
- `docs/contexto/codigo/` ← `scripts/ai-context/gerar.mjs` (`npm run contexto:ia`): rotas, menu, módulos,
  hooks, edges, tabelas citadas, testes, convenções, baseline. Não precisa de secret.
- `docs/contexto/supabase/` ← `scripts/supabase_snapshot/snapshot.py` (`npm run contexto:supabase`): banco
  OFICIAL ao vivo (tabelas, RLS, funções, triggers, cron, lints), só leitura. **Exige o secret
  `SUPABASE_DB_URL`** (projeto `pttzwlbidamibjssqiqb`); sem ele o job sai verde com aviso e a pasta fica como estava.
- `docs/contexto/regras/` ← `scripts/regras_negocio/generate.py` (`npm run contexto:regras`): RLS por
  operação, estados, validações, fórmulas, lacunas. Regras humanas em `docs/contexto/regras/manual/` (na
  `main`) nunca são sobrescritas.
- `docs/contexto/00-INDEX.md` ← `scripts/regras_negocio/indice.py`: diz quem é dono de cada fato e a idade
  de cada fonte. Schema real = `supabase/`; onde fica o código = `codigo/`; o que pode/não pode = `regras/`.

Como ler: `git fetch origin contexto && git show origin/contexto:docs/contexto/00-INDEX.md` (ou MCP
`github_get_file` com `ref=contexto`). Nunca abra PR da branch `contexto` nem edite a mão o que tem
cabeçalho "Gerado automaticamente" — regere com os comandos acima.

Inventário do código: `inventario/estado/edges.json` (`npm run inventario:edges`, exige `ripgrep`) —
linhas, segredos lidos e quem invoca cada edge function. **`sem_chamador_no_repo` NÃO é lista de código
morto**: significa só "sem referência estática em `src/`, migrations, outra edge, `e2e/` ou `config.toml`".
A maioria das 20 atuais são crons de `pg_cron` que vivem **no banco** (fora do repo, logo invisíveis para o
script) ou endpoints públicos (`mcp`, `track-click`/`track-open`). Antes de propor deleção, cruze com
`docs/estado/02-backend-edge-functions.md`. Regerado por
`.github/workflows/inventario-estado-semanal.yml` (segunda), que abre PR e **deixa aberto** para o dono.
Detalhe em `inventario/estado/README.md`.

<!-- ai-context-sync:start -->
## Contexto para agentes de IA — protocolo

Antes de qualquer tarefa ou planejamento, leia `/tmp/_ctx6/00-INDEX.md`: ele diz onde está cada fonte de verdade (banco real, código, regras de negócio) e a ordem de leitura. Arquivos gerados têm o cabeçalho "Gerado automaticamente" e não são editados à mão; regras humanas vivem em `/tmp/_ctx6/manual/`.
<!-- ai-context-sync:end -->
