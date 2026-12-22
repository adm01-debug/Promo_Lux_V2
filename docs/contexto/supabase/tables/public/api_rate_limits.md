# public.api_rate_limits

> Contagem de chamadas por chave de API dentro da janela de tempo, para aplicar o teto.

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
| 2 | `api_key_id` | `uuid` | não |  |  |  |
| 3 | `window_start` | `timestamp with time zone` | não | `date_trunc('hour'::text, now())` |  |  |
| 4 | `count` | `integer` | não | `0` |  |  |
| 5 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| api_rate_limits_api_key_id_fkey | FOREIGN KEY | `FOREIGN KEY (api_key_id) REFERENCES api_keys(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| api_rate_limits_api_key_id_window_start_key | UNIQUE | `UNIQUE (api_key_id, window_start)` |  |  | sim |
| api_rate_limits_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| api_rate_limits_api_key_id_window_start_key | btree | api_key_id, window_start | sim | sim |  | `CREATE UNIQUE INDEX api_rate_limits_api_key_id_window_start_key ON public.api_rate_limits USING btree (api_key_id, window_start)` |
| api_rate_limits_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX api_rate_limits_pkey ON public.api_rate_limits USING btree (id)` |
| idx_api_rate_limits_window | btree | api_key_id, window_start | não | sim |  | `CREATE INDEX idx_api_rate_limits_window ON public.api_rate_limits USING btree (api_key_id, window_start DESC)` |


## Policies (RLS)

### `service_role_full_api_rate_limits`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `users_view_own_api_rate_limits`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM api_keys k   WHERE ((k.id = api_rate_limits.api_key_id) AND (k.user_id = auth.uid()))))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_api_rate_limits_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
