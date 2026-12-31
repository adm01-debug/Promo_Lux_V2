# public.message_channels

> Credenciais por organizacao para WhatsApp Cloud API e Twilio SMS. Token cifrado, leitura so manager/admin.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 7 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não |  |  |  |
| 3 | `channel` | `text` | não |  |  |  |
| 4 | `name` | `text` | não |  |  |  |
| 5 | `account_ref` | `text` | não |  |  |  |
| 6 | `from_number` | `text` | sim |  |  |  |
| 7 | `secret_ciphertext` | `text` | não |  |  |  |
| 8 | `secret_hint` | `text` | sim |  |  |  |
| 9 | `is_active` | `boolean` | não | `true` |  |  |
| 10 | `created_by` | `uuid` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 12 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 13 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| message_channels_channel_check | CHECK | `CHECK (channel = ANY (ARRAY['whatsapp'::text, 'sms'::text]))` |  |  | sim |
| message_channels_created_by_fkey | FOREIGN KEY | `FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| message_channels_nome_unico | UNIQUE | `UNIQUE (organization_id, name)` |  |  | sim |
| message_channels_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| message_channels_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.message_logs | message_logs_channel_id_fkey | channel_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_message_channels_created_by | btree | created_by | não | sim |  | `CREATE INDEX idx_message_channels_created_by ON public.message_channels USING btree (created_by)` |
| idx_message_channels_org | btree | organization_id, channel | não | sim | `(deleted_at IS NULL)` | `CREATE INDEX idx_message_channels_org ON public.message_channels USING btree (organization_id, channel) WHERE (deleted_at IS NULL)` |
| message_channels_nome_unico | btree | organization_id, name | sim | sim |  | `CREATE UNIQUE INDEX message_channels_nome_unico ON public.message_channels USING btree (organization_id, name)` |
| message_channels_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX message_channels_pkey ON public.message_channels USING btree (id)` |


## Policies (RLS)

### `Admins create message channels`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |

### `Admins delete message channels`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |
| WITH CHECK |  |

### `Admins update message channels`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |
| WITH CHECK | `has_org_role(organization_id, auth.uid(), 'manager'::app_role)` |

### `Admins view message channels`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NULL) AND is_org_member(organization_id, auth.uid()) AND has_org_role(organization_id, auth.uid(), 'manager'::app_role))` |
| WITH CHECK |  |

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

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_audit_message_channels | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event_safe |
| trg_message_channels_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, SELECT, UPDATE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
