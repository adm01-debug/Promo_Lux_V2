# public.cnpj_enrich_queue

> Fila de enriquecimento por CNPJ: estado, tentativas, proxima tentativa e o retorno do provedor.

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
| 2 | `cnpj` | `text` | não |  |  |  |
| 3 | `requested_by` | `uuid` | sim |  |  |  |
| 4 | `status` | `text` | não | `'pending'::text` |  |  |
| 5 | `attempts` | `integer` | não | `0` |  |  |
| 6 | `max_attempts` | `integer` | não | `5` |  |  |
| 7 | `next_retry_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `last_error` | `text` | sim |  |  |  |
| 9 | `result` | `jsonb` | sim |  |  |  |
| 10 | `source` | `text` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| cnpj_enrich_queue_cnpj_check | CHECK | `CHECK (cnpj ~ '^[0-9]{14}$'::text)` |  |  | sim |
| cnpj_enrich_queue_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| cnpj_enrich_queue_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'completed'::text, 'failed'::text, 'not_found'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| cnpj_enrich_queue_cnpj_idx | btree | cnpj | não | sim |  | `CREATE INDEX cnpj_enrich_queue_cnpj_idx ON public.cnpj_enrich_queue USING btree (cnpj)` |
| cnpj_enrich_queue_due_idx | btree | status, next_retry_at | não | sim | `(status = 'pending'::text)` | `CREATE INDEX cnpj_enrich_queue_due_idx ON public.cnpj_enrich_queue USING btree (status, next_retry_at) WHERE (status = 'pending'::text)` |
| cnpj_enrich_queue_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX cnpj_enrich_queue_pkey ON public.cnpj_enrich_queue USING btree (id)` |
| idx_cnpj_queue_processing | btree | updated_at | não | sim | `(status = 'processing'::text)` | `CREATE INDEX idx_cnpj_queue_processing ON public.cnpj_enrich_queue USING btree (updated_at) WHERE (status = 'processing'::text)` |


## Policies (RLS)

### `cnpj_queue_insert_own`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(requested_by = auth.uid())` |

### `cnpj_queue_read_own`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(requested_by = auth.uid())` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_cnpj_enrich_queue_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
