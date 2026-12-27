# public.circuit_breakers

> Estado do disjuntor de cada servico externo: aberto, fechado ou em teste, com contagem de falhas e quando reabre.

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
| 1 | `service_name` | `text` | não |  |  |  |
| 2 | `state` | `text` | não | `'closed'::text` |  |  |
| 3 | `failure_count` | `integer` | sim | `0` |  |  |
| 4 | `last_failure_at` | `timestamp with time zone` | sim |  |  |  |
| 5 | `opened_at` | `timestamp with time zone` | sim |  |  |  |
| 6 | `threshold` | `integer` | sim | `5` |  |  |
| 7 | `reset_timeout_ms` | `integer` | sim | `60000` |  |  |
| 8 | `half_open_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| circuit_breakers_pkey | PRIMARY KEY | `PRIMARY KEY (service_name)` |  |  | sim |
| circuit_breakers_state_check | CHECK | `CHECK (state = ANY (ARRAY['closed'::text, 'open'::text, 'half-open'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| circuit_breakers_pkey | btree | service_name | sim | sim |  | `CREATE UNIQUE INDEX circuit_breakers_pkey ON public.circuit_breakers USING btree (service_name)` |


## Policies (RLS)

### `Circuit breakers are viewable by authenticated users`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.role() = 'authenticated'::text)` |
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
