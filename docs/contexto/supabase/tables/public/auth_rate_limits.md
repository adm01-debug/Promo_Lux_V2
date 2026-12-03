# public.auth_rate_limits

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
| 2 | `identifier` | `text` | não |  |  |  |
| 3 | `attempts` | `integer` | sim | `1` |  |  |
| 4 | `last_attempt` | `timestamp with time zone` | sim | `now()` |  |  |
| 5 | `locked_until` | `timestamp with time zone` | sim |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | sim | `now()` |  |  |
| 7 | `updated_at` | `timestamp with time zone` | sim | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| auth_rate_limits_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| auth_rate_limits_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX auth_rate_limits_pkey ON public.auth_rate_limits USING btree (id)` |
| idx_auth_rate_limits_identifier | btree | identifier | não | sim |  | `CREATE INDEX idx_auth_rate_limits_identifier ON public.auth_rate_limits USING btree (identifier)` |
| uq_auth_rate_limits_identifier | btree | identifier | sim | sim |  | `CREATE UNIQUE INDEX uq_auth_rate_limits_identifier ON public.auth_rate_limits USING btree (identifier)` |


## Policies (RLS)

### `Serviço interno apenas`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | public |
| USING | `false` |
| WITH CHECK |  |

### `System can manage auth rate limits`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| tr_update_auth_rate_limits_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| update_auth_rate_limits_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

_nenhum_
