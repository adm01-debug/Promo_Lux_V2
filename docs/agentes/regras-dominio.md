# Regras de domínio que o código não deixa óbvio — referência para agentes

Ler quando mexer em multi-tenant, filas/DLQ, scoring IPC, soft delete, Oracle/decisores ou nos testes de RLS.

## Multi-tenant — `withOrg` é obrigatório no front

- Acesso a tabela org-scoped vai por `import { db } from "@/integrations/supabase/withOrg"`, **não** pelo
  `supabase` cru. O wrapper injeta `organization_id` no INSERT/UPSERT, força `.eq("organization_id", ...)`
  em SELECT/UPDATE/DELETE e **lança** se o payload trouxer outra org
  (`src/integrations/supabase/withOrg.ts`).
- O escopo de cada tabela é declarado em `ORG_SCOPED_TABLES` (`withOrg.ts:87`) e `ORG_UNSCOPED_TABLES`
  (`withOrg.ts:151`). **Tabela sem classificação é bloqueada em runtime** (`withOrg.ts:292`). Criou tabela
  com `organization_id`? Entra em `ORG_SCOPED_TABLES` **e** no fixture
  `src/integrations/supabase/__tests__/org-scoped-tables.fixture.json` — `withOrg.registry.test.ts` falha
  se faltar. Rode junto: `npx vitest run src/integrations/supabase`.
- Org ativa fica em `localStorage` sob `lux:active-org` (`ACTIVE_ORG_STORAGE_KEY`); trocar de org é
  `setActiveOrgId` (coberto por `withOrg.switching.test.ts`).

## Multi-tenant — `service_role` nas edge functions é bypass de RLS

Função que roda com `service_role` ignora RLS por definição. **Toda** função que recebe id de linha
org-scoped no corpo da requisição (`contact_ids`, `organization_id`, …) precisa revalidar a associação do
chamador antes de ler/escrever, com `getUserOrgIds` / `isUserOrgMember` de
`supabase/functions/_shared/org-membership.ts`. Sem essa checagem, o `service_role` vira o bypass de
isolamento. Alertas de violação têm função própria (`org-violation-alerts`).

## Cobertura de RLS — registro obrigatório

`supabase/functions/_shared/rlsTableRegistry.ts` é a whitelist das tabelas multi-tenant exercitadas pela
edge `rls-tests`. **Tabela nova com RLS por organização sem entrada aqui faz o teste
`rls_coverage_complete` falhar.** Cada entrada declara `payload(orgId, userId, ctx)`, `requires` (tabelas
auxiliares criadas antes) e `excludeFromAnon` (para tabelas só de `service_role`, como
`webhook_deliveries`). ADR-002 e ADR-007 explicam o modelo.

## Pontuação IPC — uma formula só, em `_shared/domain/ipc/scoring.ts`

- `calculateIPCScore` (`supabase/functions/_shared/domain/ipc/scoring.ts`) é a **única** implementação que
  persiste `ipc_score`. Quem pontua chama ela: a raspagem (`_shared/scrape-results-save.ts`) e o motor de
  fluxos (`workflow-engine/index.ts`, nos dois caminhos — `action=run` e `action=recalculate-scores`).
  Nunca recrie cópia: até a etapa 095 o motor tinha a sua, com valores próprios, e a mesma empresa recebia
  duas notas.
- A nota é **50 pontos de aderência ao perfil ideal + 50 de sinais de contato** (e-mail 15, telefone 10,
  site 10, avaliação 15 a partir de 4,5 / 10 a partir de 4,0), arredondada e limitada a 0–100.
- Os 50 pontos de perfil são repartidos entre os critérios **na proporção dos pesos** que o dono define na
  tela de perfil ideal (etapa 096): a fatia de cada critério é `50 × peso / soma dos pesos`. Critério que
  o dono declara mas a empresa não atende (ou não tem dado para avaliar) vale zero e **continua no
  divisor** — tirar peso é a forma de tirar o critério da conta (slider em 0). Todos os pesos em zero =
  nenhum ponto de perfil.
- Critérios avaliados (ids gravados por `ICPConfigView`): `sector`, `location`, `employees` (texto livre na
  coluna; só pontua quando traz número), `revenue` (coluna numérica) e `online_presence` (`strong` = site +
  Instagram/LinkedIn, `medium` = site, `any` = sempre atende). Raspagem do GMaps **não** preenche
  `employees` nem `revenue`: para empresa raspada essas fatias são sempre zero.
- `ipc_config.criteria` chega em dois formatos (lista da tela e objeto legado `{ sectors, locations }`);
  `normalizarCriterios` aceita os dois. No objeto legado, sem peso gravado, valem os pesos da fórmula
  antiga (setor 30 / local 20), o que devolve exatamente a nota anterior. Sem perfil ativo, a linha de base
  é 50.
- Limite de lead qualificado: 60 (`src/components/lux/company-filters-utils.ts`, etapa 099).

## Update que não pode falhar em silêncio

`lusha_contacts` tem vários `CHECK`s (lista em `tables/public/lusha_contacts.md` do retrato): um `.update()`
sem checar o retorno transforma `23514` em nada e o contato trava no status anterior. Use
`updateContact` de `supabase/functions/_shared/safe-update.ts` — foi assim que um bug de persistência
sobreviveu semanas em produção.

**Coluna gerada (`428C9`), com divergência em aberto.** As migrations declaram
`lusha_contacts.linkedin_public_id` como `GENERATED ALWAYS` (`20260715135053`, `20260718142849`): não a
inclua em `insert`/`update`, porque no banco montado pelas migrations (replay, CI) isso dá `428C9`. O retrato
de produção de 2026-12-27 **diverge**: mostra a coluna como `text` comum, sem expressão, e nenhuma coluna
gerada em tabela alguma (nem `scrape_queue.payload_hash`, que a `20260723134109` declara gerada). O estado
real do banco é **NÃO VERIFICADO** (sem consulta direta); confira no catálogo antes de confiar na
deduplicação por `(organization_id, linkedin_public_id)`.

## Filas, DLQ e reaper

- Toda fila declara `queue_kind`; a cobertura é verificada por
  `scripts/check-queue-kind-coverage.sh` (`scripts/sql/check-queue-kind-coverage.sql`). Fila nova sem
  `queue_kind` é cobrado pelo job `db-guards` do `.github/workflows/ci.yml`; para rodar local, aponte `SUPABASE_DB_URL` e execute `scripts/check-queue-kind-coverage.sh`.
- Tarefa presa é recuperada pelo cron `reap-stuck-queue-tasks` (execuções em `qa_reaper_runs`). Replay de DLQ tem função dedicada por domínio
  (`instagram-dlq-replay`, `web-dlq-replay`) e alertas em `dlq-alerts`.
- Chamada externa passa por `_shared/circuit-breaker.ts`; estado em `circuit_breakers` e
  `circuit_breaker_snapshots`, alertas no cron `circuit-breaker-alerts-every-5min`. Não contorne o breaker
  com `fetch` direto.

## Soft delete

Exclusão de dado de negócio é **soft delete** (ADR-008); o expurgo real é a edge
`purge-soft-deleted`, chamada pelo cron `purge-soft-deleted-daily` (confira em `cron.md` se está ativo). Nunca `DELETE` físico em tabela de negócio sem o
dono. Consulta que esquece o filtro de soft delete devolve registro apagado — confira o padrão do módulo
vizinho antes de escrever a query.

## Auditoria

Trigger `log_audit_event` **não** está em todas as tabelas (confira em `triggers.md` do retrato). A
afirmação de auditorias antigas de que "100% dos INSERT/UPDATE são auditados" é **falsa** — não construa
feature assumindo trilha completa.
`scripts/check-audit-triggers.sh` cobra 1 trigger por tabela, sem duplicata.

## `SECURITY DEFINER` e allowlist

Função nova com `SECURITY DEFINER` precisa de
`SET search_path`, `EXECUTE` revogado de `anon`/`public` e entrada em
`scripts/sql/security-definer-allowlist.txt` (ADR-009, cobrado por `scripts/check-security-definer.sh`). A
view `v_sec_definer_anon_grants` vigia grants indevidos a `anon`, cobrada por
`scripts/check-anon-grants-view.sh`.

## Logging

ADR-006: **nenhum `console.log` em código de produção** (`src/`, `supabase/functions/`). Logging é
estruturado em JSON — nas edges, via `_shared/oracle-logger.ts` / `_shared/tracing.ts`. O scan que cobra
isso vive no job `security-scan` do `.github/workflows/ci.yml` e reprova a PR que violar.

## Feature flags

Integração desligada é flag em `feature_flags`, não código comentado. Exemplo vivo:
`use_places_api_new = false` com `"requires_connector": "google_maps"`. Antes de "ativar" algo, confira a
flag e o conector — e trate ativação de provedor pago como custo (item do dono).

## E2E — fixtures e usuários de teste

- `e2e/helpers/supabase.ts` fala direto com a Data API usando a chave `anon` para provar RLS; usa dois
  usuários (`E2E_USER_A_*` / `E2E_USER_B_*`) para provar isolamento entre tenants. Exige
  `E2E_SUPABASE_URL`/`E2E_SUPABASE_ANON_KEY` (ou os `VITE_*`): sem elas a suíte lança erro.
- `e2e/fixtures/companies.json` e `e2e/helpers/lushaMocks.ts` são fixtures — não troque por chamada real.
- O job `e2e` do `ci.yml` roda só parte das specs (`github-ci.md`); para as demais, `npm run test:e2e`
  localmente.
