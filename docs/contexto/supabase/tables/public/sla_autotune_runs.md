# public.sla_autotune_runs

> Cada ajuste automatico de prazo de fila: valor antigo, novo, se foi aplicado e o motivo.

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
| 4 | `new_sla_seconds` | `integer` | sim |  |  |  |
| 5 | `applied` | `boolean` | não | `false` |  |  |
| 6 | `reason` | `text` | sim |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| sla_autotune_runs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_sla_autotune_runs_kind_created | btree | queue_kind, created_at | não | sim |  | `CREATE INDEX idx_sla_autotune_runs_kind_created ON public.sla_autotune_runs USING btree (queue_kind, created_at DESC)` |
| sla_autotune_runs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX sla_autotune_runs_pkey ON public.sla_autotune_runs USING btree (id)` |


## Policies (RLS)

### `sla_autotune_runs_admin_select`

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
