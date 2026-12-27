# public.apollo_rate_state

> Controle de ritmo das chamadas ao Apollo por minuto e por dia, incluindo bloqueio temporario apos erro.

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
| 1 | `bucket` | `text` | não | `'global'::text` |  |  |
| 2 | `window_start` | `timestamp with time zone` | não | `date_trunc('minute'::text, now())` |  |  |
| 3 | `request_count` | `integer` | não | `0` |  |  |
| 4 | `limit_per_minute` | `integer` | não | `20` |  |  |
| 5 | `day_start` | `date` | não | `((now() AT TIME ZONE 'UTC'::text))::date` |  |  |
| 6 | `day_count` | `integer` | não | `0` |  |  |
| 7 | `limit_per_day` | `integer` | não | `400` |  |  |
| 8 | `disabled_until` | `timestamp with time zone` | sim |  |  |  |
| 9 | `last_error` | `text` | sim |  |  |  |
| 10 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| apollo_rate_state_pkey | PRIMARY KEY | `PRIMARY KEY (bucket)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| apollo_rate_state_pkey | btree | bucket | sim | sim |  | `CREATE UNIQUE INDEX apollo_rate_state_pkey ON public.apollo_rate_state USING btree (bucket)` |


## Policies (RLS)

### `apollo_rate_service_all`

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
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
