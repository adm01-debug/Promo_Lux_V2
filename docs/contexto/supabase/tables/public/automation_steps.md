# public.automation_steps

> Passo de uma execucao de automacao ou raspagem, com estado, mensagem e o retorno de cada etapa.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `job_id` | `uuid` | sim |  |  |  |
| 3 | `run_id` | `uuid` | sim |  |  |  |
| 4 | `organization_id` | `uuid` | não |  |  |  |
| 5 | `name` | `text` | não |  |  |  |
| 6 | `status` | `automation_status` | sim | `'pending'::automation_status` |  |  |
| 7 | `message` | `text` | sim |  |  |  |
| 8 | `payload` | `jsonb` | sim |  |  |  |
| 9 | `error_stack` | `text` | sim |  |  |  |
| 10 | `started_at` | `timestamp with time zone` | sim | `now()` |  |  |
| 11 | `completed_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `created_at` | `timestamp with time zone` | sim | `now()` |  |  |
| 13 | `updated_at` | `timestamp with time zone` | sim | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| automation_steps_job_id_fkey | FOREIGN KEY | `FOREIGN KEY (job_id) REFERENCES scrape_jobs(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| automation_steps_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| automation_steps_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| automation_steps_run_id_fkey | FOREIGN KEY | `FOREIGN KEY (run_id) REFERENCES workflow_runs(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| automation_steps_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX automation_steps_pkey ON public.automation_steps USING btree (id)` |
| idx_automation_steps_job_id | btree | job_id | não | sim |  | `CREATE INDEX idx_automation_steps_job_id ON public.automation_steps USING btree (job_id)` |
| idx_automation_steps_org_id | btree | organization_id | não | sim |  | `CREATE INDEX idx_automation_steps_org_id ON public.automation_steps USING btree (organization_id)` |
| idx_automation_steps_pending | btree | run_id, created_at | não | sim | `(status = ANY (ARRAY['pending'::automation_status, 'running'::automation_status]))` | `CREATE INDEX idx_automation_steps_pending ON public.automation_steps USING btree (run_id, created_at) WHERE (status = ANY (ARRAY['pending'::automation_status, 'running'::automation_status]))` |
| idx_automation_steps_run_id | btree | run_id | não | sim |  | `CREATE INDEX idx_automation_steps_run_id ON public.automation_steps USING btree (run_id)` |


## Policies (RLS)

### `Users can delete automation steps for their organization`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |
| WITH CHECK |  |

### `Users can insert automation steps for their organization`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | public |
| USING |  |
| WITH CHECK | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |

### `Users can update automation steps for their organization`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |
| WITH CHECK |  |

### `Users can view their organization's automation steps`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_automation_steps | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| update_automation_steps_updated_at_trigger | BEFORE | UPDATE | ROW | enabled | public.update_automation_steps_updated_at |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
