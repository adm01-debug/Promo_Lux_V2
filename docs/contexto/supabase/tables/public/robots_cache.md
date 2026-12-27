# public.robots_cache

> Cache do robots.txt por host, com validade, para respeitar o que cada site permite raspar.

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
| 1 | `host` | `text` | não |  |  |  |
| 2 | `robots_txt` | `text` | não |  |  |  |
| 3 | `http_status` | `integer` | sim |  |  |  |
| 4 | `fetched_at` | `timestamp with time zone` | não | `now()` |  |  |
| 5 | `expires_at` | `timestamp with time zone` | não | `(now() + '24:00:00'::interval)` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| robots_cache_pkey | PRIMARY KEY | `PRIMARY KEY (host)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_robots_cache_expires | btree | expires_at | não | sim |  | `CREATE INDEX idx_robots_cache_expires ON public.robots_cache USING btree (expires_at)` |
| robots_cache_pkey | btree | host | sim | sim |  | `CREATE UNIQUE INDEX robots_cache_pkey ON public.robots_cache USING btree (host)` |


## Policies (RLS)

### `robots_cache_admin_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_role(auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `robots_cache_svc`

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
