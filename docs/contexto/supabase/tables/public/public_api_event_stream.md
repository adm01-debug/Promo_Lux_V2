# public.public_api_event_stream

> G5: events de audit_logs com ordem total (seq) para o trigger de polling do Zapier.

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
| 1 | `seq` | `bigint` | não |  | a | Cursor do trigger: sempre crescente, nunca reaproveitado (IDENTITY). |
| 2 | `audit_id` | `uuid` | não |  |  |  |
| 3 | `organization_id` | `uuid` | sim |  |  | Opcional (E022): copia de audit_logs, que tambem registra acao sem empresa. |
| 4 | `actor_id` | `uuid` | sim |  |  |  |
| 5 | `table_name` | `text` | sim |  |  |  |
| 6 | `action` | `text` | sim |  |  |  |
| 7 | `record_id` | `uuid` | sim |  |  |  |
| 8 | `new_data` | `jsonb` | sim |  |  |  |
| 9 | `metadata` | `jsonb` | sim |  |  |  |
| 10 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| public_api_event_stream_audit_id_key | UNIQUE | `UNIQUE (audit_id)` |  |  | sim |
| public_api_event_stream_pkey | PRIMARY KEY | `PRIMARY KEY (seq)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_public_api_event_stream_org_seq | btree | organization_id, seq | não | sim |  | `CREATE INDEX idx_public_api_event_stream_org_seq ON public.public_api_event_stream USING btree (organization_id, seq)` |
| public_api_event_stream_audit_id_key | btree | audit_id | sim | sim |  | `CREATE UNIQUE INDEX public_api_event_stream_audit_id_key ON public.public_api_event_stream USING btree (audit_id)` |
| public_api_event_stream_pkey | btree | seq | sim | sim |  | `CREATE UNIQUE INDEX public_api_event_stream_pkey ON public.public_api_event_stream USING btree (seq)` |


## Policies (RLS)

### `public_api_event_stream_select_org`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((organization_id IS NOT NULL) AND is_org_member(organization_id, auth.uid()))` |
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
