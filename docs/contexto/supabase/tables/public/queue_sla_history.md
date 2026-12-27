# public.queue_sla_history

> Historico de mudanca do prazo de cada fila, com quem mudou e de onde veio a mudanca.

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
| 3 | `old_sla_seconds` | `integer` | sim |  |  |  |
| 4 | `new_sla_seconds` | `integer` | não |  |  |  |
| 5 | `source` | `text` | não |  |  |  |
| 6 | `changed_by` | `uuid` | sim |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| queue_sla_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_queue_sla_history_kind_created | btree | queue_kind, created_at | não | sim |  | `CREATE INDEX idx_queue_sla_history_kind_created ON public.queue_sla_history USING btree (queue_kind, created_at DESC)` |
| queue_sla_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX queue_sla_history_pkey ON public.queue_sla_history USING btree (id)` |


## Policies (RLS)

### `queue_sla_history_admin_select`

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
