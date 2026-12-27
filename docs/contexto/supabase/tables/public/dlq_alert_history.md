# public.dlq_alert_history

> Alertas de fila de erros ja disparados, com os numeros do momento.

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
| 3 | `triggered_at` | `timestamp with time zone` | não | `now()` |  |  |
| 4 | `pending_items` | `bigint` | não |  |  |  |
| 5 | `pending_critical` | `integer` | não |  |  |  |
| 6 | `consecutive` | `integer` | não |  |  |  |
| 7 | `admins_notified` | `integer` | não | `0` |  |  |
| 8 | `queue_kind` | `text` | não | `'scrape'::text` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| dlq_alert_history_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| dlq_alert_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| dlq_alert_history_queue_kind_check | CHECK | `CHECK (queue_kind = ANY (ARRAY['scrape'::text, 'web'::text, 'instagram'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| dlq_alert_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX dlq_alert_history_pkey ON public.dlq_alert_history USING btree (id)` |
| idx_dlq_alert_history_org_kind_time | btree | organization_id, queue_kind, triggered_at | não | sim |  | `CREATE INDEX idx_dlq_alert_history_org_kind_time ON public.dlq_alert_history USING btree (organization_id, queue_kind, triggered_at DESC)` |
| idx_dlq_alert_history_org_time | btree | organization_id, triggered_at | não | sim |  | `CREATE INDEX idx_dlq_alert_history_org_time ON public.dlq_alert_history USING btree (organization_id, triggered_at DESC)` |


## Policies (RLS)

### `Org members can read DLQ alert history`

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
