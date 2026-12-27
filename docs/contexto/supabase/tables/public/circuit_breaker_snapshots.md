# public.circuit_breaker_snapshots

> Histórico do estado dos disjuntores por serviço externo: fechado, aberto ou meio aberto, quantidade de falhas e limite. Gravado por rotina do servidor e lido no monitoramento pelo administrador da plataforma.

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
| 2 | `captured_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `service_name` | `text` | não |  |  |  |
| 4 | `state` | `text` | não |  |  |  |
| 5 | `failure_count` | `integer` | não | `0` |  |  |
| 6 | `threshold` | `integer` | não |  |  |  |
| 7 | `opened_at` | `timestamp with time zone` | sim |  |  |  |
| 8 | `last_failure_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| circuit_breaker_snapshots_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| circuit_breaker_snapshots_state_check | CHECK | `CHECK (state = ANY (ARRAY['closed'::text, 'open'::text, 'half-open'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| circuit_breaker_snapshots_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX circuit_breaker_snapshots_pkey ON public.circuit_breaker_snapshots USING btree (id)` |


## Policies (RLS)

### `Service role gerencia snapshots`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `circuit_breaker_snapshots_admin_select`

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
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
