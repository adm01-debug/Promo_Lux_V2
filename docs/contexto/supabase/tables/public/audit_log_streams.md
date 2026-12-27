# public.audit_log_streams

> Destinos SIEM por organizacao: URL, formato e filtros do stream de audit log. Segredo cifrado, leitura so admin.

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
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `name` | `text` | não |  |  |  |
| 4 | `endpoint_url` | `text` | não |  |  |  |
| 5 | `format` | `text` | não | `'ndjson'::text` |  |  |
| 6 | `auth_header_name` | `text` | não | `'Authorization'::text` |  |  |
| 7 | `auth_ciphertext` | `text` | sim |  |  |  |
| 8 | `auth_hint` | `text` | sim |  |  |  |
| 9 | `filters_actions` | `text[]` | não | `'{}'::text[]` |  |  |
| 10 | `filters_tables` | `text[]` | não | `'{}'::text[]` |  |  |
| 11 | `is_active` | `boolean` | não | `true` |  |  |
| 12 | `cursor_created_at` | `timestamp with time zone` | sim |  |  |  |
| 13 | `cursor_id` | `uuid` | sim |  |  |  |
| 14 | `last_delivered_at` | `timestamp with time zone` | sim |  |  |  |
| 15 | `failure_count` | `integer` | não | `0` |  |  |
| 16 | `created_by` | `uuid` | sim |  |  |  |
| 17 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 18 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| audit_log_streams_format_chk | CHECK | `CHECK (format = ANY (ARRAY['ndjson'::text, 'cef'::text, 'json'::text]))` |  |  | sim |
| audit_log_streams_name_chk | CHECK | `CHECK (length(btrim(name)) > 0)` |  |  | sim |
| audit_log_streams_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| audit_log_streams_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| audit_log_streams_url_chk | CHECK | `CHECK (endpoint_url ~* '^https?://'::text)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.audit_log_stream_deliveries | audit_log_stream_deliveries_stream_id_fkey | stream_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| audit_log_streams_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX audit_log_streams_pkey ON public.audit_log_streams USING btree (id)` |
| idx_audit_log_streams_org | btree | organization_id, is_active | não | sim |  | `CREATE INDEX idx_audit_log_streams_org ON public.audit_log_streams USING btree (organization_id, is_active)` |


## Policies (RLS)

### `Admins view audit streams`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_audit_log_streams | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
