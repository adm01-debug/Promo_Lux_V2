# public.cron_http_archive

> Resposta HTTP das edge functions agendadas pelo cron, preservada por 7 dias. O pg_net mantem apenas ~6 h.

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
| 1 | `response_id` | `bigint` | não |  |  |  |
| 2 | `jobid` | `bigint` | sim |  |  |  |
| 3 | `jobname` | `text` | sim |  |  |  |
| 4 | `status_code` | `integer` | sim |  |  |  |
| 5 | `timed_out` | `boolean` | não | `false` |  |  |
| 6 | `error_msg` | `text` | sim |  |  |  |
| 7 | `response_created` | `timestamp with time zone` | não |  |  |  |
| 8 | `archived_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cron_http_archive_pkey | PRIMARY KEY | `PRIMARY KEY (response_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cron_http_archive_created_idx | btree | response_created | não | sim |  | `CREATE INDEX cron_http_archive_created_idx ON public.cron_http_archive USING btree (response_created DESC)` |
| cron_http_archive_falhas_idx | btree | response_created | não | sim | `((status_code >= 500) OR timed_out)` | `CREATE INDEX cron_http_archive_falhas_idx ON public.cron_http_archive USING btree (response_created DESC) WHERE ((status_code >= 500) OR timed_out)` |
| cron_http_archive_pkey | btree | response_id | sim | sim |  | `CREATE UNIQUE INDEX cron_http_archive_pkey ON public.cron_http_archive USING btree (response_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| arquivar_antes_de_sumir | AFTER | DELETE | STATEMENT | enabled | public.arquivar_linhas_apagadas |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | SELECT |
