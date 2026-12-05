# public.scrape_worker_state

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

### `worker state readable by authenticated`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| anon | SELECT |
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
