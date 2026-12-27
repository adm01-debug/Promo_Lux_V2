# public.message_logs

> Um registro por envio externo (WhatsApp/SMS), com status do provedor e chave de idempotencia.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `user_id` | `uuid` | sim |  |  |  |
| 4 | `channel_id` | `uuid` | sim |  |  |  |
| 5 | `channel` | `text` | não |  |  |  |
| 6 | `to_number` | `text` | não |  |  |  |
| 7 | `body` | `text` | não |  |  |  |
| 8 | `status` | `text` | não | `'queued'::text` |  |  |
| 9 | `provider` | `text` | sim |  |  |  |
| 10 | `provider_message_id` | `text` | sim |  |  |  |
| 11 | `error_message` | `text` | sim |  |  |  |
| 12 | `dedupe_key` | `text` | sim |  |  |  |
| 13 | `sent_at` | `timestamp with time zone` | sim |  |  |  |
| 14 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| message_logs_channel_check | CHECK | `CHECK (channel = ANY (ARRAY['whatsapp'::text, 'sms'::text]))` |  |  | sim |
| message_logs_channel_id_fkey | FOREIGN KEY | `FOREIGN KEY (channel_id) REFERENCES message_channels(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| message_logs_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| message_logs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| message_logs_status_check | CHECK | `CHECK (status = ANY (ARRAY['queued'::text, 'sending'::text, 'sent'::text, 'failed'::text, 'delivered'::text]))` |  |  | sim |
| message_logs_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_messages | campaign_messages_message_log_id_fkey | message_log_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_message_logs_channel_id | btree | channel_id | não | sim |  | `CREATE INDEX idx_message_logs_channel_id ON public.message_logs USING btree (channel_id)` |
| idx_message_logs_org_created | btree | organization_id, created_at | não | sim |  | `CREATE INDEX idx_message_logs_org_created ON public.message_logs USING btree (organization_id, created_at DESC)` |
| idx_message_logs_status | btree | organization_id, status | não | sim | `(status = ANY (ARRAY['queued'::text, 'sending'::text, 'failed'::text]))` | `CREATE INDEX idx_message_logs_status ON public.message_logs USING btree (organization_id, status) WHERE (status = ANY (ARRAY['queued'::text, 'sending'::text, 'failed'::text]))` |
| idx_message_logs_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_message_logs_user_id ON public.message_logs USING btree (user_id)` |
| message_logs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX message_logs_pkey ON public.message_logs USING btree (id)` |
| uq_message_logs_dedupe | btree | organization_id, dedupe_key | sim | sim | `(dedupe_key IS NOT NULL)` | `CREATE UNIQUE INDEX uq_message_logs_dedupe ON public.message_logs USING btree (organization_id, dedupe_key) WHERE (dedupe_key IS NOT NULL)` |


## Policies (RLS)

### `Admin delete message logs`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'admin'::app_role)` |
| WITH CHECK |  |

### `Org members view message logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_org_member(organization_id, auth.uid())` |
| WITH CHECK |  |

### `SDR+ insert message logs`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |

### `SDR+ update message logs`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'sdr'::app_role)` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
