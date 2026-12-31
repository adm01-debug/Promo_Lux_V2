# public.email_accounts

> Caixa de e-mail conectada (Gmail/Outlook) usada para enviar e ler respostas: credenciais OAuth, estado da sincronizacao e erros.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 9 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `organization_id` | `uuid` | não | `default_org_for_current_user()` |  |  |
| 3 | `user_id` | `uuid` | não | `auth.uid()` |  |  |
| 4 | `provider` | `text` | não |  |  |  |
| 5 | `email` | `text` | não |  |  |  |
| 6 | `display_name` | `text` | sim |  |  |  |
| 7 | `access_token` | `text` | sim |  |  | Token OAuth da caixa. Somente service_role le ou escreve: authenticated/anon nao tem privilegio nesta coluna (A-004). |
| 8 | `refresh_token` | `text` | sim |  |  | Refresh token OAuth da caixa. Somente service_role le ou escreve (A-004). |
| 9 | `expires_at` | `timestamp with time zone` | sim |  |  |  |
| 10 | `scope` | `text` | sim |  |  |  |
| 11 | `history_id` | `text` | sim |  |  |  |
| 12 | `delta_link` | `text` | sim |  |  |  |
| 13 | `last_polled_at` | `timestamp with time zone` | sim |  |  |  |
| 14 | `last_error` | `text` | sim |  |  |  |
| 15 | `active` | `boolean` | não | `true` |  |  |
| 16 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 17 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 18 | `scope_type` | `text` | não | `'user'::text` |  |  |
| 19 | `reconnect_attempts` | `integer` | não | `0` |  |  |
| 20 | `reconnect_next_at` | `timestamp with time zone` | sim |  |  |  |
| 21 | `reconnect_max_attempts` | `integer` | não | `5` |  |  |
| 22 | `reconnect_base_delay_seconds` | `integer` | não | `300` |  |  |
| 23 | `reconnect_required` | `boolean` | não | `false` |  |  |
| 24 | `reconnect_last_error` | `text` | sim |  |  |  |
| 25 | `deleted_at` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| email_accounts_organization_id_fkey | FOREIGN KEY | `FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE RESTRICT NOT VALID` | RESTRICT | NO ACTION | não |
| email_accounts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| email_accounts_provider_check | CHECK | `CHECK (provider = ANY (ARRAY['gmail'::text, 'outlook'::text]))` |  |  | sim |
| email_accounts_scope_type_check | CHECK | `CHECK (scope_type = ANY (ARRAY['user'::text, 'organization'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.campaign_messages | campaign_messages_email_account_id_fkey | email_account_id | SET NULL |
| public.campaign_replies | campaign_replies_email_account_id_fkey | email_account_id | SET NULL |
| public.deal_task_calendar_links | deal_task_calendar_links_email_account_id_fkey | email_account_id | CASCADE |
| public.email_sync_log | email_sync_log_email_account_id_fkey | email_account_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| email_accounts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX email_accounts_pkey ON public.email_accounts USING btree (id)` |
| idx_email_accounts_active | btree | active | não | sim | `(active = true)` | `CREATE INDEX idx_email_accounts_active ON public.email_accounts USING btree (active) WHERE (active = true)` |
| idx_email_accounts_deleted | btree | deleted_at | não | sim | `(deleted_at IS NOT NULL)` | `CREATE INDEX idx_email_accounts_deleted ON public.email_accounts USING btree (deleted_at) WHERE (deleted_at IS NOT NULL)` |
| idx_email_accounts_org | btree | organization_id | não | sim |  | `CREATE INDEX idx_email_accounts_org ON public.email_accounts USING btree (organization_id)` |
| idx_email_accounts_org_scope | btree | organization_id, scope_type | não | sim |  | `CREATE INDEX idx_email_accounts_org_scope ON public.email_accounts USING btree (organization_id, scope_type)` |
| idx_email_accounts_unique | btree | user_id, provider, email | sim | sim |  | `CREATE UNIQUE INDEX idx_email_accounts_unique ON public.email_accounts USING btree (user_id, provider, email)` |


## Policies (RLS)

### `Delete email accounts by scope`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |
| WITH CHECK |  |

### `Insert email accounts by scope`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |

### `Quem pode excluir enxerga a lixeira de email_accounts`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((deleted_at IS NOT NULL) AND (((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role))))` |
| WITH CHECK |  |

### `Service manage email_accounts`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | service_role |
| USING | `true` |
| WITH CHECK | `true` |

### `Update email accounts by scope`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |
| WITH CHECK | `(((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND has_org_role(organization_id, auth.uid(), 'admin'::app_role)))` |

### `View own or shared email accounts`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((((scope_type = 'user'::text) AND (user_id = auth.uid())) OR ((scope_type = 'organization'::text) AND is_org_member(organization_id, auth.uid()))) AND (deleted_at IS NULL))` |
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
| guard_soft_delete_apenas_admin | BEFORE | UPDATE | ROW | enabled | public.guard_soft_delete_apenas_admin |
| trg_audit_email_accounts | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.log_audit_event |
| trg_email_accounts_updated | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE |
| ci_guards_ro | SELECT |
| mcp_leitor | SELECT |
| service_role | DELETE, INSERT, SELECT, UPDATE |


Grants por coluna:

| coluna | role | privilégios |
|---|---|---|
| active | authenticated | SELECT, UPDATE |
| created_at | authenticated | SELECT |
| deleted_at | authenticated | SELECT, UPDATE |
| delta_link | authenticated | SELECT |
| display_name | authenticated | SELECT, UPDATE |
| email | authenticated | SELECT |
| expires_at | authenticated | SELECT |
| history_id | authenticated | SELECT |
| id | authenticated | SELECT |
| last_error | authenticated | SELECT |
| last_polled_at | authenticated | SELECT |
| organization_id | authenticated | SELECT |
| provider | authenticated | SELECT |
| reconnect_attempts | authenticated | SELECT |
| reconnect_base_delay_seconds | authenticated | SELECT |
| reconnect_last_error | authenticated | SELECT |
| reconnect_max_attempts | authenticated | SELECT |
| reconnect_next_at | authenticated | SELECT |
| reconnect_required | authenticated | SELECT |
| scope | authenticated | SELECT |
| scope_type | authenticated | SELECT, UPDATE |
| updated_at | authenticated | SELECT |
| user_id | authenticated | SELECT, UPDATE |
