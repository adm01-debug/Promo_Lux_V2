# public.qa_test_runs

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `round` | `integer` | sim |  |  |  |
| 3 | `kind` | `text` | não |  |  |  |
| 4 | `suite` | `text` | sim |  |  |  |
| 5 | `tests_total` | `integer` | não | `0` |  |  |
| 6 | `tests_passed` | `integer` | não | `0` |  |  |
| 7 | `tests_failed` | `integer` | não | `0` |  |  |
| 8 | `tests_skipped` | `integer` | não | `0` |  |  |
| 9 | `duration_ms` | `integer` | não | `0` |  |  |
| 10 | `coverage_pct` | `numeric(5,2)` | sim |  |  |  |
| 11 | `commit_sha` | `text` | sim |  |  |  |
| 12 | `branch` | `text` | sim |  |  |  |
| 13 | `metadata` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 14 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 15 | `run_key` | `text` | sim |  |  | Etapa 166: chave natural da execucao do CI (execucao\|kind\|suite\|round). NULL = publicacao sem identificador de execucao, sem deduplicacao. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| qa_test_runs_coverage_check | CHECK | `CHECK (coverage_pct IS NULL OR coverage_pct >= 0::numeric AND coverage_pct <= 100::numeric)` |  |  | sim |
| qa_test_runs_kind_check | CHECK | `CHECK (kind = ANY (ARRAY['unit'::text, 'edge'::text, 'e2e'::text, 'integration'::text, 'lint'::text, 'typecheck'::text]))` |  |  | sim |
| qa_test_runs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| qa_test_runs_totals_check | CHECK | `CHECK (tests_total >= 0 AND tests_passed >= 0 AND tests_failed >= 0 AND tests_skipped >= 0 AND (tests_passed + tests_failed + tests_skipped) <= tests_total)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_qa_test_runs_created_at | btree | created_at | não | sim |  | `CREATE INDEX idx_qa_test_runs_created_at ON public.qa_test_runs USING btree (created_at DESC)` |
| idx_qa_test_runs_kind_created | btree | kind, created_at | não | sim |  | `CREATE INDEX idx_qa_test_runs_kind_created ON public.qa_test_runs USING btree (kind, created_at DESC)` |
| idx_qa_test_runs_round | btree | round | não | sim |  | `CREATE INDEX idx_qa_test_runs_round ON public.qa_test_runs USING btree (round DESC NULLS LAST)` |
| qa_test_runs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX qa_test_runs_pkey ON public.qa_test_runs USING btree (id)` |
| qa_test_runs_run_key_key | btree | run_key | sim | sim |  | `CREATE UNIQUE INDEX qa_test_runs_run_key_key ON public.qa_test_runs USING btree (run_key)` |


## Policies (RLS)

### `qa_runs_service_role_all`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `qa_test_runs_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `qa_test_runs_so_admin_le`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), ('admin'::text)::app_role)` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
