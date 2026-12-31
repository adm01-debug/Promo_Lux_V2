# Automação local — Promo_Lux_V2

O dispatcher `scripts/automation.mjs` liga as suites, o motor de manutenção e o adaptador de grafo. O perfil versionado `scripts/automation.config.json` é a fonte dos aliases e do registro exato de scripts. Apenas ferramentas determinísticas locais: não há chamadas de IA nem cobrança de API de IA. O CI usa minutos do GitHub Actions sujeitos ao plano da conta; execução local usa os recursos da máquina.

## Comandos

| Alias                        | Comando executado                                       | Efeito                                                                                |
| ---------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `automation:doctor`          | `node scripts/automation.mjs doctor`                    | Verifica arquivos, aliases, registros e instalação local de hooks.                    |
| `automation:test`            | `node scripts/automation.mjs test`                      | Roda exclusivamente as suites registradas abaixo.                                     |
| `automation:check`           | `node scripts/automation.mjs check --ref HEAD`          | Inspeciona a referência HEAD em worktree isolada.                                     |
| `automation:heal`            | `node scripts/automation.mjs heal --ref origin/main`    | Propõe e valida correções limitadas a partir de origin/main; não faz push.            |
| `automation:nightly`         | `node scripts/automation.mjs nightly --ref origin/main` | Atualiza o grafo e tenta manutenção isolada; relata as duas falhas independentemente. |
| `automation:graph`           | `node scripts/automation.mjs graph`                     | Encaminha subcomandos do grafo; acrescente status, query, path ou explain.            |
| `automation:status`          | `node scripts/automation.mjs graph status`              | Mostra a situação local do grafo.                                                     |
| `automation:install-hooks`   | `node scripts/automation.mjs install-hooks`             | Instala pontes locais reversíveis, encadeando hooks originais.                        |
| `automation:uninstall-hooks` | `node scripts/automation.mjs uninstall-hooks`           | Restaura o hooksPath anterior, recusando sobrescrever alteração de terceiros.         |

O comando estático para CI é `node scripts/automation.mjs doctor --static`. Ele verifica contratos; não comprova merge, execução remota, timer ou ponte instalada. `doctor` sem `--static` também exige a instalação local. Ausência de dependência é erro explícito; o dispatcher não instala pacotes automaticamente. Fora do Linux (WSL ou CI), `check`, `heal` e o heal do `nightly` não rodam: o motor exige `flock` e `unshare`; nesse ambiente valide o contrato com `doctor --static` e `test`.

## Gatilhos e ativação

> **Estado medido em 2026-01-02:** o timer **está ativo**. Saída de `systemctl --user status
repo-maintenance.timer`: `Active: active (waiting) since Sat 2026-12-26 09:16:26 -03`, próximo disparo
> `Sun 2026-12-27 04:36:46 -03`, unidade `repo-maintenance.service`. A afirmação abaixo ("presença dos
> arquivos versionados não comprova serviço/timer ativo") continua correta como método: conferir com
> `systemctl --user is-active repo-maintenance.timer` antes de dizer que roda — não presumir.

| Gatilho                                                  | Cadeia real de execução                                                                                                                                                          | Ativação                                                                                                                                                                                                              |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR para main / push em main / dispatch                   | `.github/workflows/automation-local.yml` → `doctor --static` → `test` → suites exatas do perfil                                                                                  | Workflow versionado; atividade remota depende de publicação/merge e run observado.                                                                                                                                    |
| pre-commit com tooling staged                            | Ponte privada → hook original → `automation.mjs hook pre-commit` → suites registradas                                                                                            | `automation:install-hooks` instala por clone; não é instalado pelo prepare.                                                                                                                                           |
| pre-push                                                 | Ponte privada → hook original → doctor local → suites registradas                                                                                                                | A mesma instalação local; erro bloqueia a operação.                                                                                                                                                                   |
| Fontes staged / post-commit / post-merge / post-checkout | Ponte privada → hook original → adaptador de grafo marca estado sujo                                                                                                             | Não reconstrói grafo durante commit nem altera staging.                                                                                                                                                               |
| Noturno local, previsto 04:30                            | `repo-maintenance.service` → `repo-automation-nightly` → `repo-automation nightly` → `central.mjs` → suites do snapshot → nightly do snapshot → graph ensure + motor bridge heal | Configuração do timer fica fora do repositório, sob responsabilidade do runtime local. A cadeia instalada usa o snapshot aprovado antes do merge; presença dos arquivos versionados não comprova serviço/timer ativo. |

A ponte privada fica em `.tools/repo-automation/`; não substitui os arquivos Husky. Preserva erros, argumentos e stdin dos hooks originais, incluindo commit-msg. `prepare`, hooks e guards existentes foram preservados. Para reverter, use `automation:uninstall-hooks`. `nightly.command` declara o comando real do core. O timer instalado usa o snapshot aprovado por projeto antes do merge; o alias `automation:nightly` chama o core versionado manualmente após integração. Não há callback shell redundante no repositório nem `nightly.file` fictício. A existência do perfil não comprova agendamento ativo. O runtime deve conferir `systemctl --user status` e a cadeia do callback instalado antes de declarar o timer ativo.

## Suites efetivamente executadas

- `scripts/automation.unit.mjs`
- `scripts/maintenance/maintenance.unit.mjs`
- `scripts/graphify-local.unit.mjs`
- `scripts/staged-autofix/run.unit.mjs`
- `scripts/ci/lint-ratchet.unit.mjs`

Fixtures dos corretores anteriores exigem dependências reais. Este workflow instala o lockfile com `npm ci --ignore-scripts` e `--legacy-peer-deps` conforme a política existente; não executa lifecycle nem instala dependências novas.

As suites usam fixtures descartáveis e não executam os scripts operacionais do inventário. O motor mantém isolamento de rede, validações obrigatórias, escopo e quotas; um gate herdado vermelho bloqueia o patch. Nenhuma referência, tipo gerado, configuração de produção ou regra de negócio é alterada para forçar verde. O grafo usa o perfil específico `graphify.local.json`; seu estado local fica em `.tools/graphify/local-state/`.

## Registro exato dos demais scripts

Os registros `legacy` abaixo preservam ferramentas anteriores e seus chamadores; não são incluídos automaticamente no novo pipeline. Para arquivos TypeScript de apoio sem runner comprovado, o comando listado só valida o inventário; os chamadores originais continuam sendo a referência de execução. Referência literal indica onde o arquivo é citado, sem garantir que esse caminho rode nem autorização para executar operações contra serviços. Sem referência, o arquivo é mantido manual porque função, parâmetros e ambiente precisam de revisão antes de ativar qualquer gatilho. Scripts novos não cobertos por registro fazem `doctor --static` falhar; não existe registro genérico `scripts/**` para ocultá-los.

> **Tabela gerada de `scripts/automation.config.json` + `git ls-files scripts`** (2026-01-02): 117 arquivos,
> nenhum omitido. Para conferir: `comm -13 <(sed -n 's/^| `\(.*\)` .*/\1/p' docs/AUTOMACAO_LOCAL.md | sort) \
<(git ls-files scripts | sort)` deve sair vazio. `node scripts/automation.mjs doctor \u2014static` reprova
> script novo fora desta lista.

| Arquivo exato                                       | Invocação                                                   | Chamadores                                                                                  |
| --------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `scripts/_db-guard.sh`                              | `sh scripts/_db-guard.sh`                                   | automation.config.json                                                                      |
| `scripts/ai-context/README.md`                      | `documento`                                                 | sem chamador literal — manual                                                               |
| `scripts/ai-context/cenarios.mjs`                   | `node scripts/ai-context/cenarios.mjs`                      | automation.config.json                                                                      |
| `scripts/ai-context/gerar.mjs`                      | `node scripts/ai-context/gerar.mjs`                         | automation.config.json, package.json, workflow contexto                                     |
| `scripts/ai-context/gerar.unit.mjs`                 | `node scripts/ai-context/gerar.unit.mjs`                    | automation.config.json, package.json, workflow contexto                                     |
| `scripts/automation.config.json`                    | `configuração`                                              | sem chamador literal — manual                                                               |
| `scripts/automation.mjs`                            | `node scripts/automation.mjs`                               | automation.config.json, package.json, workflow automation-local                             |
| `scripts/automation.unit.mjs`                       | `node scripts/automation.unit.mjs`                          | automation.config.json                                                                      |
| `scripts/check-anon-grants-view.sh`                 | `sh scripts/check-anon-grants-view.sh`                      | automation.config.json, workflow ci                                                         |
| `scripts/check-anon-grants.sh`                      | `sh scripts/check-anon-grants.sh`                           | automation.config.json, workflow ci                                                         |
| `scripts/check-audit-triggers.sh`                   | `sh scripts/check-audit-triggers.sh`                        | automation.config.json, package.json, workflow ci                                           |
| `scripts/check-auth-gates.sh`                       | `sh scripts/check-auth-gates.sh`                            | automation.config.json, package.json, workflow db-migrations                                |
| `scripts/check-auth-grants.sh`                      | `sh scripts/check-auth-grants.sh`                           | automation.config.json, workflow ci                                                         |
| `scripts/check-edge-fn-target.sh`                   | `sh scripts/check-edge-fn-target.sh`                        | automation.config.json, workflow edge-functions-deploy, workflow functions-retirement       |
| `scripts/check-encoding.sh`                         | `sh scripts/check-encoding.sh`                              | automation.config.json, workflow ci                                                         |
| `scripts/check-fila-sem-duplicata.sh`               | `sh scripts/check-fila-sem-duplicata.sh`                    | automation.config.json, package.json, workflow db-migrations                                |
| `scripts/check-function-grants.sh`                  | `sh scripts/check-function-grants.sh`                       | automation.config.json, package.json, workflow ci, workflow db-migrations                   |
| `scripts/check-functions-lint.sh`                   | `sh scripts/check-functions-lint.sh`                        | automation.config.json, workflow edge-functions-deploy                                      |
| `scripts/check-functions-boot.sh`                   | `sh scripts/check-functions-boot.sh`                        | automation.config.json, workflow edge-functions-deploy, workflow production-smoke           |
| `scripts/check-functions-orphans.sh`                | `sh scripts/check-functions-orphans.sh`                     | automation.config.json, workflow functions-retirement                                       |
| `scripts/check-hardcoded-secrets.sh`                | `sh scripts/check-hardcoded-secrets.sh`                     | automation.config.json, workflow ci                                                         |
| `scripts/check-migration-drift.sh`                  | `sh scripts/check-migration-drift.sh`                       | automation.config.json, workflow db-migrations                                              |
| `scripts/check-migration-target.sh`                 | `sh scripts/check-migration-target.sh`                      | automation.config.json, workflow db-migrations                                              |
| `scripts/check-migrations.sh`                       | `sh scripts/check-migrations.sh`                            | automation.config.json, package.json, workflow db-migrations                                |
| `scripts/check-no-secret-echo.sh`                   | `sh scripts/check-no-secret-echo.sh`                        | automation.config.json, workflow ci, workflow edge-functions-deploy                         |
| `scripts/check-queue-kind-coverage.sh`              | `sh scripts/check-queue-kind-coverage.sh`                   | automation.config.json, workflow ci                                                         |
| `scripts/check-reaper-dlq.sh`                       | `sh scripts/check-reaper-dlq.sh`                            | automation.config.json, package.json, workflow db-migrations                                |
| `scripts/check-run-freshness.sh`                    | `sh scripts/check-run-freshness.sh`                         | automation.config.json, workflow db-migrations                                              |
| `scripts/check-schema-replay-drift.sh`              | `sh scripts/check-schema-replay-drift.sh`                   | automation.config.json, workflow db-migrations                                              |
| `scripts/check-security-definer.sh`                 | `sh scripts/check-security-definer.sh`                      | automation.config.json, workflow ci                                                         |
| `scripts/ci/check-claude-md-integrity.mjs`          | `node scripts/ci/check-claude-md-integrity.mjs`             | automation.config.json, workflow ci                                                         |
| `scripts/ci/check-mcp-bundle.mjs`                   | `node scripts/ci/check-mcp-bundle.mjs`                      | automation.config.json, workflow ci                                                         |
| `scripts/ci/check-org-wrapper.mjs`                  | `node scripts/ci/check-org-wrapper.mjs`                     | automation.config.json, workflow ci                                                         |
| `scripts/ci/eslint-baseline.json`                   | `configuração`                                              | sem chamador literal — manual                                                               |
| `scripts/ci/gerar-org-scoped-fixture.mjs`           | `node scripts/ci/gerar-org-scoped-fixture.mjs`              | automation.config.json, package.json                                                        |
| `scripts/ci/lint-ratchet.mjs`                       | `node scripts/ci/lint-ratchet.mjs`                          | automation.config.json, package.json, workflow ci                                           |
| `scripts/ci/lint-ratchet.unit.mjs`                  | `node scripts/ci/lint-ratchet.unit.mjs`                     | automation.config.json, package.json                                                        |
| `scripts/ci/org-wrapper-baseline.json`              | `configuração`                                              | sem chamador literal — manual                                                               |
| `scripts/closed-at-levantamento.py`                 | `python3 scripts/closed-at-levantamento.py`                 | automation.config.json, workflow contexto                                                   |
| `scripts/gen-current-report.ts`                     | `npx tsx scripts/gen-current-report.ts`                     | automation.config.json                                                                      |
| `scripts/gen-legacy-baseline.ts`                    | `npx tsx scripts/gen-legacy-baseline.ts`                    | automation.config.json                                                                      |
| `scripts/gen-round18-preflight.ts`                  | `npx tsx scripts/gen-round18-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-round19-preflight.ts`                  | `npx tsx scripts/gen-round19-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-round19-validation.ts`                 | `npx tsx scripts/gen-round19-validation.ts`                 | automation.config.json                                                                      |
| `scripts/gen-round20-validation.ts`                 | `npx tsx scripts/gen-round20-validation.ts`                 | automation.config.json                                                                      |
| `scripts/gen-round21-preflight.ts`                  | `npx tsx scripts/gen-round21-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-round24-preflight.ts`                  | `npx tsx scripts/gen-round24-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-round25-preflight.ts`                  | `npx tsx scripts/gen-round25-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-round26-preflight.ts`                  | `npx tsx scripts/gen-round26-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-round27-qa-preflight.ts`               | `npx tsx scripts/gen-round27-qa-preflight.ts`               | automation.config.json                                                                      |
| `scripts/gen-round28-preflight.ts`                  | `npx tsx scripts/gen-round28-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-round29-preflight.ts`                  | `npx tsx scripts/gen-round29-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-round36-preflight.ts`                  | `npx tsx scripts/gen-round36-preflight.ts`                  | automation.config.json                                                                      |
| `scripts/gen-web-scrape-reports.ts`                 | `npx tsx scripts/gen-web-scrape-reports.ts`                 | automation.config.json                                                                      |
| `scripts/generate-audit-pdf.ts`                     | `npx tsx scripts/generate-audit-pdf.ts`                     | automation.config.json, package.json                                                        |
| `scripts/graphify-local.mjs`                        | `node scripts/graphify-local.mjs`                           | automation.config.json                                                                      |
| `scripts/graphify-local.unit.mjs`                   | `node scripts/graphify-local.unit.mjs`                      | automation.config.json                                                                      |
| `scripts/graphify/README.md`                        | `documento`                                                 | sem chamador literal — manual                                                               |
| `scripts/graphify/setup.sh`                         | `sh scripts/graphify/setup.sh`                              | automation.config.json, package.json                                                        |
| `scripts/inventario/crons.mjs`                      | `node scripts/inventario/crons.mjs`                         | automation.config.json                                                                      |
| `scripts/inventario/crons.unit.mjs`                 | `node scripts/inventario/crons.unit.mjs`                    | automation.config.json, package.json                                                        |
| `scripts/inventario/gerar-crons.mjs`                | `node scripts/inventario/gerar-crons.mjs`                   | automation.config.json, package.json                                                        |
| `scripts/inventario/gerar-repo.mjs`                 | `node scripts/inventario/gerar-repo.mjs`                    | automation.config.json, package.json, workflow inventario-estado-semanal                    |
| `scripts/inventario/mudou-conteudo.mjs`             | `node scripts/inventario/mudou-conteudo.mjs`                | automation.config.json, workflow inventario-estado-semanal                                  |
| `scripts/inventario/mudou-conteudo.unit.mjs`        | `node scripts/inventario/mudou-conteudo.unit.mjs`           | automation.config.json, package.json, workflow inventario-estado-semanal                    |
| `scripts/inventario/producao-x-main.mjs`            | `node scripts/inventario/producao-x-main.mjs`               | automation.config.json, workflow producao-x-main                                            |
| `scripts/inventario/producao-x-main.unit.mjs`       | `node scripts/inventario/producao-x-main.unit.mjs`          | automation.config.json                                                                      |
| `scripts/lib/seguranca-processo.mjs`                | `node scripts/lib/seguranca-processo.mjs`                   | automation.config.json                                                                      |
| `scripts/lib/seguranca-processo.unit.mjs`           | `node scripts/lib/seguranca-processo.unit.mjs`              | automation.config.json                                                                      |
| `scripts/maintenance/README.md`                     | `documento`                                                 | sem chamador literal — manual                                                               |
| `scripts/maintenance/config.example.json`           | `configuração`                                              | sem chamador literal — manual                                                               |
| `scripts/maintenance/config.json`                   | `configuração`                                              | sem chamador literal — manual                                                               |
| `scripts/maintenance/lib.mjs`                       | `node scripts/maintenance/lib.mjs`                          | automation.config.json                                                                      |
| `scripts/maintenance/maintenance.unit.mjs`          | `node scripts/maintenance/maintenance.unit.mjs`             | automation.config.json, package.json                                                        |
| `scripts/maintenance/run.mjs`                       | `node scripts/maintenance/run.mjs`                          | automation.config.json                                                                      |
| `scripts/maintenance/run.sh`                        | `sh scripts/maintenance/run.sh`                             | automation.config.json, package.json                                                        |
| `scripts/maintenance/typecheck.mjs`                 | `node scripts/maintenance/typecheck.mjs`                    | automation.config.json                                                                      |
| `scripts/mc-r35-preflight.ts`                       | `npx tsx scripts/mc-r35-preflight.ts`                       | automation.config.json                                                                      |
| `scripts/mc-r40-preflight.ts`                       | `npx tsx scripts/mc-r40-preflight.ts`                       | automation.config.json                                                                      |
| `scripts/medir-tamanho-relacoes.sh`                 | `sh scripts/medir-tamanho-relacoes.sh`                      | automation.config.json, package.json                                                        |
| `scripts/patch-mcp-plugin.mjs`                      | `node scripts/patch-mcp-plugin.mjs`                         | automation.config.json, package.json                                                        |
| `scripts/regras_negocio/README.md`                  | `documento`                                                 | sem chamador literal — manual                                                               |
| `scripts/regras_negocio/generate.py`                | `python3 scripts/regras_negocio/generate.py`                | automation.config.json, package.json, workflow contexto                                     |
| `scripts/regras_negocio/indice.py`                  | `python3 scripts/regras_negocio/indice.py`                  | automation.config.json, workflow contexto                                                   |
| `scripts/regras_negocio/publish.sh`                 | `sh scripts/regras_negocio/publish.sh`                      | automation.config.json                                                                      |
| `scripts/regras_negocio/test_generate.py`           | `python3 scripts/regras_negocio/test_generate.py`           | automation.config.json                                                                      |
| `scripts/retire-functions.sh`                       | `sh scripts/retire-functions.sh`                            | automation.config.json, workflow functions-retirement                                       |
| `scripts/schema-drift-baseline.txt`                 | `lista (sem execução)`                                      | workflow db-migrations                                                                      |
| `scripts/secrets-allowlist.txt`                     | `lista (sem execução)`                                      | workflow ci                                                                                 |
| `scripts/seed_promo_brindes.sql`                    | `psql -f scripts/seed_promo_brindes.sql`                    | sem chamador literal — manual                                                               |
| `scripts/sim-scrape.ts`                             | `npx tsx scripts/sim-scrape.ts`                             | automation.config.json                                                                      |
| `scripts/sql/anon-execute-baseline.txt`             | `lista (sem execução)`                                      | sem chamador literal — manual                                                               |
| `scripts/sql/anon-table-select-baseline.txt`        | `lista (sem execução)`                                      | sem chamador literal — manual                                                               |
| `scripts/sql/auth-view-select-required.txt`         | `lista (sem execução)`                                      | sem chamador literal — manual                                                               |
| `scripts/sql/authenticated-required.txt`            | `lista (sem execução)`                                      | sem chamador literal — manual                                                               |
| `scripts/sql/check-anon-table-grants.sql`           | `psql -f scripts/sql/check-anon-table-grants.sql`           | sem chamador literal — manual                                                               |
| `scripts/sql/check-anon-table-select.sql`           | `psql -f scripts/sql/check-anon-table-select.sql`           | sem chamador literal — manual                                                               |
| `scripts/sql/check-audit-trail-readers.sql`         | `psql -f scripts/sql/check-audit-trail-readers.sql`         | sem chamador literal — manual                                                               |
| `scripts/sql/check-audit-triggers.sql`              | `psql -f scripts/sql/check-audit-triggers.sql`              | sem chamador literal — manual                                                               |
| `scripts/sql/check-auth-gates.sql`                  | `psql -f scripts/sql/check-auth-gates.sql`                  | sem chamador literal — manual                                                               |
| `scripts/sql/check-auth-table-select.sql`           | `psql -f scripts/sql/check-auth-table-select.sql`           | sem chamador literal — manual                                                               |
| `scripts/sql/check-auth-view-select.sql`            | `psql -f scripts/sql/check-auth-view-select.sql`            | sem chamador literal — manual                                                               |
| `scripts/sql/check-chave-hubspot.sql`               | `psql -f scripts/sql/check-chave-hubspot.sql`               | sem chamador literal — manual                                                               |
| `scripts/sql/check-dsar-erasure.sql`                | `psql -f scripts/sql/check-dsar-erasure.sql`                | sem chamador literal — manual                                                               |
| `scripts/sql/check-queue-kind-coverage.sql`         | `psql -f scripts/sql/check-queue-kind-coverage.sql`         | sem chamador literal — manual                                                               |
| `scripts/sql/check-reaper-dlq.sql`                  | `psql -f scripts/sql/check-reaper-dlq.sql`                  | sem chamador literal — manual                                                               |
| `scripts/sql/levantamento-055-jobs-importados.sql`  | `psql -f scripts/sql/levantamento-055-jobs-importados.sql`  | sem chamador literal — manual                                                               |
| `scripts/sql/levantamento-057-entregas-webhook.sql` | `psql -f scripts/sql/levantamento-057-entregas-webhook.sql` | sem chamador literal — manual                                                               |
| `scripts/sql/medir-limpeza-cron.sql`                | `psql -f scripts/sql/medir-limpeza-cron.sql`                | sem chamador literal — manual                                                               |
| `scripts/sql/medir-tamanho-relacoes.sql`            | `psql -f scripts/sql/medir-tamanho-relacoes.sql`            | sem chamador literal — manual                                                               |
| `scripts/sql/security-definer-allowlist.txt`        | `lista (sem execução)`                                      | sem chamador literal — manual                                                               |
| `scripts/sql/service-role-missing-baseline.txt`     | `lista (sem execução)`                                      | sem chamador literal — manual                                                               |
| `scripts/staged-autofix/README.md`                  | `documento`                                                 | sem chamador literal — manual                                                               |
| `scripts/staged-autofix/run.mjs`                    | `node scripts/staged-autofix/run.mjs`                       | automation.config.json, package.json                                                        |
| `scripts/staged-autofix/run.unit.mjs`               | `node scripts/staged-autofix/run.unit.mjs`                  | automation.config.json                                                                      |
| `scripts/status-levantamento-109.py`                | `python3 scripts/status-levantamento-109.py`                | automation.config.json, workflow contexto                                                   |
| `scripts/supabase_snapshot/README.md`               | `documento`                                                 | workflow contexto                                                                           |
| `scripts/supabase_snapshot/requirements.txt`        | `lista (sem execução)`                                      | workflow contexto                                                                           |
| `scripts/supabase_snapshot/snapshot.py`             | `python3 scripts/supabase_snapshot/snapshot.py`             | automation.config.json, package.json, workflow contexto, workflow inventario-estado-semanal |
| `scripts/supabase_snapshot/test_snapshot.py`        | `python3 scripts/supabase_snapshot/test_snapshot.py`        | automation.config.json                                                                      |

## Formato dos arquivos (prettier)

A config fica versionada na raiz (`.prettierrc`) para o formato não depender de
configuração fora do repositório: sem ela, um `.prettierrc` em diretório acima do
clone era aplicado em silêncio e o pre-commit reescrevia arquivos inteiros.

O pre-commit (`scripts/staged-autofix/run.mjs`) formata apenas arquivos que já
estavam em dia com essa config no último commit. Arquivo que já era dívida antiga
é preservado, porque reescrevê-lo transformaria um diff de uma linha no arquivo
todo. Para reformatar de propósito, use `npm run format` (respeita
`.prettierignore`).

## Hooks e workflows anteriores

Hooks inventariados: `.husky/_` era o hooksPath observado. A tabela registra os arquivos, sem afirmar bootstrap instalado ou execução efetiva em outro clone. O registro legacy desses hooks limita apenas execução arbitrária pelo dispatcher; o Git e a ponte preservam os gatilhos originais.

| Hook exato          | Gatilho Git original | Referência de inventário                              |
| ------------------- | -------------------- | ----------------------------------------------------- |
| `.husky/pre-commit` | `pre-commit`         | Hook preservado e encadeado antes do novo dispatcher. |

Workflows anteriores preservados: 5. Os gatilhos e condições de cada arquivo continuam definidos no YAML original; esta listagem não os promove ao novo pipeline e não executa suas operações.

- `.github/workflows/ci.yml`
- `.github/workflows/contexto.yml`
- `.github/workflows/db-migrations.yml`
- `.github/workflows/edge-tests-daily.yml`
- `.github/workflows/inventario-estado-semanal.yml`

Os helpers dos corretores anteriores são cobertos por suites de regressão em fixtures; a chamada operacional original continua no respectivo hook/workflow. Os quatro registros principais e helpers ficam explícitos no JSON, sem globs para novos arquivos.
