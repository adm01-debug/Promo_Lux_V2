# public.audit_log_stream_deliveries

> Uma linha por entrega do stream (periodo enviado, quantidade, status HTTP e erro).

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
| 2 | `stream_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | não |  |  |  |
| 4 | `status` | `text` | não |  |  |  |
| 5 | `row_count` | `integer` | não | `0` |  |  |
| 6 | `http_status` | `integer` | sim |  |  |  |
| 7 | `error` | `text` | sim |  |  |  |
| 8 | `duration_ms` | `integer` | sim |  |  |  |
| 9 | `window_from` | `timestamp with time zone` | sim |  |  |  |
| 10 | `window_to` | `timestamp with time zone` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| audit_log_stream_deliveries_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| audit_log_stream_deliveries_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| audit_log_stream_deliveries_status_chk | CHECK | `CHECK (status = ANY (ARRAY['sent'::text, 'failed'::text, 'empty'::text, 'blocked'::text]))` |  |  | sim |
| audit_log_stream_deliveries_stream_id_fkey | FOREIGN KEY | `FOREIGN KEY (stream_id) REFERENCES audit_log_streams(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| audit_log_stream_deliveries_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX audit_log_stream_deliveries_pkey ON public.audit_log_stream_deliveries USING btree (id)` |
| idx_audit_log_stream_deliveries_org | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_audit_log_stream_deliveries_org ON public.audit_log_stream_deliveries USING btree (organization_id, created_at DESC)` |
| idx_audit_log_stream_deliveries_stream | btree | stream_id, created_at | não | sim |  | `CREATE INDEX idx_audit_log_stream_deliveries_stream ON public.audit_log_stream_deliveries USING btree (stream_id, created_at DESC)` |


## Policies (RLS)

### `Admins view audit stream deliveries`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
