# public.health_checks

> Historico de health check do sistema. Escrita: edge function health (service_role). Leitura: apenas usuario autenticado — o papel anon perdeu SELECT na etapa 285 (issue #402); a pagina publica /status usa get_public_status()/get_public_uptime().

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
| 2 | `service_name` | `text` | não |  |  |  |
| 3 | `status` | `text` | não |  |  |  |
| 4 | `latency_ms` | `integer` | sim |  |  |  |
| 5 | `last_check` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `metadata` | `jsonb` | sim | `'{}'::jsonb` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| health_checks_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| health_checks_status_check | CHECK | `CHECK (status = ANY (ARRAY['healthy'::text, 'degraded'::text, 'unhealthy'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| health_checks_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX health_checks_pkey ON public.health_checks USING btree (id)` |


## Policies (RLS)

### `health_checks_select_authenticated`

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
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
