# public.lusha_credit_usage_log

> Consumo de creditos do Oraculo por chamada: operacao, creditos cobrados e registros devolvidos.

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
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | sim |  |  |  |
| 4 | `operation` | `text` | não |  |  |  |
| 5 | `endpoint` | `text` | não |  |  |  |
| 6 | `company_name` | `text` | sim |  |  |  |
| 7 | `domain` | `text` | sim |  |  |  |
| 8 | `session_id` | `uuid` | sim |  |  |  |
| 9 | `bitrix_card_id` | `text` | sim |  |  |  |
| 10 | `credits_charged` | `integer` | não | `0` |  |  |
| 11 | `records_returned` | `integer` | não | `0` |  |  |
| 12 | `success` | `boolean` | não | `true` |  |  |
| 13 | `error_code` | `text` | sim |  |  |  |
| 14 | `request_id` | `text` | sim |  |  |  |
| 15 | `api_version` | `text` | sim | `'v3'::text` |  |  |
| 16 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| lusha_credit_usage_log_operation_check | CHECK | `CHECK (operation = ANY (ARRAY['reveal'::text, 'search_contacts'::text, 'enrich_contact'::text, 'enrich_company'::text, 'decision_makers'::text, 'lookalike_contacts'::text, 'lookalike_companies'::text, 'signals_contacts'::text, 'signals_companies'::text, 'website_visits'::text]))` |  |  | sim |
| lusha_credit_usage_log_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| lusha_credit_usage_log_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_lcul_operation | btree | operation, created_at | não | sim |  | `CREATE INDEX idx_lcul_operation ON public.lusha_credit_usage_log USING btree (operation, created_at DESC)` |
| idx_lcul_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_lcul_org_created ON public.lusha_credit_usage_log USING btree (organization_id, created_at DESC)` |
| lusha_credit_usage_log_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX lusha_credit_usage_log_pkey ON public.lusha_credit_usage_log USING btree (id)` |


## Policies (RLS)

### `org_members_view_credit_usage`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((organization_id IS NOT NULL) AND is_org_member(organization_id, auth.uid()))` |
| WITH CHECK |  |

### `service_role_full_credit_usage`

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
