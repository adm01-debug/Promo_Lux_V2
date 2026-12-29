# ESTADO ATUAL DO SISTEMA — LUX IA

> **Auditoria de estado.** O que o sistema **deveria** fazer — o que **de fato** está implementado e rodando.
> **Retrato vivo:** 2026-01-02 — **Projeto Supabase:** `pttzwlbidamibjssqiqb` — **Repositório:** `adm01-debug/Promo_Lux_V2`.
> Os números de código foram medidos no repositório nesta data; os de banco, no snapshot da branch `contexto`
> (`docs/contexto/supabase/snapshot.json`, gerado a cada 10 min pelo workflow `contexto`).
>
> **Revisões anteriores:** 2026-11-21 (`7e2e6d28`) e 2026-08-16 (`890c18d`). As seções 3 a 10 ainda são o
> texto da revisão de 2026-11-21; onde houver número, ele é daquela data.

---

## 1. Veredito em uma tela

O LUX IA **não é um protótipo e não está em estado de emergência**. Medido em **2026-01-02**:

- **129.247 linhas** em `src/` (**861 arquivos TS/TSX**) e **310 arquivos TS** em `supabase/functions/` (**81 pastas**).
- **502 migrations** versionadas em `supabase/migrations/`.
- **164 tabelas** em `public`, **1.984 colunas**, **404 policies** cobrindo **145** tabelas; as 19 sem policy são
  **7 tabelas internas** (`service_role`-only) mais **12 views** de leitura — nenhuma exposta a `anon`.
- **405 arquivos de teste**; **2.970 testes** passando.
- **8 extensões** instaladas — lista em §2 e em `docs/DATA_DICTIONARY.md`.

**Tradução para decisão:** a fundação (CI, ledger, migrations íntegras, testes, RLS) **está no lugar**. O que
resta é fechar as etapas do plano de execução que dependem de decisão de negócio e de autorização para
DDL em produção.

---

## 2. Contagem honesta

Tudo medido em **2026-01-02**. A coluna "fonte" diz onde cada número foi lido — nenhum foi estimado.

| Dimensão | Medido | Fonte |
|---|---:|---|
| Arquivos TS/TSX em `src/` | **861** | `find src -name '*.ts' -o -name '*.tsx'` |
| Linhas em `src/` | **129.247** | `wc -l` sobre os mesmos arquivos |
| Pastas em `supabase/functions/` | **81** | `find supabase/functions -maxdepth 1 -type d` |
| Arquivos TS em `supabase/functions/` | **310** | `find supabase/functions -name '*.ts'` |
| Migrations versionadas | **502** | `ls supabase/migrations/*.sql` |
| Arquivos de teste | **405** | `*.test.ts(x)` / `*.spec.ts(x)` |
| Testes passando | **2.970** | `npx vitest run` |
| Tabelas em `public` | **164** | `docs/contexto/supabase/snapshot.json` (branch `contexto`) |
| Colunas em `public` | **1.984** | idem |
| Policies | **404**, cobrindo **145** tabelas | idem |
| Sem policy | **19** = 7 tabelas `service_role`-only + 12 views | idem |
| Extensões instaladas | **8** | idem |

**Como ler isso:** as 19 sem policy não são falha de RLS — são tabelas de trabalho do servidor
(`service_role`-only, que negam tudo para `anon`/`authenticated`) e views de leitura. O que importa é que **nenhuma tabela exposta ao cliente ficou sem
policy**. O dicionário de dados (`docs/DATA_DICTIONARY.md`) descreve cada uma.

---

> **Revisão anterior (2026-11-21, commit `7e2e6d28`), preservada como histórico.** Os números dela não
> descrevem o sistema hoje; servem para rastrear o que mudou desde então.

<details>
<summary>Revisão de 2026-11-21 — texto original</summary>

## 1. Veredito em uma tela

O LUX IA **não é um protótipo e não está em estado de emergência**. Medido hoje:

- **70.751 linhas** em `src/` (**544 arquivos TS/TSX**) e **21.755 linhas** em `supabase/functions/` (123 arquivos).
- **281 migrations** versionadas, **todas legíveis** (zero em base64), registradas no ledger
  `supabase_migrations.schema_migrations`.
- **96 tabelas** de negócio, **96 com RLS ligado**, **zero** com RLS sem nenhuma policy.
- **59 Edge Functions** em produção, todas presentes no repositório (zero órfãs).
- **30 jobs de cron ativos**, com **293.319 execuções bem-sucedidas nos últimos 30 dias e zero falhas**.
- **1.313 testes** passando em 143 arquivos; `tsc --noEmit` exit 0; eslint **21 errors**; `vite build` OK.
  Os 21 erros são herdados de `scripts/gen-round18-preflight.ts`, `supabase/functions/_shared/hiker-client.ts`,
  `supabase/functions/instagram-enqueue/index.ts` e `supabase/functions/instagram-worker/index.ts`
  (evidência: `npx eslint .` → `✖ 21 problems (21 errors, 0 warnings)`, 2026-11-29).
- **CI verde**: `CI Pipeline` (`quality-gate`, `security-scan`, `db-guards`), `Edge Functions Daily Tests`, `Automação local`, `Edge Functions Deploy`, `Dependency Review`.

**Tradução para decisão:** a base que estava faltando em agosto (CI, ledger, migrations íntegras, testes rodando) **foi construída**. O que resta não é consertar a fundação — é decidir sobre as **7 funcionalidades "enterprise" que nunca foram construídas** e sobre dois pontos de **retenção de dados** que já têm correção pronta e aguardando sua autorização.

---

</details>

## 3. Riscos remanescentes, por gravidade

> **Reconciliado em 2026-11-21** com medição direta do banco (`pg_class` + `pg_policy`) e do repo. Os itens R1 e R3 foram corrigidos por estarem desatualizados: R1 media 7 tabelas ausentes, mas 6 existem com RLS; R3 já foi resolvido pela PR #97.

### 🟡 R1 — Seis das sete funcionalidades "enterprise" já existem; falta `field_history`

**Reconciliado por medição direta** em 2026-11-21 (`pg_class` + `pg_policy`). O texto anterior afirmava que as sete estavam ausentes — estava errado:

| Item | Estado medido |
|---|---|
| `scheduled_reports` | ✅ existe — RLS ligado, 4 policies |
| `dashboard_layouts` | ✅ existe — RLS ligado, 5 policies |
| `bulk_imports` | ✅ existe — RLS ligado, 3 policies |
| `deal_predictions` | ✅ existe — RLS ligado, 5 policies |
| `lead_scores` | ✅ existe — RLS ligado, 5 policies |
| `role_permissions` | ✅ existe — RLS ligado, 5 policies, 210 linhas |
| `field_history` | ❌ ausente — nenhum código referencia |

Fora do escopo construído, confirmadas ausentes por `pg_class` e **sem nenhuma referência** em `src/**` ou `supabase/functions/**`: `field_history`, `activities`, `tasks`, `invitations`, `saml_providers`. São features nunca construídas — não bug de integração.

### 🟠 R2 — `cron.job_run_details` cresce sem poda: 1013 MB

A maior relação do banco inteiro: **1.108.334 linhas, ~1013 MB, +4 MB/dia**. `qa_reaper_runs` soma outros 26 MB (164.631 linhas). Dos 12 `prune_*`/`purge_*` existentes, **nenhum** cobria essas duas.

**Correção pronta e simulada**, aguardando autorização (é DDL em produção): PR #98 — retenção de 30 dias, apaga em lotes, medido em **815.022 linhas em 40 s**.

### ✅ R3 — Resolvido: `mcp-query` agora tem fonte versionada

`mcp-query` rodava em produção (`v7`, `ACTIVE`) desde 08/09/2026 sem fonte no repo. **PR #97 mergeada** em 2026-11-21T20:04:10Z: source recuperada do bundle publicado e versionada em `supabase/functions/mcp-query/index.ts` (3929 bytes), com a seção `[functions.mcp-query] verify_jwt = false` em `supabase/config.toml:45-46`.

### 🟡 R4 — Três itens de infra fora do nosso controle

| Item | Situação |
|---|---|
| `Supabase Preview` vermelho | `413 request entity too large` da infra de branching. Provado que **não vem do diff** (falha idêntica sem as linhas novas). Não é *required* no ruleset `27261319`. |
| Deploy de `workflow-engine` | `500` interno do Supabase, pré-existente. |
| `estado/` detalhado por dimensão | Os 5 arquivos de `docs/estado/` são de agosto e continuam com os números antigos. Este índice é que está atualizado. |

---

## 4. O que está bom — medido, não presumido

- **Portão de qualidade funciona de verdade.** `.github/workflows/ci.yml` é YAML válido (`CI Pipeline`, jobs `quality-gate`, `security-scan`, `db-guards`) e roda verde. Em agosto este arquivo estava em base64 e o portão nunca executou.
- **Banco é reconstruível.** Ledger com 220 migrations, 220 arquivos íntegros. `supabase db reset` reproduz o schema versionado.
- **Nenhuma tabela com RLS aberta.** 96/96 com RLS, nenhuma sem policy. Matriz de bypass 9 × 7 (anon, chave falsa, service_role): **anônimo e chave falsa = 401 em 100% dos casos; service_role = 200 em 100%**. Zero bypass.
- **Cron não silencia falha.** 293.319 execuções em 30 dias, 0 falhas. Os 401 que apareceram em 21/11 foram entre 18:40–18:49Z, antes do rewrite do gate; depois de 19:05Z, 198 respostas e todas 200.
- **Sem código morto no front.** 258 arquivos `.tsx` em `src/components`, dos quais 25 são `*.test.tsx` (233 de código). Varredura de referência: os arquivos sem referência externa são **todos** testes.
- **`exec_sql` REMOVIDA.** O RCE que existia (executável por `anon`/`authenticated` via REST RPC) teve a ACL fechada pela migration `20261113185209` (só `postgres`/`service_role`). **Correção do registro (etapa 030):** o comentário em `20261113185209_*.sql:2-5` afirma que não existia chamador em `src/` nem em `supabase/functions/`, e essa afirmação levou uma auditoria anterior a dar o risco por encerrado — estava **errada**: `supabase/functions/mcp-query/index.ts` chamava `exec_sql` com a chave mestra, e o `REVOKE` não tira a função de quem usa `service_role`. O risco só foi fechado de fato em 2026-12-02, pela PR #373: `supabase/migrations/20261130060000_remove_exec_sql_run_readonly.sql` faz `DROP FUNCTION IF EXISTS public.exec_sql` (com bloco que levanta exceção se a função sobreviver) e publica `run_readonly_query`, concedida apenas a `service_role`; `supabase/migrations/20261202030000_run_readonly_query_endurecida.sql` acrescenta portão positivo (`SELECT`/`WITH`), portão negativo em qualquer posição (inclusive dentro de CTE), instrução única e transação somente leitura por `set_config`. As migrations antigas não foram editadas: arquivo de migration é histórico. (Registro vindo da PR #245, com os nomes de migration corrigidos para as que de fato entraram.)
- **Segredo não está no histórico.** `MCP_SECRET` nunca apareceu em `git log --all -S`. `VITE_ADMIN_LIST_TOKEN` foi **eliminado** (PR #144): o endpoint `admin-list-companies` agora exige JWT + papel `admin` em `organization_members`, então não há mais segredo a vazar.

---

## 5. O que esta revisão NÃO cobriu

- Teste de carga / comportamento sob concorrência.
- Restore de backup ponta a ponta (só foi verificado que o ledger e as migrations permitem reconstrução teórica).
- Revisão de acessibilidade e i18n da UI.
- Custo por chamada de cada integração externa (GMaps, Mapbox, Lusha, Bitrix).

---

## 6. Próximos passos, por valor

### Aguardando sua autorização (regra 8 — DDL/deploy em produção)

1. **PR #120** — cron `instagram-worker-1min`. O worker consome `instagram_scrape_queue` mas não tinha entrada em `cron.job`; medido: `Select-String "instagram-worker" supabase/migrations/*.sql` → 0 ocorrências. Sem ele, a tarefa enfileirada pelo painel (PR #119) fica em `queued` para sempre.
2. **PR #98 — mergeada** (`bb305ef6`). Retenção aplicada e verificada em produção: `cron.job_run_details` caiu de **1013 MB para 135 MB** (295.748 linhas) e `qa_reaper_runs` está com 165.024 linhas; o cron `prune-cron-job-run-details-daily` roda às 03:41 com `active=True`.

*(PR #97 já mergeada em 2026-11-21T20:04:10Z — ver §R3.)*

### Decisão de negócio

4. **Features enterprise pendentes** (§R1). Das cinco listadas como "nunca construídas", **quatro existem** e foram verificadas nesta revisão: `activities` → `deal_activities` + `DealDetailDrawer:140` (timeline por deal), `tasks` → `deal_tasks` + `DealTasksPanel`, `invitations` → `organization_invites` + `InviteSection.tsx`, `field_history` → `audit_logs.old_data/new_data` + `AuditTrailPanel` montado em `Monitoring.tsx:635`. **Realmente ausente: `saml_providers`** (0 tabelas, 0 refs) — é escopo de SSO enterprise, não bug.
5. **Motores prontos sem chamador** — `deliverability-check` (298 linhas, SPF/DKIM/DMARC/MX) e `email-verify` (291 linhas, formato/MX/descartável/conta de função) estavam deployados e **nenhum código os chamava**; `docs/GAPS-ENTERPRISE.md:98,111` os listava como "Inexistente". As PRs #121 e #122 fazem a integração na UI.

---

## 7. Verificação independente desta revisão

Tudo abaixo foi executado nesta data, com o resultado registrado:

| Verificação | Resultado |
|---|---|
| 59 functions × 2 preflights CORS | 114 OK; as 4 "falhas" são `audit-logs-prune` e `purge-soft-deleted`, cron-only sem CORS **por desenho documentado no código** |
| Matriz de bypass 9 cenários × 7 functions | 0 bypass |
| `vitest run` | 987/987 passed |
| `deno check` nas functions tocadas | 3/3 OK |
| `deno check` no `mcp-query` recuperado | OK |
| `scripts/check-functions-lint.sh` | `OK: 59 functions validas` |
| `purge_soft_deleted()` e `reap_stuck_queue_tasks(900)` | executam em transação com ROLLBACK sem erro |
| 24 functions com `verify_jwt=false` | 23 bloqueadas por gate próprio; só `track-open` é público (pixel de e-mail com HMAC, correto por desenho) |
| RPCs usadas pelo código | todas existem; `soft_delete_record`, `restore_soft_deleted`, `dashboard_snapshots` não são referenciadas em lugar nenhum |

---

## 8. O que mudou desde a auditoria de 2026-08-16

Comparação item a item com o documento anterior (`890c18d`). Nenhum destes é mais um risco ativo:

| Claim de agosto | Realidade medida em 21/11/2026 |
|---|---|
| "9 arquivos corrompidos em base64" | **8 dos 9 corrigidos.** Sobrou só `docs/auth.md` (documentação, não código). `ci.yml` tem 154 linhas e é YAML válido. |
| "O pipeline de CI nunca rodou; 30 últimas execuções 100% falha" | **Falso hoje.** `CI Pipeline` verde, 3 jobs. |
| "Nenhum dos 3 workflows está verde" | **Falso hoje.** CI, Deno, Automação, Deploy e Dependency Review verdes. |
| "Os 111 arquivos de teste não protegem nada" | **987 testes rodando em CI**, 69 arquivos. |
| "`supabase_migrations.schema_migrations` não existe" | **Existe, com 220 migrations registradas.** |
| "4 migrations corrompidas em base64" | **0 migrations ilegíveis.** As 7 com uma linha só foram decodificadas: são SQL de uma linha, válido, e **todos os objetos existem em produção** (`companies.lat/lng`, `profiles.onboarding_completed`, `audit_action='execute'`, `default_sla_seconds`, policies de `companies`/`profiles`). |
| "61,1% das tabelas vazias (58 de 95)" | **63,8% (95 de 149 contando views/internas; 96 tabelas de negócio).** Herança, não regressão: as features de SLA/fila/DLQ/automação continuam sem tráfego. |
| "Alertas de DLQ mortos há 30 dias" | **0 falhas de cron em 30 dias.** |
| "57 Edge Functions" | **59**, todas com fonte no repo. |
| "30 jobs agendados" | **30 ativos**, agora **versionados** pela migration `20261121190000`. |

### Errata desta revisão

- **E1** — "arquivo em base64" não é um critério confiável sozinho. 7 migrations têm 0 quebras de linha porque são **uma única instrução SQL**, não porque estão corrompidas. O critério correto é tentar decodificar como base64 ou tentar parsear como SQL.
- **E2** — `cron.job_run_details` é a maior tabela do banco, não `qa_reaper_runs`. A primeira rodada desta auditoria olhou só `pg_stat_user_tables`, que **não inclui o schema `cron`**.
- **E3** — a policy `"Companies can be deleted by anyone"` existe no arquivo de migration mas **não está em produção** (foi substituída por `Admins delete companies` com `has_org_role(...)`). `anon` tem GRANT de DELETE, mas RLS filtra: simulação como `anon` retorna 0 linhas. Não é exposição ativa.

---

## 9. Critério de pronto — autoavaliação honesta

> **Histórico (revisão de 2026-11-21).** Os números desta tabela são daquela data; os de hoje estão nas
> seções 1 e 2, no topo.

| Critério | Estado |
|---|---|
| CI verde e bloqueante | ✅ |
| Banco reconstruível do repositório | ✅ 220/220 no ledger |
| RLS em 100% das tabelas | ✅ 96/96, zero sem policy |
| Zero bypass de autenticação | ✅ matriz 9×7 |
| Crons sem falha silenciosa | ✅ 293.319 / 0 |
| Testes rodando | ✅ 987 |
| Zero function órfã em produção | ✅ (fecha com a PR #97) |
| Sem dado crescendo sem limite | ⏳ PR #98 |
| Todas as features planejadas construídas | ❌ 7 enterprise — decisão sua |

---

## 10. Anexos — atenção ao ano de cada um

Os cinco anexos de `docs/estado/` **não foram atualizados junto com esta revisão**. São retratos de
**2026-08-16** (commit `890c18d`), anteriores à medição de 2026-11-21 que sustenta este documento.

| Anexo | Data | Estado |
|---|---|---|
| [`estado/01-frontend.md`](estado/01-frontend.md) | 2026-08-16 | ⚠️ histórico — 1 conclusão corrigida em 2026-12-05 (`PermissionGate` está em uso, 33 pontos) |
| [`estado/02-backend-edge-functions.md`](estado/02-backend-edge-functions.md) | 2026-08-16 | ⚠️ histórico — corrigido em 2026-12-04 (`system-recovery-status` está em uso) |
| [`estado/03-dados-e-runtime.md`](estado/03-dados-e-runtime.md) | 2026-08-16 | ⚠️ histórico — corrigido em 2026-12-05 (`schema_migrations` existe, 355 linhas) |
| [`estado/04-integracoes.md`](estado/04-integracoes.md) | 2026-08-16 | ⚠️ histórico — corrigido em 2026-12-05 (Instagram tem cron ativo; tracking de e-mail está ligado) |
| [`estado/05-infra-ci-testes.md`](estado/05-infra-ci-testes.md) | 2026-08-16 | ⚠️ histórico — corrigido em 2026-12-04 |

**Regra:** para saber o estado atual, leia **este documento**. Os anexos servem para rastrear o que já
foi corrigido desde agosto — cada afirmação vencida está riscada, com a correção e a data ao lado.
