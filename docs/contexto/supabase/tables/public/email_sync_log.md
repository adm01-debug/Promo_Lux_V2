# public.email_sync_log

> Histórico das tentativas de sincronização de cada conta de e-mail: resultado, mensagens varridas e gravadas, nova tentativa, necessidade de reconectar, erro e duração.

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
| 2 | `email_account_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não |  |  |  |
| 4 | `scope_type` | `text` | não |  |  |  |
| 5 | `provider` | `text` | não |  |  |  |
| 6 | `status` | `text` | não |  |  |  |
| 7 | `scanned` | `integer` | sim |  |  |  |
| 8 | `inserted` | `integer` | sim |  |  |  |
| 9 | `attempt` | `integer` | sim |  |  |  |
| 10 | `max_attempts` | `integer` | sim |  |  |  |
| 11 | `next_retry_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `reconnect_required` | `boolean` | não | `false` |  |  |
| 13 | `fatal` | `boolean` | sim |  |  |  |
| 14 | `skipped_reason` | `text` | sim |  |  |  |
| 15 | `error_message` | `text` | sim |  |  |  |
| 16 | `duration_ms` | `integer` | sim |  |  |  |
| 17 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| email_sync_log_email_account_id_fkey | FOREIGN KEY | `FOREIGN KEY (email_account_id) REFERENCES email_accounts(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| email_sync_log_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| email_sync_log_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| email_sync_log_scope_type_check | CHECK | `CHECK (scope_type = ANY (ARRAY['user'::text, 'organization'::text]))` |  |  | sim |
| email_sync_log_status_check | CHECK | `CHECK (status = ANY (ARRAY['success'::text, 'error'::text, 'skipped'::text, 'refresh_failed'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| email_sync_log_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX email_sync_log_pkey ON public.email_sync_log USING btree (id)` |
| idx_email_sync_log_account_created | btree | email_account_id, created_at | não | sim |  | `CREATE INDEX idx_email_sync_log_account_created ON public.email_sync_log USING btree (email_account_id, created_at DESC)` |
| idx_email_sync_log_created | btree | created_at | não | sim |  | `CREATE INDEX idx_email_sync_log_created ON public.email_sync_log USING btree (created_at)` |
| idx_email_sync_log_created_brin | brin | created_at | não | sim |  | `CREATE INDEX idx_email_sync_log_created_brin ON public.email_sync_log USING brin (created_at) WITH (pages_per_range='32')` |
| idx_email_sync_log_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_email_sync_log_org_created ON public.email_sync_log USING btree (organization_id, created_at DESC)` |


## Policies (RLS)

### `Service manage email_sync_log`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `View sync log by account scope`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM email_accounts ea   WHERE ((ea.id = email_sync_log.email_account_id) AND (((ea.scope_type = 'user'::text) AND (ea.user_id = auth.uid())) OR ((ea.scope_type = 'organization'::text) AND is_org_member(ea.organization_id, auth.uid()))))))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
