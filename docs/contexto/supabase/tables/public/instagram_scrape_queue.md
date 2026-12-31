# public.instagram_scrape_queue

> Fila de raspagem do Instagram (perfil ou publicacao), com reserva do worker e politica de nova tentativa.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `target_type` | `text` | não |  |  |  |
| 4 | `target_value` | `text` | não |  |  |  |
| 5 | `params` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 6 | `config_hash` | `text` | não |  |  |  |
| 7 | `status` | `text` | não | `'queued'::text` |  |  |
| 8 | `attempt` | `integer` | não | `0` |  |  |
| 9 | `max_attempts` | `integer` | não | `4` |  |  |
| 10 | `next_run_at` | `timestamp with time zone` | não | `now()` |  |  |
| 11 | `locked_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `locked_by` | `text` | sim |  |  |  |
| 13 | `last_error` | `text` | sim |  |  |  |
| 14 | `trace_id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 15 | `correlation_id` | `uuid` | sim |  |  |  |
| 16 | `created_by` | `uuid` | sim |  |  |  |
| 17 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 18 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 19 | `priority` | `integer` | não | `0` |  |  |
| 20 | `sla_seconds` | `integer` | sim | `default_sla_seconds('instagram'::text)` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| instagram_scrape_queue_created_by_fkey | FOREIGN KEY | `FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| instagram_scrape_queue_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| instagram_scrape_queue_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| instagram_scrape_queue_status_check | CHECK | `CHECK (status = ANY (ARRAY['queued'::text, 'running'::text, 'succeeded'::text, 'failed'::text, 'dead'::text]))` |  |  | sim |
| instagram_scrape_queue_target_type_check | CHECK | `CHECK (target_type = ANY (ARRAY['profile'::text, 'posts'::text, 'hashtag'::text, 'comments'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.instagram_scrape_results | instagram_scrape_results_queue_id_fkey | queue_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_ig_queue_config_hash_active | btree | organization_id, config_hash | sim | sim | `(status = ANY (ARRAY['queued'::text, 'running'::text]))` | `CREATE UNIQUE INDEX idx_ig_queue_config_hash_active ON public.instagram_scrape_queue USING btree (organization_id, config_hash) WHERE (status = ANY (ARRAY['queued'::text, 'running'::text]))` |
| idx_ig_queue_due | btree | status, next_run_at, priority | não | sim | `(status = ANY (ARRAY['queued'::text, 'running'::text]))` | `CREATE INDEX idx_ig_queue_due ON public.instagram_scrape_queue USING btree (status, next_run_at, priority DESC) WHERE (status = ANY (ARRAY['queued'::text, 'running'::text]))` |
| idx_ig_queue_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_ig_queue_org ON public.instagram_scrape_queue USING btree (organization_id, created_at DESC)` |
| idx_ig_queue_sla | btree | sla_seconds | não | sim | `(sla_seconds IS NOT NULL)` | `CREATE INDEX idx_ig_queue_sla ON public.instagram_scrape_queue USING btree (sla_seconds) WHERE (sla_seconds IS NOT NULL)` |
| idx_ig_queue_sla_due | btree | status, next_run_at, created_at, sla_seconds | não | sim |  | `CREATE INDEX idx_ig_queue_sla_due ON public.instagram_scrape_queue USING btree (status, next_run_at, created_at, sla_seconds)` |
| idx_instagram_scrape_queue_created_by | btree | created_by | não | sim |  | `CREATE INDEX idx_instagram_scrape_queue_created_by ON public.instagram_scrape_queue USING btree (created_by)` |
| instagram_scrape_queue_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX instagram_scrape_queue_pkey ON public.instagram_scrape_queue USING btree (id)` |


## Policies (RLS)

### `Matriz permite apagar instagram_scrape_queue`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'scrape_jobs'::text, 'delete'::text)` |
| WITH CHECK |  |

### `Matriz permite atualizar instagram_scrape_queue`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'scrape_jobs'::text, 'update'::text)` |
| WITH CHECK | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'scrape_jobs'::text, 'update'::text)` |

### `Matriz permite inserir instagram_scrape_queue`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_permission(organization_id, ( SELECT auth.uid() AS uid), 'scrape_jobs'::text, 'create'::text)` |

### `org members read ig queue`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(organization_id IN ( SELECT organization_members.organization_id    FROM organization_members   WHERE (organization_members.user_id = auth.uid())))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_ig_queue_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
