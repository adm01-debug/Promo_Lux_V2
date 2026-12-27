# public.enrichment_provider_runs

> D7: uma linha por tentativa de provider (hit/miss/error) com custo, latencia e ordem no waterfall.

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
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `contact_id` | `uuid` | sim |  |  |  |
| 4 | `attempt_id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 5 | `provider` | `text` | não |  |  |  |
| 6 | `capability` | `text` | não |  |  |  |
| 7 | `attempt_order` | `integer` | não | `1` |  |  |
| 8 | `status` | `text` | não |  |  |  |
| 9 | `fields_found` | `text[]` | não | `'{}'::text[]` |  |  |
| 10 | `cost_estimated` | `numeric(12,6)` | não | `0` |  |  |
| 11 | `cost_actual` | `numeric(12,6)` | sim |  |  |  |
| 12 | `latency_ms` | `integer` | sim |  |  |  |
| 13 | `http_status` | `integer` | sim |  |  |  |
| 14 | `error_message` | `text` | sim |  |  |  |
| 15 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| enrichment_provider_runs_attempt_order_check | CHECK | `CHECK (attempt_order > 0)` |  |  | sim |
| enrichment_provider_runs_capability_check | CHECK | `CHECK (capability = ANY (ARRAY['email'::text, 'phone'::text]))` |  |  | sim |
| enrichment_provider_runs_cost_actual_check | CHECK | `CHECK (cost_actual IS NULL OR cost_actual >= 0::numeric)` |  |  | sim |
| enrichment_provider_runs_cost_estimated_check | CHECK | `CHECK (cost_estimated >= 0::numeric)` |  |  | sim |
| enrichment_provider_runs_latency_ms_check | CHECK | `CHECK (latency_ms IS NULL OR latency_ms >= 0)` |  |  | sim |
| enrichment_provider_runs_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| enrichment_provider_runs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| enrichment_provider_runs_status_check | CHECK | `CHECK (status = ANY (ARRAY['hit'::text, 'miss'::text, 'error'::text, 'skipped'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| enrichment_provider_runs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX enrichment_provider_runs_pkey ON public.enrichment_provider_runs USING btree (id)` |
| idx_enrichment_provider_runs_attempt | btree | attempt_id, attempt_order | não | sim |  | `CREATE INDEX idx_enrichment_provider_runs_attempt ON public.enrichment_provider_runs USING btree (attempt_id, attempt_order)` |
| idx_enrichment_provider_runs_contact | btree | contact_id, created_at | não | sim | `(contact_id IS NOT NULL)` | `CREATE INDEX idx_enrichment_provider_runs_contact ON public.enrichment_provider_runs USING btree (contact_id, created_at DESC) WHERE (contact_id IS NOT NULL)` |
| idx_enrichment_provider_runs_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_enrichment_provider_runs_org_created ON public.enrichment_provider_runs USING btree (organization_id, created_at DESC)` |


## Policies (RLS)

### `Members view enrichment_provider_runs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `Service manage enrichment_provider_runs`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
