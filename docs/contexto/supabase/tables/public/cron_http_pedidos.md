# public.cron_http_pedidos

> E132: numero do pedido HTTP de cada rotina agendada (7 dias), para ligar a resposta a quem pediu.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `request_id` | `bigint` | não |  |  |  |
| 2 | `jobid` | `bigint` | sim |  |  |  |
| 3 | `jobname` | `text` | não |  |  |  |
| 4 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cron_http_pedidos_pkey | PRIMARY KEY | `PRIMARY KEY (request_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cron_http_pedidos_pkey | btree | request_id | sim | sim |  | `CREATE UNIQUE INDEX cron_http_pedidos_pkey ON public.cron_http_pedidos USING btree (request_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| arquivar_antes_de_sumir | AFTER | DELETE | STATEMENT | enabled | public.arquivar_linhas_apagadas |


## Grants

| role | privilégios |
|---|---|
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT |
