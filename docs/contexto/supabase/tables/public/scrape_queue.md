# public.scrape_queue

> Fila de trabalho da raspagem: payload, tentativas, proxima tentativa, reserva do worker e prioridade.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | sim |
| replica identity | full |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | não |  |  |  |
| 4 | `scrape_job_id` | `uuid` | sim |  |  |  |
| 5 | `source` | `text` | não | `'gmaps'::text` |  |  |
| 6 | `payload` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 7 | `status` | `scrape_queue_status` | não | `'queued'::scrape_queue_status` |  |  |
| 8 | `attempts` | `integer` | não | `0` |  |  |
| 9 | `max_attempts` | `integer` | não | `6` |  |  |
| 10 | `priority` | `integer` | não | `0` |  |  |
| 11 | `base_delay_secs` | `integer` | não | `5` |  |  |
| 12 | `max_delay_secs` | `integer` | não | `300` |  |  |
| 13 | `next_run_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `locked_at` | `timestamp with time zone` | sim |  |  |  |
| 15 | `locked_by` | `text` | sim |  |  |  |
| 16 | `last_error` | `text` | sim |  |  |  |
| 17 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 18 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 19 | `payload_hash` | `text` | sim |  |  |  |
| 20 | `sla_seconds` | `integer` | sim | `default_sla_seconds('scrape'::text)` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| scrape_queue_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| scrape_queue_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| scrape_queue_scrape_job_id_fkey | FOREIGN KEY | `FOREIGN KEY (scrape_job_id) REFERENCES scrape_jobs(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_scrape_queue_claim | btree | scrape_job_id, id, payload, created_at | não | sim | `(status = 'queued'::scrape_queue_status)` | `CREATE INDEX idx_scrape_queue_claim ON public.scrape_queue USING btree (scrape_job_id, id) INCLUDE (payload, created_at) WHERE (status = 'queued'::scrape_queue_status)` |
| idx_scrape_queue_due | btree | status, next_run_at, priority | não | sim | `(status = 'queued'::scrape_queue_status)` | `CREATE INDEX idx_scrape_queue_due ON public.scrape_queue USING btree (status, next_run_at, priority DESC) WHERE (status = 'queued'::scrape_queue_status)` |
| idx_scrape_queue_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_scrape_queue_org ON public.scrape_queue USING btree (organization_id)` |
| idx_scrape_queue_org_status | btree | organization_id, status, next_run_at | não | sim |  | `CREATE INDEX idx_scrape_queue_org_status ON public.scrape_queue USING btree (organization_id, status, next_run_at)` |
| idx_scrape_queue_scrape_job_id | btree | scrape_job_id | não | sim |  | `CREATE INDEX idx_scrape_queue_scrape_job_id ON public.scrape_queue USING btree (scrape_job_id)` |
| idx_scrape_queue_sla_due | btree | status, next_run_at, created_at, sla_seconds | não | sim |  | `CREATE INDEX idx_scrape_queue_sla_due ON public.scrape_queue USING btree (status, next_run_at, created_at, sla_seconds)` |
| idx_sq_queue_sla | btree | sla_seconds | não | sim | `(sla_seconds IS NOT NULL)` | `CREATE INDEX idx_sq_queue_sla ON public.scrape_queue USING btree (sla_seconds) WHERE (sla_seconds IS NOT NULL)` |
| scrape_queue_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX scrape_queue_pkey ON public.scrape_queue USING btree (id)` |
| uq_scrape_queue_idempotent | btree | organization_id, payload_hash | sim | sim | `(status = ANY (ARRAY['queued'::scrape_queue_status, 'processing'::scrape_queue_status]))` | `CREATE UNIQUE INDEX uq_scrape_queue_idempotent ON public.scrape_queue USING btree (organization_id, payload_hash) WHERE (status = ANY (ARRAY['queued'::scrape_queue_status, 'processing'::scrape_queue_status]))` |


## Policies (RLS)

### `Org members view scrape queue`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_scrape_queue_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
