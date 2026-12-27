# public.sla_alert_history

> Alertas de prazo ja disparados, com taxa de violacao e percentis do momento.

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
| 2 | `queue_kind` | `text` | não |  |  |  |
| 3 | `breach_rate` | `numeric` | não |  |  |  |
| 4 | `sample_size` | `integer` | não |  |  |  |
| 5 | `window_hours` | `integer` | não |  |  |  |
| 6 | `p95_seconds` | `numeric` | sim |  |  |  |
| 7 | `sla_p95` | `numeric` | sim |  |  |  |
| 8 | `details` | `jsonb` | não | `'{}'::jsonb` |  |  |
| 9 | `triggered_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| sla_alert_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| sla_alert_history_queue_kind_check | CHECK | `CHECK (queue_kind = ANY (ARRAY['scrape'::text, 'web'::text, 'instagram'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_sla_alert_history_kind_time | btree | queue_kind, triggered_at | não | sim |  | `CREATE INDEX idx_sla_alert_history_kind_time ON public.sla_alert_history USING btree (queue_kind, triggered_at DESC)` |
| sla_alert_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX sla_alert_history_pkey ON public.sla_alert_history USING btree (id)` |


## Policies (RLS)

### `sla_alert_history_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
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
