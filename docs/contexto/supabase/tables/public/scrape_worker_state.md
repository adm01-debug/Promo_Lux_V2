# public.scrape_worker_state

> Estado de cada worker de fila: quando pode rodar de novo, tamanho do ultimo lote e quantos lotes vieram vazios.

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
| 1 | `worker_name` | `text` | não |  |  |  |
| 2 | `next_run_at` | `timestamp with time zone` | não | `now()` |  |  |
| 3 | `consecutive_empty_batches` | `integer` | não | `0` |  |  |
| 4 | `last_batch_size` | `integer` | não | `0` |  |  |
| 5 | `last_run_at` | `timestamp with time zone` | sim |  |  |  |
| 6 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| scrape_worker_state_pkey | PRIMARY KEY | `PRIMARY KEY (worker_name)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| scrape_worker_state_pkey | btree | worker_name | sim | sim |  | `CREATE UNIQUE INDEX scrape_worker_state_pkey ON public.scrape_worker_state USING btree (worker_name)` |


## Policies (RLS)

### `scrape_worker_state_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `scrape_worker_state_svc`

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
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
