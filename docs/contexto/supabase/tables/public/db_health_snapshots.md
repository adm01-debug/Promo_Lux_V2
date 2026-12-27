# public.db_health_snapshots

> Foto periodica da saude do banco: conexoes, tamanho, commits, rollbacks, deadlocks e taxa de cache.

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
| 3 | `active_connections` | `integer` | não |  |  |  |
| 4 | `max_connections` | `integer` | não |  |  |  |
| 5 | `connection_pct` | `numeric(5,2)` | não |  |  |  |
| 6 | `db_size_bytes` | `bigint` | não |  |  |  |
| 7 | `postmaster_start` | `timestamp with time zone` | não |  |  |  |
| 8 | `restart_detected` | `boolean` | não | `false` |  |  |
| 9 | `commits` | `bigint` | não | `0` |  |  |
| 10 | `rollbacks` | `bigint` | não | `0` |  |  |
| 11 | `deadlocks` | `bigint` | não | `0` |  |  |
| 12 | `cache_hit_ratio` | `numeric(5,2)` | não | `0` |  |  |
| 13 | `longest_query_secs` | `numeric` | não | `0` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| db_health_snapshots_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| db_health_snapshots_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX db_health_snapshots_pkey ON public.db_health_snapshots USING btree (id)` |
| idx_db_health_captured_brin | brin | captured_at | não | sim |  | `CREATE INDEX idx_db_health_captured_brin ON public.db_health_snapshots USING brin (captured_at) WITH (pages_per_range='32')` |
| idx_db_health_snapshots_captured_at | btree | captured_at | não | sim |  | `CREATE INDEX idx_db_health_snapshots_captured_at ON public.db_health_snapshots USING btree (captured_at DESC)` |


## Policies (RLS)

### `Admins can view db health snapshots`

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
