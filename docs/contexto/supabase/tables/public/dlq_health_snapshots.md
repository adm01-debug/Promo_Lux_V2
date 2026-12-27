# public.dlq_health_snapshots

> Foto periodica de cada fila de erros: total, pendentes, reprocessados e idade do item mais antigo.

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
| 3 | `captured_at` | `timestamp with time zone` | não | `now()` |  |  |
| 4 | `total_items` | `bigint` | não | `0` |  |  |
| 5 | `pending_items` | `bigint` | não | `0` |  |  |
| 6 | `replayed_items` | `bigint` | não | `0` |  |  |
| 7 | `oldest_pending_age_secs` | `numeric` | não | `0` |  |  |
| 8 | `queue_kind` | `text` | não | `'scrape'::text` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| dlq_health_snapshots_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| dlq_health_snapshots_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| dlq_health_snapshots_queue_kind_check | CHECK | `CHECK (queue_kind = ANY (ARRAY['scrape'::text, 'web'::text, 'instagram'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| dlq_health_snapshots_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX dlq_health_snapshots_pkey ON public.dlq_health_snapshots USING btree (id)` |
| idx_dlq_snapshots_org_kind_time | btree | organization_id, queue_kind, captured_at | não | sim |  | `CREATE INDEX idx_dlq_snapshots_org_kind_time ON public.dlq_health_snapshots USING btree (organization_id, queue_kind, captured_at DESC)` |
| idx_dlq_snapshots_org_time | btree | organization_id, captured_at | não | sim |  | `CREATE INDEX idx_dlq_snapshots_org_time ON public.dlq_health_snapshots USING btree (organization_id, captured_at DESC)` |


## Policies (RLS)

### `Org members can read DLQ snapshots`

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
