# public.reaper_alert_history

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 3 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `triggered_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `reason` | `text` | não |  |  |  |
| 4 | `instagram_dead` | `integer` | não | `0` |  |  |
| 5 | `scrape_dead` | `integer` | não | `0` |  |  |
| 6 | `web_dead` | `integer` | não | `0` |  |  |
| 7 | `consecutive` | `integer` | não | `1` |  |  |
| 8 | `last_run_at` | `timestamp with time zone` | sim |  |  |  |
| 9 | `details` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 10 | `webhook_failed` | `integer` | não | `0` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| reaper_alert_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| reaper_alert_history_reason_check | CHECK | `CHECK (reason = ANY (ARRAY['dead_detected'::text, 'no_recent_run'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_reaper_alert_history_triggered_at | btree | triggered_at | não | sim |  | `CREATE INDEX idx_reaper_alert_history_triggered_at ON public.reaper_alert_history USING btree (triggered_at DESC)` |
| reaper_alert_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX reaper_alert_history_pkey ON public.reaper_alert_history USING btree (id)` |


## Policies (RLS)

### `reaper_alert_history_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `reaper_alert_history_so_admin_le`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), ('admin'::text)::app_role)` |
| WITH CHECK |  |

### `service_role manages reaper history`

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
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
