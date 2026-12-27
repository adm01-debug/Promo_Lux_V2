# public.workflow_runs

> Cada execucao de uma automacao: estado, passo atual, resultados, erro e os campos de pausa (`waiting_until`, `paused_*`) usados pela espera entre passos.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `workflow_id` | `uuid` | não |  |  |  |
| 3 | `status` | `text` | não | `'pending'::text` |  |  |
| 4 | `current_step` | `text` | sim |  |  |  |
| 5 | `results` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 6 | `error_message` | `text` | sim |  |  |  |
| 7 | `started_at` | `timestamp with time zone` | sim | `now()` |  |  |
| 8 | `completed_at` | `timestamp with time zone` | sim |  |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 11 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 12 | `locked_by` | `text` | sim |  |  |  |
| 13 | `locked_until` | `timestamp with time zone` | sim |  |  |  |
| 14 | `heartbeat_at` | `timestamp with time zone` | sim |  |  |  |
| 15 | `attempt` | `integer` | não | `0` |  |  |
| 16 | `waiting_until` | `timestamp with time zone` | sim |  |  | E5: instante em que o run pausado num passo `wait` pode ser retomado; null = nao pausado. |
| 17 | `paused_step_index` | `integer` | sim |  |  | E5: indice (em results.steps) do passo `wait` que pausou o run. |
| 18 | `paused_reason` | `text` | sim |  |  |  |
| 19 | `remaining_steps` | `jsonb` | sim |  |  | E5: passos ainda nao executados, ja com as variaveis resolvidas, para a retomada nao depender de recalcular. |
| 20 | `paused_company_ids` | `jsonb` | sim |  |  |  |
| 21 | `paused_condition_false` | `boolean` | sim | `false` |  |  |
| 22 | `paused_variables` | `jsonb` | sim | `'{}'::jsonb` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| workflow_runs_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| workflow_runs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| workflow_runs_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text, 'paused'::text, 'completed'::text, 'failed'::text, 'cancelled'::text]))` |  |  | sim |
| workflow_runs_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| workflow_runs_workflow_id_fkey | FOREIGN KEY | `FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.automation_steps | automation_steps_run_id_fkey | run_id | CASCADE |
| public.workflow_run_events | workflow_run_events_run_id_fkey | run_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_workflow_runs_active | btree | created_at | não | sim | `(status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` | `CREATE INDEX idx_workflow_runs_active ON public.workflow_runs USING btree (created_at) WHERE (status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` |
| idx_workflow_runs_claim | btree | status, locked_until | não | sim | `(status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` | `CREATE INDEX idx_workflow_runs_claim ON public.workflow_runs USING btree (status, locked_until) WHERE (status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` |
| idx_workflow_runs_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_workflow_runs_org ON public.workflow_runs USING btree (organization_id)` |
| idx_workflow_runs_running | btree | workflow_id, started_at | não | sim | `(status = 'running'::text)` | `CREATE INDEX idx_workflow_runs_running ON public.workflow_runs USING btree (workflow_id, started_at DESC) WHERE (status = 'running'::text)` |
| idx_workflow_runs_status | btree | status | não | sim |  | `CREATE INDEX idx_workflow_runs_status ON public.workflow_runs USING btree (status)` |
| idx_workflow_runs_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_workflow_runs_user_id ON public.workflow_runs USING btree (user_id)` |
| idx_workflow_runs_waiting_until | btree | waiting_until | não | sim | `((status = 'paused'::text) AND (waiting_until IS NOT NULL))` | `CREATE INDEX idx_workflow_runs_waiting_until ON public.workflow_runs USING btree (waiting_until) WHERE ((status = 'paused'::text) AND (waiting_until IS NOT NULL))` |
| idx_workflow_runs_workflow_id | btree | workflow_id | não | sim |  | `CREATE INDEX idx_workflow_runs_workflow_id ON public.workflow_runs USING btree (workflow_id)` |
| uq_workflow_runs_one_active | btree | workflow_id | sim | sim | `(status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` | `CREATE UNIQUE INDEX uq_workflow_runs_one_active ON public.workflow_runs USING btree (workflow_id) WHERE (status = ANY (ARRAY['pending'::text, 'queued'::text, 'running'::text]))` |
| workflow_runs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX workflow_runs_pkey ON public.workflow_runs USING btree (id)` |


## Policies (RLS)

### `Admins delete workflow_runs`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view workflow_runs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert workflow_runs`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update workflow_runs`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `Service can manage workflow_runs`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `Users can delete own workflow_runs`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(user_id = auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_workflow_runs | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event |
| trg_notify_workflow_complete | AFTER | UPDATE | ROW | enabled | public.notify_on_workflow_complete |
| trg_prevent_user_id_change_workflow_runs | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_wh_workflow_runs | AFTER | UPDATE | ROW | enabled | public.trg_workflow_run_webhook |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
