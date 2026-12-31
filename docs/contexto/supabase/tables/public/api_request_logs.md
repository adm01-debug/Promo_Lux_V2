# public.api_request_logs

> Registro de cada chamada a API publica (rota, status, duracao, IP e mensagem de erro interna) para auditoria e cobranca.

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
| 2 | `api_key_id` | `uuid` | sim |  |  |  |
| 3 | `api_key_prefix` | `text` | sim |  |  |  |
| 4 | `organization_id` | `uuid` | sim |  |  | Excecao legítima da regra "nenhum registro sem empresa dona" (E022/A-024): requisicao publica sem organizacao identificada. |
| 5 | `user_id` | `uuid` | sim |  |  |  |
| 6 | `method` | `text` | não |  |  |  |
| 7 | `path` | `text` | não |  |  |  |
| 8 | `resource` | `text` | sim |  |  |  |
| 9 | `status_code` | `integer` | não |  |  |  |
| 10 | `duration_ms` | `integer` | não |  |  |  |
| 11 | `ip_address` | `text` | sim |  |  |  |
| 12 | `user_agent` | `text` | sim |  |  |  |
| 13 | `error_message` | `text` | sim |  |  |  |
| 14 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 15 | `trace_id` | `uuid` | sim |  |  |  |
| 16 | `interna` | `boolean` | não | `false` |  | Chamada feita por chave interna (copiado de api_keys.interna na gravacao). |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| api_request_logs_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| api_request_logs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| api_request_logs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX api_request_logs_pkey ON public.api_request_logs USING btree (id)` |
| idx_api_request_logs_api_key | btree | api_key_id, created_at | não | sim |  | `CREATE INDEX idx_api_request_logs_api_key ON public.api_request_logs USING btree (api_key_id, created_at DESC)` |
| idx_api_request_logs_created | btree | created_at | não | sim |  | `CREATE INDEX idx_api_request_logs_created ON public.api_request_logs USING btree (created_at DESC)` |
| idx_api_request_logs_created_brin | brin | created_at | não | sim |  | `CREATE INDEX idx_api_request_logs_created_brin ON public.api_request_logs USING brin (created_at) WITH (pages_per_range='32')` |
| idx_api_request_logs_errors | btree | organization_id, status_code, created_at | não | sim | `(status_code >= 400)` | `CREATE INDEX idx_api_request_logs_errors ON public.api_request_logs USING btree (organization_id, status_code, created_at DESC) WHERE (status_code >= 400)` |
| idx_api_request_logs_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_api_request_logs_org ON public.api_request_logs USING btree (organization_id, created_at DESC)` |
| idx_api_request_logs_trace | btree | trace_id | não | sim | `(trace_id IS NOT NULL)` | `CREATE INDEX idx_api_request_logs_trace ON public.api_request_logs USING btree (trace_id) WHERE (trace_id IS NOT NULL)` |


## Policies (RLS)

### `Admins view org api_request_logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | public |
| USING | `((organization_id IS NOT NULL) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND has_permission(organization_id, auth.uid(), 'integrations'::text, 'view'::text))` |
| WITH CHECK |  |

### `Service manage api_request_logs`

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
| marcar_log_de_chave_interna | BEFORE | INSERT | ROW | enabled | public.marcar_log_de_chave_interna |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |
