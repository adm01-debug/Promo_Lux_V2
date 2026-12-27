# public.account_deletion_requests

> Etapa 152: pedido de eliminacao de conta aberto pelo proprio titular. Nao apaga dado nenhum; abre o prazo de 30 dias e espelha pedidos DSAR de erasure.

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
| 3 | `subject_email` | `text` | não |  |  |  |
| 4 | `status` | `text` | não | `'pending'::text` |  |  |
| 5 | `reason` | `text` | sim |  |  |  |
| 6 | `requested_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `due_at` | `timestamp with time zone` | não |  |  |  |
| 8 | `cancelled_at` | `timestamp with time zone` | sim |  |  |  |
| 9 | `completed_at` | `timestamp with time zone` | sim |  |  |  |
| 10 | `dsar_request_ids` | `uuid[]` | não | `ARRAY[]::uuid[]` |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| account_deletion_requests_email_chk | CHECK | `CHECK (POSITION(('@'::text) IN (subject_email)) > 1)` |  |  | sim |
| account_deletion_requests_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| account_deletion_requests_status_chk | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'cancelled'::text, 'completed'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| account_deletion_requests_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX account_deletion_requests_pkey ON public.account_deletion_requests USING btree (id)` |
| idx_account_deletion_requests_due | btree | status, due_at | não | sim |  | `CREATE INDEX idx_account_deletion_requests_due ON public.account_deletion_requests USING btree (status, due_at)` |
| idx_account_deletion_requests_pendente | btree | user_id | sim | sim | `(status = 'pending'::text)` | `CREATE UNIQUE INDEX idx_account_deletion_requests_pendente ON public.account_deletion_requests USING btree (user_id) WHERE (status = 'pending'::text)` |


## Policies (RLS)

### `adr_select_own`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((user_id = auth.uid()) OR has_role(auth.uid(), 'admin'::app_role))` |
| WITH CHECK |  |

### `adr_service_role`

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
| trg_account_deletion_requests_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| trg_audit_account_deletion_requests | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
