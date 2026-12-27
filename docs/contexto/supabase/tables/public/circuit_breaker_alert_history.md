# public.circuit_breaker_alert_history

> Alertas de disjuntor ja disparados, com servico, estado e motivo.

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
| 2 | `triggered_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `service_name` | `text` | não |  |  |  |
| 4 | `state` | `text` | não |  |  |  |
| 5 | `failure_count` | `integer` | não |  |  |  |
| 6 | `reason` | `text` | não |  |  |  |
| 7 | `admins_notified` | `integer` | não | `0` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| circuit_breaker_alert_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| circuit_breaker_alert_history_state_check | CHECK | `CHECK (state IS NULL OR (state = ANY (ARRAY['closed'::text, 'open'::text, 'half-open'::text])))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| circuit_breaker_alert_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX circuit_breaker_alert_history_pkey ON public.circuit_breaker_alert_history USING btree (id)` |
| idx_cb_alert_history_service | btree | service_name, triggered_at | não | sim |  | `CREATE INDEX idx_cb_alert_history_service ON public.circuit_breaker_alert_history USING btree (service_name, triggered_at DESC)` |
| idx_cb_alert_history_triggered | btree | triggered_at | não | sim |  | `CREATE INDEX idx_cb_alert_history_triggered ON public.circuit_breaker_alert_history USING btree (triggered_at DESC)` |


## Policies (RLS)

### `Admins leem histórico`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Service role gerencia histórico`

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
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
