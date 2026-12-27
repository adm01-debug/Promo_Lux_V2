# public.web_scrape_queue

> Fila de leitura de paginas da web: URL, formatos pedidos, esquema de extracao e limites por tarefa.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | não |  |  |  |
| 4 | `url` | `text` | não |  |  |  |
| 5 | `formats` | `text[]` | não | `ARRAY['markdown'::text]` |  |  |
| 6 | `extract_schema` | `jsonb` | sim |  |  |  |
| 7 | `extract_schema_hash` | `text` | sim |  |  |  |
| 8 | `wait_for_ms` | `integer` | não | `0` |  |  |
| 9 | `max_bytes` | `integer` | não | `2097152` |  |  |
| 10 | `config_hash` | `text` | não |  |  |  |
| 11 | `trace_id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 12 | `status` | `web_scrape_status` | não | `'queued'::web_scrape_status` |  |  |
| 13 | `attempts` | `integer` | não | `0` |  |  |
| 14 | `max_attempts` | `integer` | não | `5` |  |  |
| 15 | `priority` | `integer` | não | `0` |  |  |
| 16 | `next_run_at` | `timestamp with time zone` | não | `now()` |  |  |
| 17 | `locked_at` | `timestamp with time zone` | sim |  |  |  |
| 18 | `locked_by` | `text` | sim |  |  |  |
| 19 | `last_error` | `text` | sim |  |  |  |
| 20 | `result_id` | `uuid` | sim |  |  |  |
| 21 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 22 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 23 | `sla_seconds` | `integer` | sim | `default_sla_seconds('web'::text)` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| web_scrape_queue_max_bytes_range | CHECK | `CHECK (max_bytes >= 1024 AND max_bytes <= 10485760)` |  |  | sim |
| web_scrape_queue_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| web_scrape_queue_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| web_scrape_queue_url_http | CHECK | `CHECK (url ~* '^https?://'::text)` |  |  | sim |
| web_scrape_queue_wait_range | CHECK | `CHECK (wait_for_ms >= 0 AND wait_for_ms <= 15000)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.web_scrape_results | web_scrape_results_queue_task_id_fkey | queue_task_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_web_scrape_queue_due | btree | status, next_run_at | não | sim | `(status = 'queued'::web_scrape_status)` | `CREATE INDEX idx_web_scrape_queue_due ON public.web_scrape_queue USING btree (status, next_run_at) WHERE (status = 'queued'::web_scrape_status)` |
| idx_web_scrape_queue_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_web_scrape_queue_org ON public.web_scrape_queue USING btree (organization_id, created_at DESC)` |
| idx_web_scrape_queue_sla_due | btree | status, next_run_at, created_at, sla_seconds | não | sim |  | `CREATE INDEX idx_web_scrape_queue_sla_due ON public.web_scrape_queue USING btree (status, next_run_at, created_at, sla_seconds)` |
| idx_web_scrape_queue_trace | btree | trace_id | não | sim |  | `CREATE INDEX idx_web_scrape_queue_trace ON public.web_scrape_queue USING btree (trace_id)` |
| idx_ws_queue_sla | btree | sla_seconds | não | sim | `(sla_seconds IS NOT NULL)` | `CREATE INDEX idx_ws_queue_sla ON public.web_scrape_queue USING btree (sla_seconds) WHERE (sla_seconds IS NOT NULL)` |
| uq_web_scrape_queue_idempotent | btree | organization_id, config_hash | sim | sim | `(status = ANY (ARRAY['queued'::web_scrape_status, 'processing'::web_scrape_status]))` | `CREATE UNIQUE INDEX uq_web_scrape_queue_idempotent ON public.web_scrape_queue USING btree (organization_id, config_hash) WHERE (status = ANY (ARRAY['queued'::web_scrape_status, 'processing'::web_scrape_status]))` |
| web_scrape_queue_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX web_scrape_queue_pkey ON public.web_scrape_queue USING btree (id)` |


## Policies (RLS)

### `web_scrape_queue_org_select`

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
| trg_web_scrape_queue_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
