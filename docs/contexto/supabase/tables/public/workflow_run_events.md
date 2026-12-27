# public.workflow_run_events

> Linha do tempo de uma execucao (inicio, pausa, retomada, fim), com chave de deduplicacao para nao repetir evento.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `run_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não |  |  |  |
| 4 | `event_type` | `text` | não |  |  |  |
| 5 | `step_name` | `text` | sim |  |  |  |
| 6 | `dedupe_key` | `text` | sim |  |  |  |
| 7 | `payload` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| workflow_run_events_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| workflow_run_events_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| workflow_run_events_run_id_fkey | FOREIGN KEY | `FOREIGN KEY (run_id) REFERENCES workflow_runs(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| workflow_run_events_type_check | CHECK | `CHECK (event_type = ANY (ARRAY['run_claimed'::text, 'step_started'::text, 'step_completed'::text, 'step_failed'::text, 'run_completed'::text, 'run_failed'::text, 'run_paused'::text, 'run_resumed'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_workflow_run_events_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_workflow_run_events_org ON public.workflow_run_events USING btree (organization_id, created_at DESC)` |
| idx_workflow_run_events_run | btree | run_id, created_at | não | sim |  | `CREATE INDEX idx_workflow_run_events_run ON public.workflow_run_events USING btree (run_id, created_at DESC)` |
| uq_workflow_run_events_dedupe | btree | run_id, dedupe_key | sim | sim | `(dedupe_key IS NOT NULL)` | `CREATE UNIQUE INDEX uq_workflow_run_events_dedupe ON public.workflow_run_events USING btree (run_id, dedupe_key) WHERE (dedupe_key IS NOT NULL)` |
| workflow_run_events_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX workflow_run_events_pkey ON public.workflow_run_events USING btree (id)` |


## Policies (RLS)

### `Members view workflow_run_events`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Service manage workflow_run_events`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_workflow_run_events_no_update | BEFORE | UPDATE | ROW | enabled | public.prevent_workflow_run_events_update |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
