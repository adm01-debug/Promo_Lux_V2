# public.pg_net_health_snapshots

> Foto periodica das chamadas HTTP feitas de dentro do banco (pg_net): volume, erros, latencia e fila.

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
| 2 | `captured_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `window_hours` | `integer` | não | `24` |  |  |
| 4 | `total_requests` | `bigint` | não | `0` |  |  |
| 5 | `error_count` | `bigint` | não | `0` |  |  |
| 6 | `error_rate_pct` | `numeric(5,2)` | não | `0` |  |  |
| 7 | `p95_latency_ms` | `numeric(10,2)` | sim |  |  |  |
| 8 | `backlog_pending` | `bigint` | não | `0` |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| pg_net_health_snapshots_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_pg_net_health_snapshots_captured_at | btree | captured_at | não | sim |  | `CREATE INDEX idx_pg_net_health_snapshots_captured_at ON public.pg_net_health_snapshots USING btree (captured_at DESC)` |
| idx_pgnet_health_captured_brin | brin | captured_at | não | sim |  | `CREATE INDEX idx_pgnet_health_captured_brin ON public.pg_net_health_snapshots USING brin (captured_at) WITH (pages_per_range='32')` |
| pg_net_health_snapshots_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX pg_net_health_snapshots_pkey ON public.pg_net_health_snapshots USING btree (id)` |


## Policies (RLS)

### `admins read pg_net snapshots`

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
