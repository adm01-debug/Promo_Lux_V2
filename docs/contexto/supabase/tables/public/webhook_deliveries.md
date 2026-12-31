# public.webhook_deliveries

> Cada tentativa de entrega de webhook: payload, status HTTP, erro, tentativas e proxima tentativa.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 6 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `user_id` | `uuid` | não |  |  |  |
| 3 | `webhook_id` | `uuid` | não |  |  |  |
| 4 | `event` | `text` | não |  |  |  |
| 5 | `payload` | `jsonb` | não |  |  |  |
| 6 | `status` | `text` | não | `'pending'::text` |  |  |
| 7 | `status_code` | `integer` | sim |  |  |  |
| 8 | `response_body` | `text` | sim |  |  |  |
| 9 | `error_message` | `text` | sim |  |  |  |
| 10 | `attempts` | `integer` | não | `0` |  |  |
| 11 | `next_retry_at` | `timestamp with time zone` | sim |  |  |  |
| 12 | `delivered_at` | `timestamp with time zone` | sim |  |  |  |
| 13 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 14 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| webhook_deliveries_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE NOT VALID` | CASCADE | NO ACTION | não |
| webhook_deliveries_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| webhook_deliveries_status_check | CHECK | `CHECK (status = ANY (ARRAY['pending'::text, 'sending'::text, 'success'::text, 'failed'::text, 'retrying'::text]))` |  |  | sim |
| webhook_deliveries_webhook_id_fkey | FOREIGN KEY | `FOREIGN KEY (webhook_id) REFERENCES webhooks(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_webhook_deliveries_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_webhook_deliveries_org ON public.webhook_deliveries USING btree (organization_id)` |
| idx_wh_deliv_pending | btree | next_retry_at | não | sim | `(status = 'pending'::text)` | `CREATE INDEX idx_wh_deliv_pending ON public.webhook_deliveries USING btree (next_retry_at) WHERE (status = 'pending'::text)` |
| idx_wh_deliv_retry | btree | next_retry_at | não | sim | `(status = 'retrying'::text)` | `CREATE INDEX idx_wh_deliv_retry ON public.webhook_deliveries USING btree (next_retry_at) WHERE (status = 'retrying'::text)` |
| idx_wh_deliv_sending_stuck | btree | created_at | não | sim | `(status = 'sending'::text)` | `CREATE INDEX idx_wh_deliv_sending_stuck ON public.webhook_deliveries USING btree (created_at) WHERE (status = 'sending'::text)` |
| idx_wh_deliv_user | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_wh_deliv_user ON public.webhook_deliveries USING btree (user_id, created_at DESC)` |
| idx_wh_deliv_webhook | btree | webhook_id, created_at | não | sim |  | `CREATE INDEX idx_wh_deliv_webhook ON public.webhook_deliveries USING btree (webhook_id, created_at DESC)` |
| webhook_deliveries_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX webhook_deliveries_pkey ON public.webhook_deliveries USING btree (id)` |


## Policies (RLS)

### `Admins replay deliveries`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK | `(has_org_role(organization_id, auth.uid(), 'admin'::app_role) AND (status = 'pending'::text) AND (attempts = 0))` |

### `Admins view deliveries`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Service manage deliveries`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `mfa_admin_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
| WITH CHECK |  |

### `mfa_admin_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |

### `mfa_admin_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT aal2_se_administrador() AS aal2_se_administrador)` |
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
