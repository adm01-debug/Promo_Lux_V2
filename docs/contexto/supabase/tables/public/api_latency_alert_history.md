# public.api_latency_alert_history

> Alertas de lentidao da API ja disparados, com os numeros do momento e quem foi avisado.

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
| 3 | `path` | `text` | não |  |  |  |
| 4 | `p95_ms` | `numeric` | não |  |  |  |
| 5 | `p95_critical_ms` | `integer` | não |  |  |  |
| 6 | `consecutive` | `integer` | não |  |  |  |
| 7 | `admins_notified` | `integer` | não | `0` |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `error_rate` | `numeric` | sim |  |  |  |
| 10 | `error_rate_critical_pct` | `numeric` | sim |  |  |  |
| 11 | `requests` | `bigint` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| api_latency_alert_history_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| api_latency_alert_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| api_latency_alert_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX api_latency_alert_history_pkey ON public.api_latency_alert_history USING btree (id)` |
| idx_api_latency_alert_history_org_time | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_api_latency_alert_history_org_time ON public.api_latency_alert_history USING btree (organization_id, created_at DESC)` |


## Policies (RLS)

### `Membros veem histórico de alerta de latência`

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
