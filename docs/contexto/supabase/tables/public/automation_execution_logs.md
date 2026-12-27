# public.automation_execution_logs

> Log detalhado das execucoes de automacao: fase, nivel, mensagem e o que originou cada linha. E o que a tela de diagnostico mostra.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | sim |
| replica identity | full |
| vem de extensão | não |
| usada por views | public.oracle_v2_health |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | sim |  |  |  |
| 4 | `workflow_id` | `uuid` | sim |  |  |  |
| 5 | `run_id` | `uuid` | sim |  |  |  |
| 6 | `scrape_job_id` | `uuid` | sim |  |  |  |
| 7 | `queue_task_id` | `uuid` | sim |  |  |  |
| 8 | `source` | `text` | não | `'system'::text` |  |  |
| 9 | `step_name` | `text` | sim |  |  |  |
| 10 | `step_index` | `integer` | sim |  |  |  |
| 11 | `phase` | `text` | não | `'execute'::text` |  |  |
| 12 | `status` | `text` | não | `'started'::text` |  |  |
| 13 | `level` | `text` | não | `'info'::text` |  |  |
| 14 | `message` | `text` | sim |  |  |  |
| 15 | `failure_reason` | `text` | sim |  |  |  |
| 16 | `error_detail` | `text` | sim |  |  |  |
| 17 | `http_status` | `integer` | sim |  |  |  |
| 18 | `transient` | `boolean` | sim |  |  |  |
| 19 | `duration_ms` | `integer` | sim |  |  |  |
| 20 | `attempt` | `integer` | sim |  |  |  |
| 21 | `max_attempts` | `integer` | sim |  |  |  |
| 22 | `correlation_id` | `uuid` | sim |  |  |  |
| 23 | `worker_id` | `text` | sim |  |  |  |
| 24 | `metadata` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 25 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| automation_execution_logs_level_check | CHECK | `CHECK (level = ANY (ARRAY['info'::text, 'warn'::text, 'error'::text]))` |  |  | sim |
| automation_execution_logs_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| automation_execution_logs_phase_check | CHECK | `CHECK (phase = ANY (ARRAY['claim'::text, 'execute'::text, 'complete'::text, 'fail'::text, 'retry'::text, 'dead_letter'::text, 'cancel'::text]))` |  |  | sim |
| automation_execution_logs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| automation_execution_logs_status_check | CHECK | `CHECK (status = ANY (ARRAY['started'::text, 'succeeded'::text, 'failed'::text, 'retrying'::text, 'dead'::text, 'cancelled'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| automation_execution_logs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX automation_execution_logs_pkey ON public.automation_execution_logs USING btree (id)` |
| idx_autoexec_correlation | btree | correlation_id | não | sim |  | `CREATE INDEX idx_autoexec_correlation ON public.automation_execution_logs USING btree (correlation_id)` |
| idx_autoexec_created_brin | brin | created_at | não | sim |  | `CREATE INDEX idx_autoexec_created_brin ON public.automation_execution_logs USING brin (created_at) WITH (pages_per_range='32')` |
| idx_autoexec_errors | btree | organization_id, created_at | não | sim | `(level = 'error'::text)` | `CREATE INDEX idx_autoexec_errors ON public.automation_execution_logs USING btree (organization_id, created_at DESC) WHERE (level = 'error'::text)` |
| idx_autoexec_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_autoexec_org_created ON public.automation_execution_logs USING btree (organization_id, created_at DESC)` |
| idx_autoexec_queue_task | btree | queue_task_id | não | sim |  | `CREATE INDEX idx_autoexec_queue_task ON public.automation_execution_logs USING btree (queue_task_id)` |
| idx_autoexec_run | btree | run_id | não | sim |  | `CREATE INDEX idx_autoexec_run ON public.automation_execution_logs USING btree (run_id)` |
| idx_autoexec_scrape_job | btree | scrape_job_id | não | sim |  | `CREATE INDEX idx_autoexec_scrape_job ON public.automation_execution_logs USING btree (scrape_job_id)` |
| idx_automation_logs_correlation | btree | correlation_id, created_at | não | sim | `(correlation_id IS NOT NULL)` | `CREATE INDEX idx_automation_logs_correlation ON public.automation_execution_logs USING btree (correlation_id, created_at DESC) WHERE (correlation_id IS NOT NULL)` |
| idx_automation_logs_source_status_date | btree | source, status, created_at | não | sim |  | `CREATE INDEX idx_automation_logs_source_status_date ON public.automation_execution_logs USING btree (source, status, created_at DESC)` |
| idx_automation_logs_status_created | btree | status, created_at | não | sim | `(status = ANY (ARRAY['failed'::text, 'timeout'::text]))` | `CREATE INDEX idx_automation_logs_status_created ON public.automation_execution_logs USING btree (status, created_at DESC) WHERE (status = ANY (ARRAY['failed'::text, 'timeout'::text]))` |


## Policies (RLS)

### `Admins removem logs de automacao escopado por organizacao`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Membros registram logs na sua organização`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `is_org_member(organization_id, auth.uid())` |

### `Membros veem logs de automação da sua organização`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
