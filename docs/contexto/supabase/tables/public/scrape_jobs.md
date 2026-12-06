# public.scrape_jobs

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 5 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `external_id` | `text` | sim |  |  |  |
| 3 | `name` | `text` | não |  |  |  |
| 4 | `status` | `scrape_job_status` | não | `'pending'::scrape_job_status` |  |  |
| 5 | `source` | `text` | não | `'gmaps'::text` |  |  |
| 6 | `config` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 7 | `results_count` | `integer` | sim | `0` |  |  |
| 8 | `error_message` | `text` | sim |  |  |  |
| 9 | `started_at` | `timestamp with time zone` | sim |  |  |  |
| 10 | `completed_at` | `timestamp with time zone` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 14 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 15 | `auto_sync` | `boolean` | sim | `false` |  |  |
| 16 | `config_hash` | `text` | sim |  |  |  |
| 17 | `trace_id` | `uuid` | sim |  |  |  |
| 18 | `extra_reviews` | `boolean` | sim | `false` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| scrape_jobs_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| scrape_jobs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| scrape_jobs_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.automation_steps | automation_steps_job_id_fkey | job_id | CASCADE |
| public.job_exports | job_exports_job_id_fkey | job_id | CASCADE |
| public.scrape_queue | scrape_queue_scrape_job_id_fkey | scrape_job_id | SET NULL |
| public.scrape_results | scrape_results_job_id_fkey | job_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_scrape_jobs_created_at | btree | created_at | não | sim |  | `CREATE INDEX idx_scrape_jobs_created_at ON public.scrape_jobs USING btree (created_at DESC)` |
| idx_scrape_jobs_external_id | btree | external_id | não | sim |  | `CREATE INDEX idx_scrape_jobs_external_id ON public.scrape_jobs USING btree (external_id)` |
| idx_scrape_jobs_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_scrape_jobs_org ON public.scrape_jobs USING btree (organization_id)` |
| idx_scrape_jobs_org_status | btree | organization_id, status | não | sim |  | `CREATE INDEX idx_scrape_jobs_org_status ON public.scrape_jobs USING btree (organization_id, status)` |
| idx_scrape_jobs_pending_active | btree | created_at, id | não | sim | `(status = ANY (ARRAY['pending'::scrape_job_status, 'running'::scrape_job_status, 'working'::scrape_job_status]))` | `CREATE INDEX idx_scrape_jobs_pending_active ON public.scrape_jobs USING btree (created_at DESC, id) WHERE (status = ANY (ARRAY['pending'::scrape_job_status, 'running'::scrape_job_status, 'working'::scrape_job_status]))` |
| idx_scrape_jobs_source | btree | source | não | sim |  | `CREATE INDEX idx_scrape_jobs_source ON public.scrape_jobs USING btree (source)` |
| idx_scrape_jobs_status | btree | status | não | sim |  | `CREATE INDEX idx_scrape_jobs_status ON public.scrape_jobs USING btree (status)` |
| idx_scrape_jobs_user_created | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_scrape_jobs_user_created ON public.scrape_jobs USING btree (user_id, created_at DESC)` |
| idx_scrape_jobs_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_scrape_jobs_user_id ON public.scrape_jobs USING btree (user_id)` |
| scrape_jobs_org_config_active_uk | btree | organization_id, config_hash | sim | sim | `((status = ANY (ARRAY['pending'::scrape_job_status, 'running'::scrape_job_status, 'working'::scrape_job_status])) AND (config_hash IS NOT NULL))` | `CREATE UNIQUE INDEX scrape_jobs_org_config_active_uk ON public.scrape_jobs USING btree (organization_id, config_hash) WHERE ((status = ANY (ARRAY['pending'::scrape_job_status, 'running'::scrape_job_status, 'working'::scrape_job_status])) AND (config_hash IS NOT NULL))` |
| scrape_jobs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX scrape_jobs_pkey ON public.scrape_jobs USING btree (id)` |
| scrape_jobs_trace_id_idx | btree | trace_id | não | sim | `(trace_id IS NOT NULL)` | `CREATE INDEX scrape_jobs_trace_id_idx ON public.scrape_jobs USING btree (trace_id) WHERE (trace_id IS NOT NULL)` |


## Policies (RLS)

### `Admins delete scrape_jobs`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Members view scrape_jobs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert scrape_jobs`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update scrape_jobs`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `Service can manage scrape_jobs`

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
| prevent_user_id_change_scrape_jobs | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| scrape_jobs_set_config_hash_trg | BEFORE | INSERT OR UPDATE | ROW | enabled | public.scrape_jobs_set_config_hash |
| trg_audit_scrape_jobs | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event |
| trg_prevent_user_id_change_scrape_jobs | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_scrape_jobs_prevent_uid_change | BEFORE | UPDATE | ROW | enabled | public.prevent_user_id_change |
| trg_scrape_jobs_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_wh_scrape_jobs | AFTER | UPDATE | ROW | enabled | public.trg_scrape_job_webhook |
| update_scrape_jobs_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| anon | SELECT |
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
