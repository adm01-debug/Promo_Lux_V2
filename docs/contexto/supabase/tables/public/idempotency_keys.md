# public.idempotency_keys

> Resposta guardada por (user_id, key) para reenvio de gravacao. Usada por public-api (etapa 165) e gmaps-proxy. Sem rotina de expurgo ativa: a funcao cleanup_old_idempotency_keys nao esta ligada a trigger nem a cron.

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
| 2 | `user_id` | `uuid` | não |  |  |  |
| 3 | `key` | `text` | não |  |  |  |
| 4 | `response_body` | `jsonb` | não |  |  |  |
| 5 | `status_code` | `integer` | não |  |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| idempotency_keys_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| idempotency_keys_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| idempotency_keys_user_id_key_key | UNIQUE | `UNIQUE (user_id, key)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idempotency_keys_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX idempotency_keys_pkey ON public.idempotency_keys USING btree (id)` |
| idempotency_keys_user_id_key_key | btree | user_id, key | sim | sim |  | `CREATE UNIQUE INDEX idempotency_keys_user_id_key_key ON public.idempotency_keys USING btree (user_id, key)` |
| idx_idempotency_keys_created_at | btree | created_at | não | sim |  | `CREATE INDEX idx_idempotency_keys_created_at ON public.idempotency_keys USING btree (created_at)` |


## Policies (RLS)

### `Users can insert their own idempotency keys`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | public |
| USING |  |
| WITH CHECK | `(auth.uid() = user_id)` |

### `Users can view their own idempotency keys`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `(auth.uid() = user_id)` |
| WITH CHECK |  |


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
| service_role | DELETE, INSERT, SELECT, UPDATE |
