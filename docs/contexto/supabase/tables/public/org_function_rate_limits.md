# public.org_function_rate_limits

> Etapa 232: contador de requisicoes por (funcao, escopo, hora) das edge functions pagas. Escrito e lido so pela service_role.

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
| 2 | `function_name` | `text` | não |  |  |  |
| 3 | `scope_kind` | `text` | não |  |  |  |
| 4 | `scope_id` | `uuid` | não |  |  |  |
| 5 | `window_start` | `timestamp with time zone` | não | `date_trunc('hour'::text, now())` |  |  |
| 6 | `count` | `integer` | não | `0` |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| org_function_rate_limits_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| org_function_rate_limits_scope_kind_check | CHECK | `CHECK (scope_kind = ANY (ARRAY['organization'::text, 'user'::text]))` |  |  | sim |
| org_function_rate_limits_window_key | UNIQUE | `UNIQUE (function_name, scope_kind, scope_id, window_start)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| org_function_rate_limits_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX org_function_rate_limits_pkey ON public.org_function_rate_limits USING btree (id)` |
| org_function_rate_limits_window_key | btree | function_name, scope_kind, scope_id, window_start | sim | sim |  | `CREATE UNIQUE INDEX org_function_rate_limits_window_key ON public.org_function_rate_limits USING btree (function_name, scope_kind, scope_id, window_start)` |


## Policies (RLS)

### `service_role_full_org_function_rate_limits`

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
| arquivar_antes_de_sumir | AFTER | DELETE | STATEMENT | enabled | public.arquivar_linhas_apagadas |
| trg_org_function_rate_limits_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
