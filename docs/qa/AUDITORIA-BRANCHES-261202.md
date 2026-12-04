# Auditoria das branches `claude/*` — 2026-12-02

Por que existe: a regra do dono é que **nenhum trabalho de agente pode ser perdido** e que branch só
pode ser apagada com certeza byte a byte de que o conteúdo já está na `main`. Este documento é a prova,
uma linha por branch, com o commit de ponta de cada uma. Qualquer branch desta lista pode ser
recriada do zero com `git push origin <sha>:refs/heads/<nome>` — o conteúdo não se perde porque, nos
vereditos INCORPORADA e SUPERADA, ele já está na `main`.

**99 branches auditadas: 93 incorporadas, 3 superadas, 3 com conteúdo que a `main` não tinha.**

## Como foi medido (4 passagens, nenhuma por palpite)

1. **Histórico completo.** O clone da sessão era raso (`git rev-parse --is-shallow-repository` → `true`),
   e sem histórico o `git merge-base` falhava em 91 das 99 branches — qualquer auditoria feita num clone
   raso mede errado. `git fetch --unshallow` antes de tudo.
2. **Comparação de blob por caminho.** Para cada branch, `git merge-base` com `origin/main`, lista de
   arquivos tocados e, em cada um, `git rev-parse <branch>:<arquivo>` contra `git rev-parse origin/main:<arquivo>`.
   20 branches têm **todos** os arquivos idênticos à `main`.
3. **Reversão do diff contra a `main`.** Nas que divergem, `git diff <merge-base> <branch> -- <arquivo> |
   git apply --check -R` dentro de um worktree da `main`: se o diff reverte limpo, a `main` contém
   exatamente aquelas linhas. 14 branches passaram em todos os arquivos.
4. **Auditoria de comportamento por subagente.** As 41 restantes foram lidas arquivo por arquivo
   (o que a branch introduziu × o que a `main` faz hoje), e **todo veredito "perdida" foi submetido a um
   segundo agente encarregado de refutá-lo**. Das 24 que só divergiam no ledger `05-PROGRESSO.md` ou em
   `bun.lock`/`bun.lockb` (a CI usa npm) o código já havia revertido limpo na passagem 3.

## O que não estava na `main`

| Branch | Trabalho que faltava | Destino |
| ------ | -------------------- | ------- |
| `claude/fix-mcp-sql-read-only-261125-2345` | A etapa 029 removeu `exec_sql` do banco, mas `mcp_exec`, `mcp_exec_many` e `_qa_run_test` — criadas fora do versionamento na mesma época — continuaram lá, com `EXECUTE` para `service_role`, que é a chave de toda edge function. Ou seja: três canais de SQL arbitrário ainda abertos no banco de produção. Nenhuma tem chamador no repositório. | **Recuperado** na PR [#407](https://github.com/adm01-debug/Promo_Lux_V2/pull/407) (`supabase/migrations/20261202183000_remove_sql_arbitrario_restante.sql`), provado em Postgres 16 descartável. A outra metade da branch (uma função `mcp_query` própria) foi descartada de propósito: a `main` já resolveu o canal de leitura com `run_readonly_query`, mais nova e endurecida duas vezes. |
| `claude/fix-guards-banco-fail-closed-261125-1854` | Os 5 guardas de banco falharem **fechado** quando `SUPABASE_DB_URL` está vazia em `push`/`schedule`/`workflow_dispatch`. Hoje os 5 saem `exit 0` com aviso: o check obrigatório "Database Guards" fica verde em todo push para a `main` sem ter consultado o banco. O `ci.yml:271-295` já passa `GITHUB_EVENT_NAME` para os 5 passos e **nenhum script da `main` lê essa variável** — a `main` esperava essa mudança e não a recebeu. | PR [#228](https://github.com/adm01-debug/Promo_Lux_V2/pull/228), **aberta de propósito**: mergear sem o segredo `SUPABASE_DB_URL` cadastrado deixa o check obrigatório vermelho em todo push e tranca a `main`. Depende da etapa 001. |
| `claude/infra-etapa-001-guards-falham-sem-banco-261130-0800` | Mesmo fail-closed, com o helper `scripts/_db-guard.sh` (`require_db_url`), que não existe na `main`. | PR [#322](https://github.com/adm01-debug/Promo_Lux_V2/pull/322), **aberta de propósito**, mesmo motivo. |

> Nos dois casos de guarda, o refutador confirmou a ausência arquivo por arquivo e derrubou 3 das 9
> alegações menores (cobertura de `queue_kind`, `SECURITY DEFINER` para `anon` e o registro em
> `automation.config.json`), que a `main` já cobre por outra camada — migration com `NOT NULL`+`CHECK`,
> `e2e/rls-guarantees.spec.ts` e o invariante bidirecional do `doctor`. O que sobrou é só o fail-closed.

## Tabela completa

| Branch | Ponta | Veredito | Prova |
| ------ | ----- | -------- | ----- |
| `claude/fix-guards-banco-fail-closed-261125-1854` | `c705b6d92393` | PERDIDA | ver secao "O que nao estava na main" |
| `claude/fix-mcp-sql-read-only-261125-2345` | `93fc4d512625` | PERDIDA | ver secao "O que nao estava na main" |
| `claude/infra-etapa-001-guards-falham-sem-banco-261130-0800` | `f543b6130021` | PERDIDA | ver secao "O que nao estava na main" |
| `claude/chore-etapa-276-lint-zerado-261130-2330` | `87c489f65db2` | SUPERADA | O único arquivo cobrado é `inventario/estado/edges.json`, que é artefato gerado (`npm run inventario:edges`, regerado pelo workflow `inventario-estado-semanal.yml`). A versão da main é mais nova e equivalente: branch `gerado_em=2026-11-29T03:25:58.866Z`, main `gerado_em=2026-11-30T10:29:01.722Z`, ambos com `total=63` e `sem_chamador_no_repo=[]` (a redução de 65→63 e a limpeza da lista de 'sem chamador' que a branch trazia já estão na main). Nada a recuperar: regerar o arquivo reproduz o conteúdo. |
| `claude/fix-etapa-100-closed-at-261130-0500` | `02d5c45f30dc` | SUPERADA | A main resolveu a mesma etapa 100 / achado G29-1 antes, em `supabase/migrations/20261128210000_deals_closed_at_automatico.sql`: `set_deal_closed_at()` em `BEFORE UPDATE OF stage_id`, `set_deal_closed_at_insert()` em `BEFORE INSERT`, preenchimento com `now()` ao entrar em 'won'/'lost' sem sobrescrever data existente, limpeza ao voltar para etapa aberta e `REVOKE EXECUTE ... FROM anon, authenticated` — mais `20261130052000_deals_closed_at_backfill.sql`, que a branch não tem. A migration da branch tem timestamp posterior e redefiniria a mesma função com uma versão pior: ela aponta o gatilho de IN |
| `claude/infra-etapa-284-e2e-no-ci-261130-2200` | `676f7ab94aa1` | SUPERADA | .github/workflows/ci.yml: o job e2e da branch está na main (ci.yml:75-175) em versão melhor — actions pinadas por SHA, node 22 com a justificativa do WebSocket do realtime-js, npm ci --legacy-peer-deps, --trace off, passo da suíte de RLS (etapa 285) e guarda do pacote MCP (etapa 279). e2e/navigation.spec.ts: o .first() nos botões Analytics, Agente IA e Configurações está na main (linhas 137, 151, 158). As asserções de conteúdo que a branch escreveu (abas 'Conversão & ROI'/'Metas', heading 'Agente IA' + badge 'Online' + placeholder, 'Informações da Conta'/'Notificações') foram substituídas de p |
| `claude/chore-contagem-closed-at-261128-2110` | `aa5386b6bf5f` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/chore-docs-ledger-261202-0600` | `245c93180094` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/chore-etapa-167-jwt-justificativa-261130-2350` | `520ae0ba2c52` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/chore-etapa-192-varredura-erro-200-261201-0130` | `f9f6814e513f` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/chore-etapa-236-mapa-261129-0400` | `552f4c0ac97e` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/chore-etapa-247-painel-inicial-261129-0530` | `b9b853b3146f` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/chore-etapa-248-lista-empresas-261129-0500` | `6fde989937f2` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/chore-etapa-249-pacote-261129-0320` | `ffe495526b25` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/chore-etapa-258-aviso-org-261201-0230` | `2f0cc88dd4db` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/chore-etapa-264-padrao-avisos-261129-0245` | `eb783f69d628` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/chore-etapa-275-runbook-volta-atras-2611290745` | `1ae360aae891` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/chore-etapa-279-guarda-pacote-mcp-261129-0720` | `8a420d6b67cb` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/chore-etapa-279-guarda-pacote-mcp-2611290720` | `971924316bb5` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/chore-etapa-296-imports-mortos-261130-2200` | `2bd9572ed291` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/chore-etapas-273-274-documentacao-261129-0800` | `e435a0c4412a` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/chore-ledger-final-261202-1500` | `ec1367a82107` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/chore-progresso-026-029-001-261130-0830` | `0ea040da8803` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/chore-progresso-247-248-261129-0640` | `1e01469bdbb7` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/chore-progresso-249-236-261129-0410` | `d974cd8ff643` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/chore-progresso-254-258-261129-0230` | `6b3b66c3ccd1` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/chore-progresso-264-261129-0300` | `ede85abc8c64` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/chore-progresso-276-297-261201-0100` | `bea0f1c45763` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/chore-verificacao-102-104-261130-0545` | `dbf948c05efd` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/docs-banco-mecanismo-261202-1820` | `c95c00606fdc` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/docs-regra-pastas-locais-261130-1000` | `9d51a9848df5` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/feat-creditos-lusha-261126-1830` | `4c1a9a31da08` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/feat-etapa-101-backfill-closed-at-261130-0520` | `f11543d26d74` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/feat-etapa-107-banco-motivo-obrigatorio-261128-2250` | `a921b48e45b4` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/feat-etapa-107-banco-motivo-obrigatorio-261129-2350` | `4d2e0780f170` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/feat-etapa-107-motivo-perda-261128-2230` | `4a3ca5bc55aa` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/feat-etapa-118-119-validacao-api-publica-261130-0100` | `957e5dda0621` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/feat-etapa-133-auditoria-permissoes-261130-0015` | `f360a1ce106a` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/feat-etapa-134-registro-violacao-org-261130-0030` | `e6beacc38eb7` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/feat-etapa-161-org-sem-hardcode-261201-0010` | `a42721d5aa1c` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/feat-etapa-267-webhook-estado-falha-261130-2015` | `0acda0f90517` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/feat-etapa-272-e2e-celular-261129-0730` | `fe99ddcfe50c` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/feat-etapa-292-alerta-cron-parado-261130-2230` | `651cc0c57b6a` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/feat-idempotencia-tokens-261202-0520` | `ddcf51d1a8b1` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/feat-lgpd-direitos-mfa-261202-0800` | `2aa8110286f7` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/feat-login-atomico-261126-0030` | `025a08d4b0d1` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/feat-onda-etapas-261202-1100` | `e4fc78529eb5` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/feat-onda2-etapas-261202-1230` | `92770e177ec6` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/feat-onda3-etapas-261202-1400` | `0744fddbdc3b` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/feat-quota-api-por-org-261126-0400` | `522ae2ce4de3` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/feat-relatorios-crons-261202-0720` | `b6f380c14300` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/feat-reserva-envio-campanha-261128-1402` | `179a2d170071` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/feat-ui-contagem-progresso-261202-1000` | `973f59820a8c` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/fix-acessibilidade-wcag-axe-261129-0200` | `5f0c035ee31c` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/fix-api-publica-falha-fechada-261126-0340` | `5c1dbaecb0a3` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-api-publica-limites-261202-1320` | `d743e7426577` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-api-publica-sem-exclusao-fisica-261126-0500` | `0baaa47509fa` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-audit-logs-policy-global-261125-2339` | `9366654b3996` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/fix-contratos-erro-edge-261202-1310` | `96ca88dac1cd` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-cross-spawn-critico-261201-0752` | `efe9ab6c830a` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-destrave-filas-presas-261128-1328` | `73a6d1f979e0` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/fix-environment-producao-261126-0345` | `4b9c6839d834` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-escopo-organizacao-edge-261126-0006` | `4b68953d1381` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-etapa-019-delete-automation-logs-261130-0900` | `159ce2761f6f` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/fix-etapa-028-mcp-admin-routes-261130-0700` | `54bf421a4e5a` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-etapa-029-remove-exec-sql-261130-0740` | `2725f10126c7` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-etapa-040-vercel-261202-1645` | `fb5729928294` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-etapa-099-limiar-unico-261128-1910` | `9d80095bce58` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-etapa-100-data-fechamento-261128-2040` | `fb84e77135c4` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-etapa-100-data-fechamento-261129-2340` | `68433b8617a4` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-etapa-122-141-painel-lixeira-fuso-261130-0000` | `3052f0158e6b` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/fix-etapa-129-lixeira-so-admin-261130-0130` | `fc7abea77eaf` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/fix-etapa-136-interruptor-places-261130-0400` | `478f952266fa` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-etapa-173-webhook-erro-permanente-261130-1930` | `18bcb295684a` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-etapa-256-rotulos-icone-261201-0150` | `a8249bfa4c0d` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-etapa-271-rotulos-mobile-261129-0700` | `19e6df9c5502` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-etapas-026-027-mcp-query-auth-261130-0600` | `d7579c09cb2a` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-etapas-100-101-closed-at-2611290810` | `1ae360aae891` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-etapas-135-137-has-org-role-invertido-261130-0330` | `b6b71c434e27` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/fix-guardas-org-env-261202-0930` | `c46ed6ad472f` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-health-sonda-publica-261126-0019` | `ef2cfb97350f` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-instagram-worker-auth-261126-0017` | `38b187408cc6` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-integridade-dados-261202-0700` | `593abd871514` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/fix-pontuacao-icp-261202-0710` | `2b5fad0914ee` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-portoes-admin-papel-261202-0810` | `e7a5d098b3f7` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/fix-prune-health-checks-261125-2323` | `1f787c359da2` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/fix-remover-migrate-helper-261125-2115` | `55a276102222` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-rls-escopo-logs-advisories-261125-2350` | `f4efb1e50f56` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-seguranca-banco-261202-0300` | `686f79f380bb` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-status-publico-vazamento-261202-0900` | `c041f536b536` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |
| `claude/fix-sync-sem-consulta-dupla-261126-0130` | `7bafd6bbf7e5` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/fix-timeouts-chamadas-externas-261202-0500` | `9bdbd338bca6` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/fix-webhooks-instagram-261202-0510` | `c94f395c50bf` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/funny-fermat-eiyqhf` | `89937aa55b58` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/infra-ci-261202-0400` | `cd0dc0f06916` | INCORPORADA | auditada arquivo por arquivo por subagente: a main faz hoje tudo o que a branch fazia |
| `claude/infra-ci-onda8-261202-1300` | `ea1174abbfc1` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/infra-cron-webhook-dispatcher-261126-1910` | `4814fddc5e62` | INCORPORADA | so divergia em `docs/qa/05-PROGRESSO.md` (ledger, cuja versao da main e a mais nova) e/ou lockfile do bun (a CI usa npm); todo o resto reverte limpo contra a main |
| `claude/infra-indices-banco-261202-0530` | `b6ee8adc3085` | INCORPORADA | todos os arquivos tocados sao byte a byte iguais a `origin/main` |
| `claude/perf-paginacao-servidor-261202-0820` | `147987934ab3` | INCORPORADA | o diff da branch reverte limpo contra a `origin/main` (`git apply --check -R`) em todos os arquivos |

## Auditoria dos descartes de 2026-12-04 (refs soltos, stashes, worktrees e branches locais)

A auditoria anterior cobriu as 99 branches `claude/*` do remoto. Faltava medir o que foi descartado
sem PR: as refs `arquivo/soltos-20261130/*`, os stashes, as worktrees apagadas e as branches locais.
Medido em 2026-12-04, sempre com `git show origin/main:<arquivo> | md5sum` contra
`git show <ref>:<arquivo> | md5sum` — o hash por arquivo é o que decide, não o patch-id (merges da
main reescrevem o patch-id e dão falso negativo).

| Grupo | Quantidade | Veredito | Prova |
| ----- | ---------- | -------- | ----- |
| Refs soltas `arquivo/soltos-20261130/*` | 188 (20 stashes + 168 commits) | **Nenhum trabalho perdido.** 45 são patch-id idênticos a commits da `main`; os 123 restantes foram agrupados em 81 assuntos e cada arquivo tocado foi comparado por conteúdo. Onde havia diferença, a `main` estava **à frente** do ref (o ref é uma versão anterior do mesmo arquivo), nunca atrás. | Ex.: `claude/dns-guard-261113`, `deliverability-check`, `email-verify` e `MCP sql read-only` já estão na `main` em versão posterior (`3e8633a79`, `b50e001b5`); `2063000` (109, CHECK de status) não tem o que implementar — `20261128233000_campaigns_status_enum_verificacao.sql` já fecha a lacuna por enum |
| Banco × repo | 349 versões em cada ponta | Paridade total | `comm` vazio nos dois sentidos entre `supabase/migrations/` e `schema_migrations` |
| `git show <ref>:<arquivo>` sem `origin/main:` | método | **Vicia a comparação** | Resolução de revisão pode devolver blob diferente; toda medição desta auditoria usa `origin/main:<arquivo>` como referência |
| Stash mais recente (`d385022698`, WIP de 30/11) | 1 | Só formatação Prettier | Diff real zero depois de normalizar vírgula final e parêntese em arrow function |
| Branches locais | 21 | 19 incorporadas/superadas, 1 duplicata e 1 com ledger próprio | Ver tabela abaixo |

**Duas coisas que só a auditoria de descartes achou:**

1. O ledger da branch `copilot/fix-auth-rate-limits-anon-260304-0200` guardava a única versão em que a
   etapa 153 descrevia o *efeito* da flag ("Entra DESLIGADA: ligar é `set_require_admin_mfa_flag(true)`")
   junto do motivo de não existir interruptor na interface. A `main` registra o fechamento, mas não essa
   consequência operacional. A branch foi apagada depois de virar a tag
   `arquivo/2026-12-04/branches-copilot-fix-auth-rate-limits-anon-260304-0200`.
2. `docs/LGPD.md` §6 continuava dizendo que o estado do `cron.job` em produção era **NÃO VERIFICADO**,
   contradizendo a tabela de vereditos do próprio arquivo. Corrigido na PR #428.

**Preservação:** cada ref e cada branch local desta auditoria foi replicado como tag
`arquivo/2026-12-04/…` no GitHub (214 tags), com o `sha` original no nome quando o ref era um commit.
Nada do que foi apagado existe apenas no disco de uma máquina; recriar uma branch é
`git push origin <tag>:refs/heads/<nome>`.

| Branch local removida | Tag que a preserva | Veredito |
| --------------------- | ------------------ | -------- |
| `claude/dns-guard-261113` | `arquivo/2026-12-04/branches-claude-dns-guard-261113` | INCORPORADA (`_shared/dns-guard.ts` + teste na `main`) |
| `claude/docs-regra-pastas-locais-261130-1000` | idem | SUPERADA — dizia que o repo era privado e sem CI; o `AGENTS.md` da `main` está mais novo e correto |
| `claude/fix-autofix-hook-261110-0829`, `claude/recuperado-manutencao-local-*` (2) | idem | SUPERADA — `scripts/maintenance/` da `main` evoluiu depois |
| `claude/fix-cross-spawn-critico-261201-0752` | idem | INCORPORADA — `cross-spawn` 7.1.2 nas duas pontas |
| `claude/fix-rls-tests-cli-pin-20261114-0934` | idem | SUPERADA — o pin é `supabase/.temp/gotrue-version` (v2.194.0) e o teste aponta para o domínio de produção correto |
| `claude/fix-vercel-npm-legacy-peer-deps-261111` | idem | INCORPORADA — `.npmrc` idêntico |
| `claude/lint-zero-261113` | idem | INCORPORADA — `deliverability-check`/`email-verify` da `main` já têm o guard de DNS e o tratamento de MX nulo; a branch tem versão anterior |
| `claude/seguranca-workflows-261112` | idem | INCORPORADA — `dependabot.yml` e `dependency-review.yml` na `main` |
| `copilot/chore-deps-dev-tiposcript-261203-1940` | idem | NÃO INCORPORADA (bump de devDeps) — rejeitada de propósito: `@testing-library/jest-dom` 8, `@types/node` 26 e `@vitejs/plugin-react-swc` 4 são majors que não foram atualizados na `main`; a tag é o backup |
| `copilot/chore-ledger-173-267-260304-0020` | idem | INCORPORADA — só ledger |
| `copilot/docs-lgpd-encarregado-261204-0108`, `copilot/docs-mfa-ligada-261204-1105` | idem | INCORPORADA (PRs #427 e #428) |
| `copilot/feat-etapas-040-041-036-261203-2035` | idem | INCORPORADA (PR #419) |
| `copilot/feat-etapas-fechamento-261203-1345` | idem | INCORPORADA — migrations `20261203150000` e `20261203150100` na `main` |
| `copilot/fix-auth-rate-limits-anon-260304-0200` | idem | INCORPORADA (PR #422), exceto o ledger citado acima |
| `copilot/reconcilia-guard-drift-migrations-260304-0130` | idem | INCORPORADA (PR #421) |
| `fix/hermes-h489700-next-themes-react19` | idem | SEM CONTEÚDO PRÓPRIO (`ahead=0`) |

Nenhuma branch, tag, stash ou worktree foi apagada sem a tag `arquivo/…` correspondente no GitHub, e
nenhuma comparação foi feita em clone raso (o clone tem histórico completo; `git merge-base` funciona).
